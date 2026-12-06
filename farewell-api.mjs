// Strictly read-only (SELECT only) API for the winter farewell archive page.
// Never mutates D1 and explicitly constructs every returned field so no email,
// WhatsApp, management code, or internal visitor/student ID can ever leak.

const CLOSED_ENROLLMENT_ROUTES = new Set([
  '/api/create',
  '/api/join',
  '/api/leave',
  '/api/profile-save',
  '/api/profile-recover',
  '/api/rules-start',
  '/api/rules-answer',
  '/api/rules-confirm',
  '/api/comments-post',
  '/api/comments-delete',
]);

function isClosedEnrollmentRoute(pathname) {
  return CLOSED_ENROLLMENT_ROUTES.has(pathname);
}

function closedEnrollmentMessage(pathname) {
  if (pathname === '/api/leave') {
    return '当前页面已关闭取消报名入口，如有需要请在班群联系管理员。';
  }
  if (pathname === '/api/profile-save' || pathname === '/api/profile-recover') {
    return '当前页面已关闭资料提交入口，后续安排请留意群内新网站通知。';
  }
  if (pathname === '/api/comments-post' || pathname === '/api/comments-delete') {
    return '当前页面已转为只读模式。';
  }
  return '前三批的报名已结束，当前页面不再支持新建或加入班级。';
}

function farewellNormalize(value) {
  return String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/gu, '');
}

function buildPublicMember(seat) {
  return {
    nickname: String(seat.nickname ?? '').trim(),
    englishName: String(seat.english_name ?? '').trim(),
    wechatId: String(seat.wechat_id ?? '').trim(),
  };
}

function buildPublicClass(meta, members, includeMembers) {
  const result = {
    classCode: String(meta.classCode),
    shortCode: String(meta.shortCode),
    name: String(meta.name),
    language: String(meta.language),
    level: String(meta.level),
    schedule: meta.schedule.map(slot => ({
      day: Number(slot.day),
      start: String(slot.start),
      end: String(slot.end),
    })),
    lockStatus: String(meta.lockStatus),
    locked: Boolean(meta.locked),
    memberCount: members.length,
    capacity: Number(meta.capacity),
  };
  if (includeMembers) {
    result.members = members.map(buildPublicMember);
  }
  return result;
}

async function readFarewellSnapshot(db) {
  // Strictly SELECT-only queries; never write to D1.
  const { results: groupRows } = await db.prepare(`
    SELECT
      g.id,
      g.kind,
      g.language,
      g.level,
      g.schedule,
      g.capacity,
      g.filled_at,
      g.cancelled_at,
      g.fixed_number,
      n.number AS lock_number
    FROM groups g
    LEFT JOIN group_lock_numbers n ON n.group_id = g.id
    ORDER BY g.rowid
  `).all();

  const { results: seatRows } = await db.prepare(`
    SELECT
      s.group_id,
      COALESCE(NULLIF(TRIM(p.nickname), ''), s.nickname) AS nickname,
      COALESCE(NULLIF(TRIM(p.english_name), ''), s.english_name) AS english_name,
      COALESCE(NULLIF(TRIM(p.wechat_id), ''), s.wechat_id) AS wechat_id,
      s.nickname AS seat_nickname,
      s.english_name AS seat_english_name,
      COALESCE(link.profile_visitor, s.visitor) AS person_key
    FROM seats s
    LEFT JOIN student_profile_links link ON link.visitor = s.visitor
    LEFT JOIN student_profiles p ON p.visitor = COALESCE(link.profile_visitor, s.visitor)
    ORDER BY s.joined_at, s.rowid
  `).all();

  const labels = classLabels(groupRows);
  const seatsByGroup = new Map();
  for (const seat of seatRows) {
    if (!seatsByGroup.has(seat.group_id)) seatsByGroup.set(seat.group_id, []);
    seatsByGroup.get(seat.group_id).push(seat);
  }

  const classes = [];
  const byId = new Map();
  for (const row of groupRows) {
    if (!activeGroup(row)) continue;
    const label = labels.get(row.id);
    if (!label) continue;
    const members = seatsByGroup.get(row.id) ?? [];
    const hasLockNumber = row.lock_number != null;
    const locked = classLocked(row) || hasLockNumber;
    const lockNumStr = hasLockNumber ? String(row.lock_number).padStart(3, '0') : null;
    const prefix = codePrefixes[row.language] ?? 'CLS';
    const seqStr = String(label.number).padStart(2, '0');
    const classCode = lockNumStr ? `${lockNumStr}-${prefix}-${seqStr}` : `LC-${prefix}-${seqStr}`;
    const shortCode = `LC-${prefix}-${seqStr}`;
    const lockStatus = locked
      ? '已锁班'
      : (row.filled_at != null || members.length >= Number(row.capacity) ? '已满员（待锁班）' : '未锁班');
    let parsedSchedule = [];
    try {
      parsedSchedule = typeof row.schedule === 'string' ? JSON.parse(row.schedule) : (row.schedule ?? []);
    } catch {
      parsedSchedule = [];
    }
    const meta = {
      id: row.id,
      classCode,
      shortCode,
      lockNumStr,
      suffixCode: `${prefix}-${seqStr}`,
      name: label.name,
      language: row.language,
      level: taughtLevel(row),
      schedule: Array.isArray(parsedSchedule) ? parsedSchedule : [],
      lockStatus,
      locked,
      capacity: Number(row.capacity),
      members,
    };
    classes.push(meta);
    byId.set(row.id, meta);
  }

  return { classes, byId };
}

