const profileFields = ['student_id', 'nickname', 'wechat_id', 'english_name', 'pinyin_name',
  'email', 'whatsapp', 'whatsapp_pending', 'returning_student', 'previous_course',
  'school_student_id', 'consented_at', 'created_at', 'updated_at', 'revision',
  'needs_review', 'import_source', 'import_row', 'target_languages', 'remarks',
  'family_name', 'given_name', 'whatsapp_country_code', 'whatsapp_national_number'];


/*
 * Reconcile completed profiles with legacy enrollments created under an older
 * browser identity. Match all three original registration identifiers, reject
 * visitors who registered multiple identities, and never replace an existing
 * profile or profile link. Ambiguous cases must be reviewed manually.
 *
 * This is intentionally an INSERT-only repair: original seats and profiles
 * remain unchanged, as do class occupancy and lock state.
 */
const profileLinkCandidatesSql = `
  SELECT s.visitor AS seat_visitor, p.visitor AS profile_visitor,
    COUNT(*) AS registration_count
  FROM seats s
  JOIN student_profiles p
    ON lower(trim(s.wechat_id)) = lower(trim(p.wechat_id))
   AND lower(trim(s.nickname)) = lower(trim(p.nickname))
   AND lower(trim(s.english_name)) = lower(trim(p.english_name))
  WHERE s.visitor <> p.visitor
    AND p.needs_review = 0
    AND length(trim(COALESCE(p.family_name, ''))) > 0
    AND length(trim(COALESCE(p.given_name, ''))) > 0
    AND (? IS NULL OR p.visitor = ?)
    AND NOT EXISTS (SELECT 1 FROM student_profile_links l
      WHERE l.visitor = s.visitor)
    AND NOT EXISTS (SELECT 1 FROM student_profiles own
      WHERE own.visitor = s.visitor)
    AND NOT EXISTS (SELECT 1 FROM seats other
      WHERE other.visitor = s.visitor
        AND (lower(trim(other.wechat_id)) <> lower(trim(p.wechat_id))
         OR lower(trim(other.nickname)) <> lower(trim(p.nickname))
         OR lower(trim(other.english_name)) <> lower(trim(p.english_name))))
    AND NOT EXISTS (SELECT 1 FROM student_profiles duplicate
      WHERE duplicate.visitor <> p.visitor
        AND lower(trim(duplicate.wechat_id)) = lower(trim(p.wechat_id)))
  GROUP BY s.visitor, p.visitor
`;

async function reconcileProfileLinks(db, profileVisitor = null, apply = false) {
  const values = [profileVisitor, profileVisitor];
  const { results } = await db.prepare(profileLinkCandidatesSql).bind(...values).all();
  const eligible = results.length;
  const registrations = results.reduce((total, row) => total + Number(row.registration_count), 0);
  if (!apply || !eligible) return { eligible, registrations, linked: 0 };
  // Re-evaluate every predicate at write time; never overwrite existing links.
  const written = await db.prepare(`INSERT OR IGNORE INTO student_profile_links
    (visitor, profile_visitor)
    SELECT seat_visitor, profile_visitor FROM (${profileLinkCandidatesSql})`)
    .bind(...values).run();
  return { eligible, registrations, linked: Number(written.meta?.changes ?? 0) };
}

async function readStudentProfile(db, visitor) {
  return db.prepare(`SELECT * FROM student_profiles WHERE visitor = COALESCE(
    (SELECT profile_visitor FROM student_profile_links WHERE visitor = ?), ?)`)
    .bind(visitor, visitor).first();
}

function privateProfile(row) {
  return row ? Object.fromEntries(profileFields.map(field => [field, row[field]])) : null;
}

