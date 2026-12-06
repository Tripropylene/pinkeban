const profileFields = ['student_id', 'nickname', 'wechat_id', 'english_name', 'pinyin_name',
  'email', 'whatsapp', 'whatsapp_pending', 'returning_student', 'previous_course',
  'school_student_id', 'consented_at', 'created_at', 'updated_at', 'revision',
  'needs_review', 'import_source', 'import_row', 'target_languages', 'remarks',
  'family_name', 'given_name', 'whatsapp_country_code', 'whatsapp_national_number'];

async function readStudentProfile(db, visitor) {
  return db.prepare(`SELECT * FROM student_profiles WHERE visitor = COALESCE(
    (SELECT profile_visitor FROM student_profile_links WHERE visitor = ?), ?)`)
    .bind(visitor, visitor).first();
}

function privateProfile(row) {
  return row ? Object.fromEntries(profileFields.map(field => [field, row[field]])) : null;
}

async function profileResponse(db, visitor, headers = {}, identityChanged = false) {
  const profile = await readStudentProfile(db, visitor);
  const seed = profile ? null : await db.prepare(`SELECT nickname, wechat_id, english_name
    FROM seats WHERE visitor = ? ORDER BY joined_at DESC, rowid DESC LIMIT 1`).bind(visitor).first();
  return reply({ profile: privateProfile(profile), seed, identityChanged }, 200, headers);
}

let emailCorrection;
function applyConfiguredEmailCorrection(env) {
  if (!env.STUDENT_EMAIL_CORRECTION) return;
  if (!emailCorrection) {
    emailCorrection = correctStudentEmail(env.DB, env.STUDENT_EMAIL_CORRECTION)
      .catch(error => { emailCorrection = null; throw error; });
  }
  return emailCorrection;
}