function matchesClassCode(meta, normalizedQuery) {
  if (!normalizedQuery) return false;
  const compact = normalizedQuery.replace(/[-_]/g, '');
  const candidates = [
    meta.classCode,
    meta.shortCode,
    meta.suffixCode,
    meta.name,
    meta.lockNumStr ? `${meta.lockNumStr}-${meta.suffixCode}` : '',
    meta.lockNumStr ?? '',
  ].filter(Boolean);
  for (const candidate of candidates) {
    const norm = farewellNormalize(candidate);
    if (norm === normalizedQuery || norm.replace(/[-_]/g, '') === compact) {
      return true;
    }
  }
  return false;
}

function groupStudentsAcrossClasses(classes) {
  // Merge seats belonging to the same student across multiple classes using
  // either identical non-empty WeChat ID or identical internal person_key.
  // Internal keys are never included in API responses.
  const buckets = [];
  const keyToBucket = new Map();

  for (const meta of classes) {
    for (const seat of meta.members) {
      const wxNorm = farewellNormalize(seat.wechat_id);
      const pKey = seat.person_key ? `p:${seat.person_key}` : '';
      const wxKey = wxNorm ? `wx:${wxNorm}` : '';
      let target = (wxKey && keyToBucket.get(wxKey)) || (pKey && keyToBucket.get(pKey)) || null;
      if (!target) {
        target = {
          nickname: String(seat.nickname ?? '').trim(),
          englishName: String(seat.english_name ?? '').trim(),
          wechatId: String(seat.wechat_id ?? '').trim(),
          aliases: new Set(),
          classMap: new Map(),
          keys: new Set(),
        };
        buckets.push(target);
      } else {
        // If two buckets need merging (one matched by wxKey, another by pKey)
        const other = wxKey && pKey && keyToBucket.get(wxKey) !== keyToBucket.get(pKey)
          ? (target === keyToBucket.get(wxKey) ? keyToBucket.get(pKey) : keyToBucket.get(wxKey))
          : null;
        if (other && other !== target) {
          for (const a of other.aliases) target.aliases.add(a);
          for (const [cid, cmeta] of other.classMap) target.classMap.set(cid, cmeta);
          for (const k of other.keys) {
            target.keys.add(k);
            keyToBucket.set(k, target);
          }
          if (!target.nickname && other.nickname) target.nickname = other.nickname;
          if (!target.englishName && other.englishName) target.englishName = other.englishName;
          if (!target.wechatId && other.wechatId) target.wechatId = other.wechatId;
          other.merged = true;
        }
      }
      if (!target.nickname && seat.nickname) target.nickname = String(seat.nickname).trim();
      if (!target.englishName && seat.english_name) target.englishName = String(seat.english_name).trim();
      if (!target.wechatId && seat.wechat_id) target.wechatId = String(seat.wechat_id).trim();
      for (const raw of [seat.nickname, seat.english_name, seat.seat_nickname, seat.seat_english_name]) {
        const norm = farewellNormalize(raw);
        if (norm) target.aliases.add(norm);
      }
      target.classMap.set(meta.id, meta);
      if (wxKey) {
        target.keys.add(wxKey);
        keyToBucket.set(wxKey, target);
      }
      if (pKey) {
        target.keys.add(pKey);
        keyToBucket.set(pKey, target);
      }
    }
  }
  return buckets.filter(b => !b.merged);
}

async function handleFarewellApi(request, db, url) {
  if (request.method !== 'GET') {
    return problem('当前查询接口仅支持只读访问。', 405);
  }

  if (url.pathname === '/api/farewell/classes') {
    const { classes } = await readFarewellSnapshot(db);
    return reply({
      classes: classes.map(meta => buildPublicClass(meta, meta.members, false)),
    });
  }

  if (url.pathname === '/api/farewell/class') {
    const rawCode = (url.searchParams.get('code') ?? '').trim();
    const normCode = farewellNormalize(rawCode);
    if (!normCode || normCode.length > 40) {
      return problem('请提供有效的班级编号。', 400);
    }
    const { classes } = await readFarewellSnapshot(db);
    const matched = classes.find(meta => matchesClassCode(meta, normCode));
    if (!matched) {
      return problem('没有找到这个班级。', 404);
    }
    return reply({
      classInfo: buildPublicClass(matched, matched.members, true),
    });
  }

  if (url.pathname === '/api/farewell/lookup') {
    const rawQuery = (url.searchParams.get('q') ?? '').trim();
    const normQuery = farewellNormalize(rawQuery);
    if (!normQuery || normQuery.length > 80) {
      return problem('请输入微信昵称、英文名或班级编号。', 400);
    }
    const { classes } = await readFarewellSnapshot(db);

    const matchedClasses = classes.filter(meta => matchesClassCode(meta, normQuery));
    const students = groupStudentsAcrossClasses(classes);

    const exactPeople = [];
    const partialPeople = [];
    for (const student of students) {
      let exact = false;
      let partial = false;
      for (const alias of student.aliases) {
        if (alias === normQuery) {
          exact = true;
          break;
        }
        if (normQuery.length >= 2 && alias.includes(normQuery)) {
          partial = true;
        }
      }
      if (exact) exactPeople.push(student);
      else if (partial) partialPeople.push(student);
    }

    const chosenPeople = exactPeople.length > 0 ? exactPeople : partialPeople;
    const publicPeople = chosenPeople.slice(0, 30).map(student => {
      const studentClasses = Array.from(student.classMap.values()).map(meta =>
        buildPublicClass(meta, meta.members, true)
      );
      return {
        nickname: String(student.nickname),
        englishName: String(student.englishName),
        wechatId: String(student.wechatId),
        classCount: studentClasses.length,
        classes: studentClasses,
      };
    });

    return reply({
      query: rawQuery,
      classes: matchedClasses.map(meta => buildPublicClass(meta, meta.members, true)),
      people: publicPeople,
    });
  }

  return problem('找不到这个查询接口。', 404);
}