async function profileResponse(db, visitor, headers = {}) {
  const profile = await readStudentProfile(db, visitor);
  const seed = profile ? null : await db.prepare(`SELECT nickname, wechat_id, english_name
    FROM seats WHERE visitor = ? ORDER BY joined_at DESC, rowid DESC LIMIT 1`).bind(visitor).first();
  return reply({ profile: privateProfile(profile), seed }, 200, headers);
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

async function handleStudentProfile(db, path, data, visitor, headers) {
  if (path === '/api/profile-recover') {
    const code = typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
    if (!idPattern.test(code)) return problem('请填写有效的私密报名管理码。');
    const exists = await db.prepare(`SELECT 1 FROM student_profiles WHERE visitor = ?
      UNION ALL SELECT 1 FROM seats WHERE visitor = ?
      UNION ALL SELECT 1 FROM student_profile_links WHERE visitor = ? LIMIT 1`).bind(code, code, code).first();
    if (!exists) return problem('未找到这个管理码的资料或报名，请核对管理码。', 404);
    return profileResponse(db, code, { ...headers,
      'Set-Cookie': 'pinke=' + code + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax' });
  }

  const text = key => typeof data[key] === 'string' ? data[key].trim() : '';
  const nickname = text('nickname'), wechat = text('wechat'), englishName = text('englishName');
  const familyName = text('familyName'), givenName = text('givenName'), email = text('email');
  const pinyin = familyName + ' ' + givenName;
  const whatsappPending = data.whatsappPending === true;
  const countryCode = whatsappPending ? '' : text('whatsappCountryCode');
  const nationalNumber = whatsappPending ? '' : text('whatsappNationalNumber').replace(/[\s()-]/g,'');
  const whatsapp = whatsappPending ? '' : countryCode + nationalNumber;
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
  if (!whatsappPending && (!/^\+[1-9]\d{0,3}$/.test(countryCode) || !/^\d{4,14}$/.test(nationalNumber) || !/^\+[1-9]\d{6,14}$/.test(whatsapp))) return problem('请分别填写 WhatsApp 国家区号和纯数字号码，或选择暂未开通。');
  if (data.consent !== true) return problem('请确认同意将资料用于学校报名、排课及课程联系。');
  if (!Number.isInteger(data.revision) || data.revision < 0) return problem('请重新打开个人资料后保存。', 409);
  if ((current?.revision ?? 0) !== data.revision) return problem('资料已在其他页面更新，请重新打开后再保存。', 409);
  const duplicate = await db.prepare('SELECT * FROM student_profiles WHERE wechat_id = ? COLLATE NOCASE AND visitor <> ?').bind(wechat, current?.visitor ?? visitor).first();
  let recoveredImport = false;
  if (duplicate) {
    const sameEmail = email.toLowerCase() === duplicate.email.trim().toLowerCase();
    const sameEnglishName = normalizeLookup(englishName) === normalizeLookup(duplicate.english_name);
    const samePhone = !whatsappPending && duplicate.whatsapp &&
      whatsapp.replace(/\D/g,'') === duplicate.whatsapp.replace(/\D/g,'');
    const ownedRegistration = await db.prepare(`SELECT 1 FROM seats
      WHERE visitor = ? AND wechat_id = ? COLLATE NOCASE AND lower(trim(english_name)) = lower(trim(?)) LIMIT 1`)
      .bind(visitor,wechat,englishName).first();
    if (current || !duplicate.import_source || !duplicate.needs_review || !sameEmail || !sameEnglishName || (!samePhone && !ownedRegistration)) {
      return problem('这个微信号已有资料。如曾填过总表，请填写与总表一致的英文名、邮箱和 WhatsApp 后保存验证；也可用原私密管理码找回，或联系组织者核对。',409);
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
    pinyin_name: pinyin, email, whatsapp, whatsapp_pending: Number(whatsappPending),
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
  let linkedRegistrations = 0;
  try {
    // A saved profile must remain saved even if the optional legacy repair fails.
    linkedRegistrations = (await reconcileProfileLinks(db, owner, true)).linked;
  } catch (error) {
    console.error('Could not reconcile legacy profile links', error);
  }
  return reply({ profile, recoveredImport, linkedRegistrations }, 200, headers);
}

function schoolMembersStatement(db, id) {
  return db.prepare(`SELECT s.nickname AS registered_nickname,
      COALESCE(p.nickname,s.nickname) AS nickname, COALESCE(p.wechat_id,s.wechat_id) AS wechat_id,
      COALESCE(p.english_name,s.english_name) AS english_name,
      p.student_id,p.pinyin_name,p.family_name,p.given_name,p.email,p.whatsapp,p.whatsapp_pending,
      p.returning_student,p.previous_course,p.school_student_id,p.needs_review,s.joined_at
    FROM seats s LEFT JOIN student_profile_links link ON link.visitor = s.visitor
    LEFT JOIN student_profiles p ON p.visitor = COALESCE(link.profile_visitor,s.visitor)
    WHERE s.group_id = ? ORDER BY s.joined_at,s.rowid`).bind(id);
}

async function readSchoolMembers(db, id) {
  const { results } = await schoolMembersStatement(db, id).all();
  return results;
}