async function correctStudentEmail(db, config) {
  const { studentId, email } = JSON.parse(config);
  if (!/^LC-[A-F0-9]{12}$/.test(studentId) || typeof email !== 'string' ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  const marker = 'student-profile-email-correction-2026-11-26';
  const now = Date.now();
  const snapshot = profileFields.map(field => "'" + field + "'," + field).join(',');
  await db.batch([
    db.prepare(`UPDATE student_profiles SET email = ?, updated_at = ?, revision = revision + 1
      WHERE student_id = ? AND email <> ?
        AND NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)
        AND NOT EXISTS (SELECT 1 FROM student_profiles p WHERE p.email = ? COLLATE NOCASE AND p.student_id <> ?)
        AND NOT EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = student_profiles.visitor)`)
      .bind(email, now, studentId, email, marker, email, studentId),
    db.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
      SELECT visitor,revision,json_object(${snapshot}),? FROM student_profiles
      WHERE student_id = ? AND changes() = 1`).bind(now, studentId),
    db.prepare('INSERT OR IGNORE INTO site_imports (name) SELECT ? WHERE changes() = 1').bind(marker),
  ]);
}

async function backupBeforeProfiles(db) {
  const marker = 'student-profiles-original-enrollments-2026-11-20';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(marker).first()) return;
  const now = Date.now();
  await db.batch([
    db.prepare(`INSERT OR IGNORE INTO profile_rollout_backup
      SELECT 'seats', group_id || ':' || visitor,
        json_object('group_id',group_id,'visitor',visitor,'nickname',nickname,
          'wechat_id',wechat_id,'english_name',english_name,'joined_at',joined_at), ?
      FROM seats WHERE NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)`)
      .bind(now, marker),
    db.prepare(`INSERT OR IGNORE INTO profile_rollout_backup
      SELECT 'groups', id, json_object('id',id,'creator',creator,'kind',kind,
        'language',language,'level',level,'schedule',schedule,'capacity',capacity,
        'created_at',created_at,'filled_at',filled_at,'cancelled_at',cancelled_at), ?
      FROM groups WHERE NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)`)
      .bind(now, marker),
    db.prepare('INSERT INTO site_imports (name) VALUES (?) ON CONFLICT(name) DO NOTHING').bind(marker),
  ]);
}

async function issueProfileRecoveryCode(db, data) {
  const studentId = typeof data.studentId === 'string' ? data.studentId.trim().toUpperCase() : '';
  if (!/^LC-[A-F0-9]{12}$/.test(studentId)) return problem('请填写有效的学员编号。');
  const owner = await db.prepare(`SELECT p.visitor FROM student_profiles p WHERE p.student_id = ?
    AND NOT EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = p.visitor)`).bind(studentId).first();
  if (!owner) return problem('未找到这个学员编号。', 404);
  const code = 'R-' + crypto.randomUUID();
  await db.prepare(`INSERT INTO student_profile_recovery_codes (profile_visitor,code_hash,expires_at)
    VALUES (?,?,?) ON CONFLICT(profile_visitor) DO UPDATE SET
    code_hash=excluded.code_hash, expires_at=excluded.expires_at, redeemed_by=NULL`)
    .bind(owner.visitor, await lookupHash(code), Date.now() + 24 * 60 * 60 * 1000).run();
  return reply({ code });
}

async function redeemProfileRecoveryCode(db, code, visitor, headers) {
  const hash = await lookupHash(code);
  const [claimed] = await db.batch([
    db.prepare(`UPDATE student_profile_recovery_codes SET redeemed_by = ?
      WHERE code_hash = ? AND redeemed_by IS NULL AND expires_at > ?
      AND profile_visitor = COALESCE(
        (SELECT profile_visitor FROM student_profile_links WHERE visitor = ?),
        (SELECT visitor FROM student_profiles WHERE visitor = ?),
        profile_visitor)
      RETURNING profile_visitor`).bind(visitor, hash, Date.now(), visitor, visitor),
    db.prepare(`INSERT INTO student_profile_links (visitor,profile_visitor)
      SELECT ?,profile_visitor FROM student_profile_recovery_codes
      WHERE changes() = 1 AND code_hash = ? AND redeemed_by = ? AND profile_visitor <> ?
      ON CONFLICT(visitor) DO NOTHING`).bind(visitor, hash, visitor, visitor),
  ]);
  if (claimed.results?.length !== 1) return problem('恢复码已失效，或当前浏览器已关联其他资料。请联系组织者。', 409);
  return profileResponse(db, visitor, headers);
}

async function handleStudentProfile(db, path, data, visitor, headers) {
  if (path === '/api/profile-recover') {
    const code = typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
    if (code.startsWith('r-') && idPattern.test(code.slice(2))) return redeemProfileRecoveryCode(db, code, visitor, headers);
    if (!idPattern.test(code)) return problem('请填写有效的管理码或一次性恢复码。');
    const exists = await db.prepare(`SELECT 1 FROM student_profiles WHERE visitor = ?
      UNION ALL SELECT 1 FROM seats WHERE visitor = ?
      UNION ALL SELECT 1 FROM student_profile_links WHERE visitor = ? LIMIT 1`).bind(code, code, code).first();
    if (!exists) return problem('未找到这个管理码的资料或报名，请核对管理码。', 404);
    return profileResponse(db, code, { ...headers,
      'Set-Cookie': 'pinke=' + code + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax' }, code !== visitor);
  }

  const text = key => typeof data[key] === 'string' ? data[key].trim() : '';
  const nickname = text('nickname'), wechat = text('wechat'), englishName = text('englishName');
  const familyName = text('familyName'), givenName = text('givenName'), email = text('email');
  const pinyin = familyName + ' ' + givenName;
  const countryCode = text('whatsappCountryCode');
  const nationalNumber = text('whatsappNationalNumber').replace(/[\s()-]/g,'');
  const whatsapp = countryCode + nationalNumber;
  let current = await readStudentProfile(db, visitor);
  if (!validNickname(nickname)) return problem('请填写 1 至 20 个字的微信昵称。');
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(wechat)) return problem('请填写有效的微信号（2–32 个字符）。');
  if (!englishName || englishName.length > 60 || !/\p{Script=Latin}/u.test(englishName) || /[\x00-\x1f\x7f]/.test(englishName)) return problem('请填写有效英文名，最多60个字符。');
  if (typeof data.familyName !== 'string' || typeof data.givenName !== 'string') return problem('资料填写页面已更新，请刷新网页，再分别填写姓（拼音）和名（拼音）。', 409);
  if (!familyName) return problem('请填写姓（拼音），姓和名请分别填在两个输入框中。');
  if (!givenName) return problem('请填写名（拼音），姓和名请分别填在两个输入框中。');
  if (!/^[\p{Script=Latin}][\p{Script=Latin} .'-]{0,49}$/u.test(familyName)) return problem('姓（拼音）请使用英文字母，每项最多 50 个字符。');
  if (!/^[\p{Script=Latin}][\p{Script=Latin} .'-]{0,49}$/u.test(givenName)) return problem('名（拼音）请使用英文字母，每项最多 50 个字符。');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return problem('请填写有效邮箱。');
  if (!/^\+[1-9]\d{0,3}$/.test(countryCode) || !/^\d{4,14}$/.test(nationalNumber) || !/^\+[1-9]\d{6,14}$/.test(whatsapp)) return problem('请分别填写国家区号和手机号。还没注册 WhatsApp 的话，先填写你自己的手机号，之后用同一个号码注册。');
  if (data.consent !== true) return problem('请确认同意将资料用于学校报名、排课及课程联系。');
  if (!Number.isInteger(data.revision) || data.revision < 0) return problem('请重新打开个人资料后保存。', 409);
  if ((current?.revision ?? 0) !== data.revision) return problem('资料已在其他页面更新，请重新打开后再保存。', 409);
  const duplicate = await db.prepare('SELECT * FROM student_profiles WHERE wechat_id = ? COLLATE NOCASE AND visitor <> ?').bind(wechat, current?.visitor ?? visitor).first();
  let recoveredImport = false;
  if (duplicate) {
    const sameEmail = email.toLowerCase() === duplicate.email.trim().toLowerCase();
    const sameEnglishName = normalizeLookup(englishName) === normalizeLookup(duplicate.english_name);
    const samePhone = duplicate.whatsapp &&
      whatsapp.replace(/\D/g,'') === duplicate.whatsapp.replace(/\D/g,'');
    const ownedRegistration = await db.prepare(`SELECT 1 FROM seats
      WHERE visitor = ? AND wechat_id = ? COLLATE NOCASE AND lower(trim(english_name)) = lower(trim(?)) LIMIT 1`)
      .bind(visitor,wechat,englishName).first();
    if (current || !duplicate.import_source || !duplicate.needs_review || !sameEmail || !sameEnglishName || (!samePhone && !ownedRegistration)) {
      return reply({ code:'profile_exists', message:'这个微信号已有资料，请找回已有资料后继续。' },409);
    }
    current = duplicate;
    recoveredImport = true;
  }
  const owner = current?.visitor ?? visitor;
  const expectedRevision = current?.revision ?? 0;
  await backupBeforeProfiles(db);
  const now = Date.now(), revision = expectedRevision + 1;
  const studentId = current?.student_id ?? 'LC-' + crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
  const profile = { student_id: studentId, nickname, wechat_id: wechat, english_name: englishName,
    pinyin_name: pinyin, email, whatsapp, whatsapp_pending: 0,
    returning_student: current?.returning_student ?? 0, previous_course: current?.previous_course ?? '', school_student_id: current?.school_student_id ?? '',
    consented_at: now, created_at: current?.created_at ?? now, updated_at: now, revision,
    needs_review: 0, import_source: current?.import_source ?? '', import_row: current?.import_row ?? null,
    target_languages: current?.target_languages ?? '', remarks: current?.remarks ?? '',
    family_name: familyName,given_name: givenName,
    whatsapp_country_code:countryCode,whatsapp_national_number:nationalNumber };
  let result;
  try {
    [result] = await db.batch([
      db.prepare(`INSERT INTO student_profiles (visitor, ${profileFields.join(',')})
        VALUES (${Array(profileFields.length + 1).fill('?').join(',')})
        ON CONFLICT(visitor) DO UPDATE SET ${profileFields.filter(field => !['student_id','created_at'].includes(field)).map(field => field + ' = excluded.' + field).join(',')}
        WHERE student_profiles.revision = ? AND (? = 0 OR (
          NOT EXISTS (SELECT 1 FROM student_profiles WHERE visitor = ?)
          AND NOT EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = ?)))`)
        .bind(owner, ...profileFields.map(field => profile[field]), expectedRevision,Number(recoveredImport),visitor,visitor),
      db.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
        SELECT ?,?,?,? WHERE changes() = 1`).bind(owner, revision, JSON.stringify(profile), now),
      ...(recoveredImport ? [db.prepare(`INSERT INTO student_profile_links (visitor,profile_visitor)
        SELECT ?,? WHERE changes() = 1 AND EXISTS (
          SELECT 1 FROM student_profiles WHERE visitor = ? AND revision = ?)
        ON CONFLICT(visitor) DO NOTHING`).bind(visitor,owner,owner,revision)] : []),
    ]);
  } catch (error) {
    if (/UNIQUE|constraint/i.test(error.message)) return problem('资料保存冲突，请重新打开资料，或用原管理码找回。', 409);
    throw error;
  }
  if (!result.meta.changes) return problem('资料已在其他页面更新，请重新打开后再保存。', 409);
  return reply({ profile, recoveredImport }, 200, headers);
}

// Older registrations can have a different visitor ID from the saved profile.
const rosterProfileJoin = `COALESCE(link.profile_visitor,
  (SELECT direct.visitor FROM student_profiles direct WHERE direct.visitor = s.visitor),
  (SELECT matched.visitor FROM student_profiles matched
    WHERE matched.wechat_id = s.wechat_id COLLATE NOCASE
      AND trim(s.english_name) <> ''
      AND lower(trim(matched.english_name)) = lower(trim(s.english_name))
      AND matched.consented_at IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = matched.visitor)))`;

function schoolMembersStatement(db, id, admin = false) {
  return db.prepare(`SELECT s.nickname AS registered_nickname,
      COALESCE(p.nickname,s.nickname) AS nickname, COALESCE(p.wechat_id,s.wechat_id) AS wechat_id,
      COALESCE(p.english_name,s.english_name) AS english_name,
      p.student_id,p.pinyin_name,p.family_name,p.given_name,p.email,p.whatsapp,p.whatsapp_pending,
      p.returning_student,p.previous_course,p.school_student_id,p.needs_review,s.joined_at
    FROM seats s LEFT JOIN student_profile_links link ON link.visitor = s.visitor
    LEFT JOIN student_profiles p ON p.visitor = ${admin ? rosterProfileJoin : 'COALESCE(link.profile_visitor,s.visitor)'}
    WHERE s.group_id = ? ORDER BY s.joined_at,s.rowid`).bind(id);
}

async function readSchoolMembers(db, id, admin) {
  const { results } = await schoolMembersStatement(db, id, admin).all();
  return results;
}

let firstBatchReconciliation;
function applyFirstBatchRosterCorrections(env) {
  if (!env.FIRST_BATCH_ENROLLMENT_RECONCILIATION) return;
  if (!firstBatchReconciliation) {
    firstBatchReconciliation = reconcileFirstBatchEnrollments(
      env.DB, JSON.parse(env.FIRST_BATCH_ENROLLMENT_RECONCILIATION)
    ).catch(error => { firstBatchReconciliation = null; throw error; });
  }
  return firstBatchReconciliation;
}

async function reconcileFirstBatchEnrollments(db, {replacements, removal, link}) {
  await db.batch([
    ...replacements.map(({group,old,incoming,nickname,wechat,english}) =>
      db.prepare(`UPDATE seats SET visitor = ?, nickname = ?, wechat_id = ?, english_name = ?
        WHERE group_id = ? AND visitor = ?
          AND EXISTS (SELECT 1 FROM groups WHERE id = seats.group_id AND cancelled_at IS NULL)
          AND NOT EXISTS (SELECT 1 FROM seats other
            WHERE other.group_id = seats.group_id AND other.visitor <> seats.visitor
              AND (other.visitor = ? OR other.wechat_id = ? COLLATE NOCASE))`)
        .bind(incoming,nickname,wechat,english,group,old,incoming,wechat)),
    db.prepare(`DELETE FROM seats WHERE group_id = ? AND visitor = ? AND nickname = 'Joy'`)
      .bind(removal.group,removal.visitor),
    db.prepare(`INSERT INTO student_profile_links (visitor,profile_visitor)
      SELECT s.visitor,p.visitor FROM seats s JOIN student_profiles p ON p.visitor = ?
      WHERE s.group_id = ? AND s.visitor = ? AND s.visitor <> p.visitor
        AND s.wechat_id = p.wechat_id COLLATE NOCASE AND p.consented_at IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM student_profiles existing WHERE existing.visitor = s.visitor)
        AND NOT EXISTS (SELECT 1 FROM student_profile_links existing WHERE existing.visitor = p.visitor)
      ON CONFLICT(visitor) DO NOTHING`).bind(link.profile,link.group,link.visitor),
  ]);
}

let batchTwoProfileCorrections;
async function applyBatchTwoProfileCorrections(db, chloeWhatsAppNumber) {
  batchTwoProfileCorrections ??= (async () => {
    const splits = [
      ['LC-6BA1DA4234FF', 'Fan NaiQian', 'Fan', 'NaiQian'],
      ['LC-50239046F58D', 'Shi Yuwen', 'Shi', 'Yuwen'],
      ['LC-7085F4A9926B', 'Qian Chang', 'Qian', 'Chang'],
      ['LC-F42BD1966289', 'Yang Xuanyu', 'Yang', 'Xuanyu'],
      ['LC-E499D6850BBF', 'Yuheng wu', 'Wu', 'Yuheng'],
      ['LC-2071276807AD', 'Lu Xin', 'Lu', 'Xin'],
      ['LC-01F9C25E52F9', 'Huang', 'Huang', 'giss', 'Jessie'],
      ['LC-51772886ADE7', 'xiaoling', 'Wu', 'Lingling', 'Lingling', 'Wu Lingling'],
      ['LC-7209E9B57733', 'Duan Bella', 'duan', 'xinyu', 'Bella', 'duan xinyu', 'Duan'],
      ['LC-59B019D5F183', 'Dong Engqi', 'Heng', 'Zhixiu', 'Engqi', 'HengZhixiu', 'Dong'],
    ];
    const now = Date.now();
    const statements = splits.flatMap(([studentId, originalName, familyName, givenName, previousGivenName = null, normalizedName = originalName, previousFamilyName = familyName]) => [
      db.prepare(`UPDATE student_profiles
        SET family_name = ?, given_name = ?, pinyin_name = ?, updated_at = ?, revision = revision + 1
        WHERE student_id = ? AND pinyin_name = ?
          AND ((coalesce(import_source,'') <> '' AND coalesce(trim(family_name),'') = '' AND coalesce(trim(given_name),'') = '')
            OR (family_name = ? AND given_name = ?))`)
        .bind(familyName, givenName, normalizedName, now, studentId, originalName, previousFamilyName, previousGivenName),
      db.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
        SELECT visitor,revision,json_object(${profileFields.map(field => "'" + field + "', " + field).join(', ')}),?
        FROM student_profiles WHERE student_id = ? AND changes() = 1`).bind(now, studentId),
    ]);
    statements.push(db.prepare(`UPDATE seats
      SET english_name = 'Lucy'
      WHERE group_id = ? AND joined_at = ? AND nickname = '彭小北' AND english_name = 'jing'
        AND EXISTS (SELECT 1 FROM student_profiles p
          WHERE p.student_id = ? AND p.wechat_id = seats.wechat_id COLLATE NOCASE
            AND p.english_name = 'Lucy' AND p.consented_at > 0)`)
      .bind('1373c734-af28-4aa4-9c03-e4a39b1b0979', 1795099464648, 'LC-B16F6403C7D3'));
    const confirmedEnrollments = [
      ['1373c734-af28-4aa4-9c03-e4a39b1b0979', 1795106133353, '・x・', 'LC-EDCE05309062'],
      ['73d68979-9951-58e4-ab3b-7b26b13a3319', 1795013561365, '然', 'LC-B8B5F889F01C'],
    ];
    for (const [groupId, joinedAt, nickname, studentId] of confirmedEnrollments) {
      statements.push(db.prepare(`INSERT INTO student_profile_links (visitor,profile_visitor)
        SELECT s.visitor,p.visitor
        FROM seats s JOIN student_profiles p ON p.student_id = ?
        WHERE s.group_id = ? AND s.joined_at = ? AND s.nickname = ?
          AND s.visitor <> p.visitor AND p.consented_at > 0
          AND NOT EXISTS (SELECT 1 FROM student_profiles direct WHERE direct.visitor = s.visitor)
          AND NOT EXISTS (SELECT 1 FROM student_profile_links alias WHERE alias.visitor = p.visitor)
        ON CONFLICT(visitor) DO NOTHING`).bind(studentId, groupId, joinedAt, nickname));
    }
    const confirmedNameId = 'LC-B8B5F889F01C';
    statements.push(
      db.prepare(`UPDATE student_profiles
        SET family_name = upper(family_name), given_name = upper(given_name),
          pinyin_name = upper(pinyin_name), updated_at = ?, revision = revision + 1
        WHERE student_id = ? AND revision = 1 AND consented_at > 0
          AND EXISTS (SELECT 1 FROM student_profile_links link WHERE link.profile_visitor = student_profiles.visitor)
          AND (family_name <> upper(family_name) OR given_name <> upper(given_name)
            OR pinyin_name <> upper(pinyin_name))`).bind(now, confirmedNameId),
      db.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
        SELECT visitor,revision,json_object(${profileFields.map(field => "'" + field + "', " + field).join(', ')}),?
        FROM student_profiles WHERE student_id = ? AND changes() = 1`).bind(now, confirmedNameId),
    );
    if (/^\d{9}$/.test(chloeWhatsAppNumber ?? '')) {
      const studentId = 'LC-19A358D9AB17';
      statements.push(
        db.prepare(`UPDATE student_profiles
          SET whatsapp = '+66' || ?, whatsapp_country_code = '+66', whatsapp_national_number = ?,
            whatsapp_pending = 0, updated_at = ?, revision = revision + 1
          WHERE student_id = ? AND consented_at > 0 AND whatsapp_pending = 1 AND trim(whatsapp) = ''
            AND EXISTS (SELECT 1 FROM seats s WHERE s.visitor = student_profiles.visitor AND s.group_id = ?)`)
          .bind(chloeWhatsAppNumber, chloeWhatsAppNumber, now, studentId, '029c1397-2d72-403e-b267-2d29a7d5ff59'),
        db.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
          SELECT visitor,revision,json_object(${profileFields.map(field => "'" + field + "', " + field).join(', ')}),?
          FROM student_profiles WHERE student_id = ? AND changes() = 1`).bind(now, studentId),
      );
    }
    await db.batch(statements);
  })().catch(error => { batchTwoProfileCorrections = null; throw error; });
  return batchTwoProfileCorrections;
}
