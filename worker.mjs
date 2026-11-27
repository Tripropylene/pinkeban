const classLockDelay = 24 * 60 * 60 * 1000;
// Organizer-approved early lock for LC-EN-05. Keep filled_at as the actual full time.
// These locked classes can refill vacant seats with the original lock numbers.
const lockedClassesAcceptingReplacements = new Set([
  'c894227d-8840-4f6b-9d4c-5e8fb3e1013d',
  '26ab94b7-3d17-4a84-a6e7-931f81e98ba9',
]);
const speakingFiveId = '295b19d3-de1f-4be8-8899-23ea8f6d6f1a';
const speakingFiveLockAt = Date.parse('2026-11-21T10:30:00+08:00');
const groupLockAt = row => row.id === speakingFiveId ? speakingFiveLockAt
  : row.filled_at == null ? null : Number(row.filled_at) + classLockDelay;
const classLocked = row => {
  const lockAt = row ? groupLockAt(row) : null;
  return lockAt != null && lockAt <= Date.now();
};
const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const reply = (data, status = 200, headers = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', ...headers },
});
const problem = (message, status = 400) => reply({ message }, status);

function validNickname(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 20;
}


function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function normalizeLookup(value) {
  return value.normalize('NFKC').toLowerCase().replace(/\s/gu, '');
}
async function lookupHash(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeLookup(value)));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
async function readMembers(db, id) {
  const { results } = await db.prepare('SELECT nickname, wechat_id, english_name, joined_at FROM seats WHERE group_id = ? ORDER BY joined_at, rowid').bind(id).all();
  return results;
}
async function describeGroup(db, row, labels) {
  return { id: row.id, kind: row.kind, language: row.language, level: taughtLevel(row),
    ...(row.language === '英语口语' && row.level.includes('/') ? { entryLevel: row.level } : {}),
    note: row.note ?? '',
    ...(row.discussion_cursor !== undefined ? { discussionCursor: Number(row.discussion_cursor), discussionHistory: Boolean(row.discussion_history) } : {}),
    lockAt: groupLockAt(row),
    acceptsReplacements: lockedClassesAcceptingReplacements.has(row.id),
    schedule: typeof row.schedule === 'string' ? JSON.parse(row.schedule) : row.schedule,
    capacity: row.capacity, joined: Boolean(row.joined), occupied: row.occupied === undefined ? (await readMembers(db,row.id)).length : Number(row.occupied),
    ...(labels.get(row.id) ?? { name: groupName(row, labels) }) };
}

const courseLevels = {
  '雅思': ['6.5','7.5'], '英语口语': ['A2','B1','B2','B2+'],
  '法语': ['A1.1','A1.2','A2.1','A2.2','B1.1','B1.2','B2.1','B2.2'],
  '德语': ['A1.1','A1.2','A2.1','A2.2','B1.1','B1.2','B2.1','B2.2'],
  '西班牙语': ['A1.1','A1.2','A2.1','A2.2','B1.1','B1.2','B2.1','B2.2'],
  '阿拉伯语': ['A1.1','A1.2','A2.1','A2.2','B1.1','B1.2','B2.1','B2.2'],
  '日语': ['零基础','N5','N4','N3','N2','N1'],
};
const taughtLevel = row => row.language === '英语口语' ? row.level.split('/').at(-1) : row.level;
const activeGroup = row => row && row.cancelled_at == null && (row.kind === 'student' || officialMetadata.has(row.id));

const codePrefixes = {
  '雅思': 'IELTS',
  '英语口语': 'EN',
  '法语': 'FR',
  '德语': 'DE',
  '西班牙语': 'ES',
  '阿拉伯语': 'AR',
  '日语': 'JA',
};

const chineseDigits = '零一二三四五六七八九';
function classOrdinal(number) {
  if (number < 10) return chineseDigits[number];
  if (number >= 100) return String(number);
  const tens = Math.floor(number / 10);
  const units = number % 10;
  return (tens === 1 ? '' : chineseDigits[tens]) + '十' + (units ? chineseDigits[units] : '');
}

function classLabels(rows) {
  const active = rows.filter(activeGroup);
  const official = new Map(active.filter(row => row.kind === 'official').map(row => [row.id, row]));
  const students = active.filter(row => row.kind === 'student');
  const ordered = [...officialGroups.map(group => official.get(group.id)).filter(Boolean), ...students];
  // Once a class has formed, reserve its number even if it later reopens.
  const reserved = new Map();
  for (const row of rows) if (row.fixed_number != null) {
    if (!reserved.has(row.language)) reserved.set(row.language, new Set());
    reserved.get(row.language).add(Number(row.fixed_number));
  }
  return new Map(ordered.map(row => {
    if (!reserved.has(row.language)) reserved.set(row.language, new Set());
    const used = reserved.get(row.language);
    let number = row.fixed_number == null ? 1 : Number(row.fixed_number);
    if (row.fixed_number == null) {
      while (used.has(number)) number++;
      used.add(number);
    }
    return [row.id, {
      number,
      lockNumber: classLocked(row) && row.lock_number != null ? String(row.lock_number).padStart(3, '0') : null,
      name: row.language + classOrdinal(number) + '班',
      code: 'LC-' + codePrefixes[row.language] + '-' + String(number).padStart(2, '0'),
    }];
  }));
}

const groupName = (row, labels) => labels.get(row.id)?.name ?? (row.language + ' ' + taughtLevel(row) + ' 班');

// One atomic statement chooses and freezes numbers from the same DB snapshot.
// Both the SQL and classLabels use official-list order, then student row order.
const freezeClassNumbersSQL = `
  WITH RECURSIVE
  official AS (SELECT value AS id, CAST(key AS INTEGER) AS position FROM json_each(?)),
  sequence(number) AS (
    SELECT 1 UNION ALL SELECT number + 1 FROM sequence
    WHERE number < (SELECT count(*) + COALESCE(MAX(fixed_number), 0) FROM groups)
  ),
  pending AS (
    SELECT g.id, g.language, g.filled_at, g.capacity,
      (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied,
      row_number() OVER (PARTITION BY g.language ORDER BY
        CASE WHEN g.kind = 'official' THEN 0 ELSE 1 END, o.position, g.rowid) AS position
    FROM groups g LEFT JOIN official o ON o.id = g.id
    WHERE g.cancelled_at IS NULL AND g.fixed_number IS NULL
      AND (g.kind = 'student' OR o.id IS NOT NULL)
  ),
  available AS (
    SELECT languages.language, sequence.number,
      row_number() OVER (PARTITION BY languages.language ORDER BY sequence.number) AS position
    FROM (SELECT DISTINCT language FROM pending) languages CROSS JOIN sequence
    WHERE NOT EXISTS (SELECT 1 FROM groups g WHERE g.language = languages.language
      AND g.fixed_number = sequence.number)
  ),
  assignments AS (
    SELECT p.id, a.number FROM pending p JOIN available a
      ON a.language = p.language AND a.position = p.position
    WHERE p.filled_at IS NOT NULL OR p.occupied >= p.capacity OR p.id = ?
  )
  UPDATE groups SET fixed_number = (SELECT number FROM assignments WHERE id = groups.id)
  WHERE id IN (SELECT id FROM assignments) AND fixed_number IS NULL
`;
// Permanent global serials are allocated only after a class locks. Keeping the
// registry separate from groups preserves serials when a class is reopened or removed.
const assignLockedNumbersSQL = `
  INSERT INTO group_lock_numbers (group_id, locked_at)
  SELECT g.id, CASE WHEN g.id = ? THEN ? ELSE g.filled_at + ? END AS lock_time
  FROM groups g
  WHERE g.cancelled_at IS NULL
    AND (g.kind = 'student' OR g.id IN (SELECT value FROM json_each(?)))
    AND NOT EXISTS (SELECT 1 FROM group_lock_numbers n WHERE n.group_id = g.id)
    AND (CASE WHEN g.id = ? THEN ? ELSE g.filled_at + ? END) <= ?
  ORDER BY lock_time, g.created_at, g.id
`;
function lockNumberStatements(db) {
  // Organizer correction: reserve 023 for the existing Arabic A1.1 class.
  // Update only the original assignment and never displace another class.
  return [
    db.prepare(`UPDATE group_lock_numbers SET number = 23
      WHERE group_id = '9ca67e2b-4c71-4466-a13b-c9358bd87ec3' AND number = 21
        AND NOT EXISTS (SELECT 1 FROM group_lock_numbers WHERE number = 23)`),
    db.prepare(assignLockedNumbersSQL).bind(
      speakingFiveId, speakingFiveLockAt, classLockDelay,
      JSON.stringify(officialGroups.map(group => group.id)),
      speakingFiveId, speakingFiveLockAt, classLockDelay, Date.now()
    ),
  ];
}

async function syncLockNumbers(db) {
  await db.batch(lockNumberStatements(db));
}

async function readClassLabels(db) {
  const [, , , { results }] = await db.batch([
    ...lockNumberStatements(db),
    db.prepare(freezeClassNumbersSQL).bind(JSON.stringify(officialGroups.map(group => group.id)), speakingFiveId),
    db.prepare(`SELECT g.id, g.kind, g.language, g.cancelled_at, g.fixed_number, g.filled_at,
      n.number AS lock_number FROM groups g
      LEFT JOIN group_lock_numbers n ON n.group_id = g.id ORDER BY g.rowid`),
  ]);
  return classLabels(results);
}

function canonicalSlots(slots) {
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > 5) return null;
  const result = [];
  for (const slot of slots) {
    if (!slot || !Number.isInteger(slot.day) || slot.day < 1 || slot.day > 7 || typeof slot.start !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.start)) return null;
    const [h,m] = slot.start.split(':').map(Number);
    const end = h*60+m+120;
    if (h * 60 + m < 900 || end > 1440 || ![0, 30].includes(m)) return null;
    result.push({ day: slot.day, start: slot.start, end: String(Math.floor(end/60)).padStart(2,'0') + ':' + String(end%60).padStart(2,'0') });
  }
  result.sort((a,b)=>a.day-b.day || a.start.localeCompare(b.start));
  if (result.some((slot,i)=>i && slot.day===result[i-1].day && slot.start<result[i-1].end)) return null;
  return result;
}
async function conflictMessage(db, visitor, wechat, schedule, getClassLabels) {
  const { results } = await db.prepare(`SELECT DISTINCT g.id, g.cancelled_at, g.kind, g.language, g.level, g.schedule FROM seats s JOIN groups g ON g.id=s.group_id WHERE s.visitor=? OR s.wechat_id=? COLLATE NOCASE`).bind(visitor,wechat).all();
  const days=['周一','周二','周三','周四','周五','周六','周日'];
  for (const other of results.filter(activeGroup)) for(const a of JSON.parse(other.schedule)) for(const b of schedule) {
    if(a.day===b.day && a.start<b.end && b.start<a.end) return '时间冲突：你已加入「'+groupName(other, await getClassLabels())+'」（'+days[a.day-1]+' '+a.start+'–'+a.end+'），与本班 '+days[b.day-1]+' '+b.start+'–'+b.end+' 重叠。本次未占位，请选择其他班次。';
  }
  return null;
}

// One-time organizer request: French class ten becomes a five-person class.
async function resizeFrenchTen(db) {
  const name = 'french-ten-five-seats-2026-11-19';
  const id = '1183b248-ab62-4c28-91d6-9e0b821be9ca';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(name).first()) return;
  await db.batch([
    db.prepare(`UPDATE groups SET capacity = 5,
      filled_at = CASE WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) = 5 THEN COALESCE(filled_at, ?) ELSE NULL END
      WHERE id = ? AND kind = 'student' AND cancelled_at IS NULL
        AND (SELECT count(*) FROM seats WHERE group_id = groups.id) <= 5
        AND NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)
    `).bind(Date.now(), id, name),
    db.prepare(`INSERT INTO site_imports (name) SELECT ? FROM groups
      WHERE id = ? AND kind = 'student' AND cancelled_at IS NULL AND capacity = 5
      ON CONFLICT(name) DO NOTHING`).bind(name, id),
  ]);
}

function leaveStatements(db, id, visitor, now, onceName = null) {
  return [
    db.prepare(`DELETE FROM seats WHERE group_id = ? AND visitor = ?
      AND (? IS NULL OR NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?))
      AND EXISTS (SELECT 1 FROM groups g WHERE g.id = seats.group_id AND g.cancelled_at IS NULL
        AND (g.filled_at IS NULL OR g.filled_at > ?))
    `).bind(id, visitor, onceName, onceName, now - classLockDelay),
    db.prepare(`UPDATE groups SET
      creator = CASE WHEN kind = 'student' AND (creator = ? OR
        NOT EXISTS (SELECT 1 FROM seats WHERE group_id = groups.id AND visitor = groups.creator))
        THEN '' ELSE creator END,
      filled_at = CASE WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) < capacity THEN NULL ELSE filled_at END,
      cancelled_at = CASE WHEN NOT EXISTS (SELECT 1 FROM seats WHERE group_id = groups.id)
        THEN COALESCE(cancelled_at, ?) ELSE cancelled_at END
      WHERE id = ? AND changes() > 0
    `).bind(visitor, now, id),
  ];
}

// Organizer-approved departure; the marker prevents removing a later re-enrollment.
async function transferGermanFour(db) {
  const name = 'german-four-creator-departure-2026-11-19';
  const id = 'c86f4953-9807-423f-af6b-a458cbce2986';
  const visitor = '76276181-e5f3-4cc5-beb6-47af3e4e4290';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(name).first()) return;
  await db.batch([
    ...leaveStatements(db, id, visitor, Date.now(), name),
    db.prepare(`INSERT INTO site_imports (name) SELECT ? WHERE
      EXISTS (SELECT 1 FROM groups WHERE id = ?)
      AND NOT EXISTS (SELECT 1 FROM seats WHERE group_id = ? AND visitor = ?)
      ON CONFLICT(name) DO NOTHING`).bind(name, id, id, visitor),
  ]);
}

// Organizer-approved departure from a legacy class with a departed creator.
async function leaveSpeakingSeven(db) {
  const name = 'speaking-seven-mavis-departure-2026-11-19';
  const id = '248d5a9f-0f0d-4072-85a3-c717a9fa2e3a';
  const visitor = 'b1581a18-9ea0-4aff-bc20-9c4abff44b9d';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(name).first()) return;
  await db.batch([
    ...leaveStatements(db, id, visitor, Date.now(), name),
    db.prepare(`INSERT INTO site_imports (name) SELECT ? WHERE
      EXISTS (SELECT 1 FROM groups WHERE id = ?)
      AND NOT EXISTS (SELECT 1 FROM seats WHERE group_id = ? AND visitor = ?)
      ON CONFLICT(name) DO NOTHING`).bind(name, id, id, visitor),
  ]);
}

// Organizer-approved cancellation, applied once without affecting later re-enrollment.
async function leaveSpeakingEighteen(db) {
  const name = 'speaking-eighteen-sharkwell-departure-2026-11-19';
  const id = '1a71ba0a-0bad-4c88-8cd8-9f1074f3ee26';
  const visitor = 'f535f4a5-41fe-4782-80a4-f3b1d018cfc5';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(name).first()) return;
  await db.batch([
    ...leaveStatements(db, id, visitor, Date.now(), name),
    db.prepare(`INSERT INTO site_imports (name) SELECT ? WHERE
      EXISTS (SELECT 1 FROM groups WHERE id = ?)
      AND NOT EXISTS (SELECT 1 FROM seats WHERE group_id = ? AND visitor = ?)
      ON CONFLICT(name) DO NOTHING`).bind(name, id, id, visitor),
  ]);
}

// Organizer-approved final-member departure, applied only once.
async function leaveGermanSix(db) {
  const name = 'german-six-final-departure-2026-11-19';
  const id = '6af27d07-c41a-4ed9-aa9a-65b0e7a44a4d';
  const visitor = 'dc2f8db2-d23c-474a-984b-45b24d27afd3';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(name).first()) return;
  await db.batch([
    ...leaveStatements(db, id, visitor, Date.now(), name),
    db.prepare(`INSERT INTO site_imports (name) SELECT ? WHERE
      EXISTS (SELECT 1 FROM groups WHERE id = ?)
      AND NOT EXISTS (SELECT 1 FROM seats WHERE group_id = ? AND visitor = ?)
      ON CONFLICT(name) DO NOTHING`).bind(name, id, id, visitor),
  ]);
}


async function discussion(db, action, data, visitor, admin, headers) {
  if (typeof data.id !== 'string' || !idPattern.test(data.id)) return problem('班级不存在。', 404);
  const group = await db.prepare('SELECT * FROM groups WHERE id = ?').bind(data.id).first();
  if (!activeGroup(group)) return problem('这个班级已关闭，无法讨论。', 404);
  const code = typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
  if (code && !idPattern.test(code)) return problem('报名管理码格式不正确。');
  const owner = code || visitor;
  const profileOwner = (await readStudentProfile(db,owner))?.visitor ?? owner;
  const member = action === '/api/comments-delete' ? null : await db.prepare(`
    SELECT s.group_id,s.visitor
    FROM seats s JOIN groups g ON g.id = s.group_id
    LEFT JOIN student_profile_links link ON link.visitor = s.visitor
    WHERE (s.visitor = ? OR COALESCE(link.profile_visitor,s.visitor) = ?) AND g.cancelled_at IS NULL
      AND (g.kind = 'student' OR g.id IN (SELECT value FROM json_each(?)))
    ORDER BY (s.group_id = ?) DESC, s.joined_at, s.rowid
    LIMIT 1
  `).bind(owner, profileOwner, JSON.stringify([...officialMetadata.keys()]), data.id).first();
  if (action === '/api/comments-list') {
    const after = data.after ?? 0;
    if (!Number.isSafeInteger(after) || after < 0) return problem('评论分页位置无效。');
    const { results } = await db.prepare(`
      SELECT c.rowid AS position, c.id, c.nickname, c.body, c.parent_id, c.created_at, c.deleted_at, c.source_group_id,
        c.author = ? AS own, c.author = g.creator AS creator,
        p.nickname AS reply_to, p.deleted_at AS parent_deleted
      FROM group_comments c JOIN groups g ON g.id = c.group_id
      LEFT JOIN group_comments p ON p.id = c.parent_id AND p.group_id = c.group_id
      WHERE c.group_id = ? AND c.deleted_at IS NULL AND (? = 0 OR c.rowid < ?) ORDER BY c.rowid DESC LIMIT 41
    `).bind(owner, data.id, after, after).all();
    const page = results.slice(0, 40);
    const sourceGroupId = member && member.group_id !== data.id ? member.group_id : null;
    const labels = sourceGroupId || page.some(c => !c.deleted_at && c.source_group_id)
      ? await readClassLabels(db) : null;
    const sourceClass = id => id ? (labels?.get(id)?.name ?? '其他班学员') : null;
    return reply({
      sourceClass: sourceClass(sourceGroupId),
      canComment: Boolean(member || admin),
      latestVisiblePosition: page.find(c => c.deleted_at == null)?.position ?? null,
      hasDiscussionHistory: results.length > 0,
      comments: page.map(c => ({
        id: c.id, nickname: c.deleted_at ? '' : c.nickname,
        sourceClass: c.deleted_at ? null : sourceClass(c.source_group_id),
        body: c.deleted_at ? '' : c.body, parentId: c.parent_id,
        replyTo: c.parent_deleted ? null : c.reply_to,
        createdAt: c.created_at, deleted: c.deleted_at != null,
        creator: Boolean(c.creator), canDelete: !c.deleted_at && Boolean(c.own || admin),
      })),
      next: results.length > 40 ? page.at(-1).position : null,
    }, 200, headers);
  }
  if (action === '/api/comments-delete') {
    if (typeof data.commentId !== 'string' || !idPattern.test(data.commentId)) return problem('评论不存在。', 404);
    const removed = await db.prepare(`
      UPDATE group_comments SET body = '', deleted_at = ?
      WHERE id = ? AND group_id = ? AND (author = ? OR ?) AND deleted_at IS NULL
    `).bind(Date.now(), data.commentId, data.id, owner, Number(admin)).run();
    if (!removed.meta.changes) {
      const existing = await db.prepare('SELECT author, deleted_at FROM group_comments WHERE id = ? AND group_id = ?').bind(data.commentId, data.id).first();
      if (!existing || (existing.author !== owner && !admin)) return problem('只能删除自己的评论。', 403);
    }
    return reply({ ok: true }, 200, headers);
  }
  const body = typeof data.body === 'string' ? data.body.trim() : '';
  const parentId = data.parentId ?? null;
  if (!body || body.length > 500) return problem('请填写 1–500 字的评论。');
  if (!idPattern.test(data.commentId ?? '')) return problem('评论编号无效，请重新打开讨论区。');
  if (parentId !== null && (typeof parentId !== 'string' || !idPattern.test(parentId))) return problem('回复的评论无效。');
  if (!member && !admin) return problem('已报名的同学才能发言。请使用报名时的浏览器或填写报名管理码。', 403);
  const existing = await db.prepare('SELECT group_id, author FROM group_comments WHERE id = ?').bind(data.commentId).first();
  if (existing) {
    if (existing.group_id !== data.id || existing.author !== owner) return problem('评论编号重复，请重试。', 409);
    return reply({ ok: true }, 200, headers);
  }
  const inserted = await db.prepare(`
    INSERT INTO group_comments (id, group_id, author, nickname, body, parent_id, created_at, source_group_id)
    SELECT ?, g.id, ?, COALESCE(profile.nickname, s.nickname, '组织者'), ?, ?, ?,
      CASE WHEN s.group_id <> g.id THEN s.group_id END
    FROM groups g
    LEFT JOIN seats s ON s.group_id = ? AND s.visitor = ?
      AND EXISTS (SELECT 1 FROM groups source WHERE source.id = s.group_id AND source.cancelled_at IS NULL)
    LEFT JOIN student_profile_links profile_link ON profile_link.visitor = s.visitor
    LEFT JOIN student_profiles profile ON profile.visitor = COALESCE(profile_link.profile_visitor,s.visitor)
    WHERE g.id = ? AND g.cancelled_at IS NULL AND (s.visitor IS NOT NULL OR ?)
      AND (? IS NULL OR EXISTS (
        SELECT 1 FROM group_comments p WHERE p.id = ? AND p.group_id = g.id AND p.deleted_at IS NULL
      ))
    ON CONFLICT(id) DO NOTHING
  `).bind(data.commentId, owner, body, parentId, Date.now(), member?.group_id ?? null, member?.visitor ?? owner, data.id, Number(admin), parentId, parentId).run();
  if (!inserted.meta.changes) return problem('未能发送：报名状态或回复的评论已变化，请刷新后重试。', 409);
  return reply({ ok: true }, 200, headers);
}

// Organizer-approved extra seat, preserving the existing full-class countdown.
async function openSpeakingSixteenSeat(db) {
  const marker = 'speaking-sixteen-six-seats-preserve-lock-2026-11-20';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(marker).first()) return;
  await db.batch([
    db.prepare(`UPDATE groups SET capacity = 6
      WHERE id = ? AND cancelled_at IS NULL AND capacity = 5
        AND filled_at = 1795101700078
        AND (SELECT count(*) FROM seats WHERE group_id = groups.id) = 5
        AND NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)
    `).bind('1a71ba0a-0bad-4c88-8cd8-9f1074f3ee26', marker),
    db.prepare('INSERT INTO site_imports (name) SELECT ? WHERE changes() = 1 ON CONFLICT(name) DO NOTHING').bind(marker),
  ]);
}

// Organizer-approved extra seat with the original lock deadline retained.
async function openSpeakingTwoSeat(db) {
  const marker = 'speaking-two-eight-seats-preserve-lock-2026-11-20';
  if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(marker).first()) return;
  await db.batch([
    db.prepare(`UPDATE groups SET capacity = 8
      WHERE id = ? AND cancelled_at IS NULL AND capacity = 7
        AND filled_at = 1795147863000
        AND (SELECT count(*) FROM seats WHERE group_id = groups.id) = 7
        AND NOT EXISTS (SELECT 1 FROM site_imports WHERE name = ?)
    `).bind('1dd92270-4e1a-4c84-b0ae-cef57c38259e', marker),
    db.prepare('INSERT INTO site_imports (name) SELECT ? WHERE changes() = 1 ON CONFLICT(name) DO NOTHING').bind(marker),
  ]);
}

async function quickMatchLookup(request, db, url) {
  if (request.method !== 'POST') return problem('找不到这个页面。', 404);
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return problem('请从拼课广场提交。', 403);
  }
  const body = await request.text();
  if (body.length > 1024) return problem('填写内容过长。', 413);
  let data;
  try { data = JSON.parse(body); } catch { return problem('无法读取提交内容。'); }
  const normalize = value => value.normalize('NFKC').trim().toLowerCase();
  const query = typeof data?.query === 'string' ? normalize(data.query) : '';
  if (!query || query.length > 80 || idPattern.test(query)) return problem('请输入报名昵称、英文名或微信 ID。');
  const { results } = await db.prepare(`
    SELECT s.group_id, g.kind, s.nickname, s.english_name, s.wechat_id,
      p.nickname AS profile_nickname, p.english_name AS profile_english, p.wechat_id AS profile_wechat
    FROM seats s JOIN groups g ON g.id = s.group_id
    LEFT JOIN student_profile_links link ON link.visitor = s.visitor
    LEFT JOIN student_profiles p ON p.visitor = COALESCE(link.profile_visitor,s.visitor)
    WHERE g.cancelled_at IS NULL
  `).all();
  const groupIds = new Set();
  for (const seat of results) {
    if (seat.kind !== 'student' && !officialMetadata.has(seat.group_id)) continue;
    if ([seat.nickname, seat.english_name, seat.wechat_id, seat.profile_nickname,
      seat.profile_english, seat.profile_wechat].some(value => typeof value === 'string' && normalize(value) === query)) {
      groupIds.add(seat.group_id);
    }
  }
  return reply({ groupIds: [...groupIds] });
}

let legacyRefresh;
async function refreshLegacyChanges(db) {
  if (!legacyRefresh) {
    legacyRefresh = (async () => {
      const marker = 'historical-class-updates-through-2026-11-26';
      if (await db.prepare('SELECT 1 FROM site_imports WHERE name = ?').bind(marker).first()) return;
      await applyLegacyChanges(db);
      await db.prepare('INSERT OR IGNORE INTO site_imports (name) VALUES (?)').bind(marker).run();
    })().catch(error => { legacyRefresh = null; throw error; });
  }
  await legacyRefresh;
}

async function applyLegacyChanges(db) {
  await cancelEmptyGroups(db);
  await resizeFrenchTen(db);
  await transferGermanFour(db);
  await leaveSpeakingSeven(db);
  await leaveSpeakingEighteen(db);
  await leaveGermanSix(db);
  await openSpeakingSixteenSeat(db);
  await openSpeakingTwoSeat(db);
  await db.prepare(
    "UPDATE groups SET cancelled_at = ? WHERE id = ? AND kind = 'student' AND cancelled_at IS NULL"
  ).bind(Date.now(), '00cbb959-cc67-4406-b1ce-d7415882d1fd').run();
}

async function api(request, env, url) {
  if (url.pathname === '/api/quick-match-lookup') return quickMatchLookup(request, env.DB, url);
  const admin = Boolean(env.ADMIN_EMAIL && request.headers.get('oai-authenticated-user-id') &&
    request.headers.get('oai-authenticated-user-email')?.toLowerCase() === env.ADMIN_EMAIL.toLowerCase());
  if (url.pathname.startsWith('/api/admin/rosters')) {
    if (!admin) return problem('请以组织者身份登录。', 403);
    await applyFirstBatchRosterCorrections(env);
    return rosterExport(request, env.DB, url.pathname);
  }
  const oldVisitor = request.headers.get('Cookie')?.match(/(?:^|;\s*)pinke=([^;]+)/)?.[1] ?? '';
  const visitor = idPattern.test(oldVisitor) ? oldVisitor : crypto.randomUUID();
  const headers = visitor === oldVisitor ? {} : {
    'Set-Cookie': 'pinke=' + visitor + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax',
  };
  if (request.method === 'GET' && url.pathname === '/api/my-code') {
    return reply({ managementCode: visitor },200,headers);
  }
  if (request.method === 'GET' && url.pathname === '/api/profile') {
    return profileResponse(env.DB, visitor, headers);
  }
  if (url.pathname === '/api/profile-import') {
    return importMasterInformation(request, env, url);
  }
  await importOfficialGroups(env.DB);
  // Freeze current formed/locked names before any leave, cancellation or resize.
  const stableLabels = await readClassLabels(env.DB);
  await refreshLegacyChanges(env.DB);
  const getClassLabels = async () => stableLabels;
  if (request.method === 'GET' && url.pathname === '/api/school-groups') {
    const { results } = await env.DB.prepare(`
      SELECT g.id, g.kind, g.language, g.level, g.schedule, g.capacity, g.filled_at, g.rowid AS art_order,
        (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied
      FROM groups g WHERE g.cancelled_at IS NULL ORDER BY g.rowid
    `).all();
    const labels = stableLabels;
    return reply({ groups: results.filter(activeGroup).map(row => ({
      id: row.id, language: row.language, level: taughtLevel(row),
      code: labels.get(row.id)?.code, number: labels.get(row.id)?.number,
      lockNumber: labels.get(row.id)?.lockNumber ?? null,
      illustrations: classIllustrations(row),
      schedule: JSON.parse(row.schedule), capacity: Number(row.capacity), occupied: Number(row.occupied),
      lockAt: groupLockAt(row),
    })) }, 200, headers);
  }
  if (request.method === 'GET' && url.pathname === '/api/groups') {
    await applyConfiguredEmailCorrection(env);
    await applyFirstBatchRosterCorrections(env);
    const { results } = await env.DB.prepare(`
      WITH viewer AS (
        SELECT ?1 AS visitor, COALESCE(
          (SELECT profile_visitor FROM student_profile_links WHERE visitor = ?1), ?1
        ) AS profile_visitor
      )
      SELECT g.id, g.kind, g.language, g.level, g.schedule, g.capacity, g.rowid AS art_order, g.filled_at, n.note,
        (SELECT COALESCE(MAX(c.rowid), 0) FROM group_comments c WHERE c.group_id = g.id AND c.deleted_at IS NULL) AS discussion_cursor,
        EXISTS(SELECT 1 FROM group_comments c WHERE c.group_id = g.id) AS discussion_history,
        (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied,
        EXISTS(SELECT 1 FROM seats s LEFT JOIN student_profile_links link ON link.visitor = s.visitor
          WHERE s.group_id = g.id AND (s.visitor = viewer.visitor OR COALESCE(link.profile_visitor,s.visitor) = viewer.profile_visitor)) AS joined
      FROM groups g LEFT JOIN group_notes n ON n.group_id = g.id CROSS JOIN viewer
      WHERE g.cancelled_at IS NULL AND (?2 OR g.kind IN ('official','student')) ORDER BY g.rowid
    `).bind(visitor, Number(admin)).all();
    const visible = results.filter(row => admin || activeGroup(row));
    const names = stableLabels;
    const groups = await Promise.all(visible.map(async row => ({
      ...await describeGroup(env.DB, row, names),
      illustrations: classIllustrations(row),
    })));
    return reply({ admin, groups }, 200, headers);
  }

  if (request.method === 'GET' && ['/api/members', '/api/members.csv'].includes(url.pathname)) {
    const id = url.searchParams.get('id') ?? '';
    if (!idPattern.test(id)) return problem('班级不存在。', 404);
    const selectedGroup = await env.DB.prepare('SELECT * FROM groups WHERE id=?').bind(id).first();
    if (!selectedGroup || (!admin && !activeGroup(selectedGroup))) return problem('班级不存在。', 404);
    if (url.pathname === '/api/members.csv' && !admin) return problem('请以组织者身份登录导出名单。', 403);
    const results = await readSchoolMembers(env.DB, id, admin);
    if (url.pathname === '/api/members') return reply({ admin, members: results.map(member => admin ? member : ({ nickname: member.nickname, english_name: member.english_name })) });
    const group = selectedGroup;
    const days = '一二三四五六日';
    const schedule = JSON.parse(group.schedule).map(slot => '周' + days[slot.day - 1] + slot.start.replace(':', '')).join('-');
    const filename = groupName(group, await getClassLabels()) + '-' + group.level + '-' + schedule + '-报名名单.csv';
    const rows = [['序号 / No.', '微信昵称 / WeChat nickname', '姓（拼音） / Family name', '名（拼音） / Given name', '原姓名拼音（待核对） / Legacy name awaiting review',
      '英文名 / English name', '邮箱 / Email', 'WhatsApp',
      '微信号 / WeChat ID', '平台学员编号 / Student ID', '资料状态 / Profile status'],
      ...results.map((row, index) => [index + 1, row.nickname, row.family_name, row.given_name,
        row.family_name && row.given_name ? '' : row.pinyin_name, row.english_name,
        row.email, row.whatsapp_pending ? '暂未开通 / Not set up yet' : row.whatsapp,
        row.wechat_id,row.student_id,
        ['已完善 / Complete','待本人核对 / Review required','待补填 / Incomplete'][rosterProfileStatus(row)]])];
    return new Response('\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n', {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': "attachment; filename=roster.csv; filename*=UTF-8''" +
          encodeURIComponent(filename).replace(/[!'()*]/g, ch => '%' + ch.charCodeAt(0).toString(16)),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
  if (request.method !== 'POST') return problem('找不到这个页面。', 404);
  if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return problem('请从拼课广场提交。', 403);
  }
  const body = await request.text();
  if (body.length > 4096) return problem('填写内容过长。', 413);
  let data;
  try { data = JSON.parse(body); } catch { return problem('无法读取提交内容。'); }
  if (!data || typeof data !== 'object') return problem('无法读取提交内容。');

  if (['/api/rules-start','/api/rules-answer','/api/rules-confirm'].includes(url.pathname)) {
    return handleEnrollmentConsent(env.DB,url.pathname,data,visitor,headers);
  }

  if (url.pathname === '/api/admin/profile-recovery-code') {
    return admin ? issueProfileRecoveryCode(env.DB, data) : problem('请以组织者身份登录。', 403);
  }
  if (['/api/profile-save', '/api/profile-recover'].includes(url.pathname)) {
    return handleStudentProfile(env.DB, url.pathname, data, visitor, headers);
  }
  if (['/api/create', '/api/join'].includes(url.pathname)) {
    if (!await validEnrollmentConsent(env.DB,data,visitor,url.pathname==='/api/join'?'join':'create')) {
      return problem('请先阅读并确认报名须知，再提交报名。',409);
    }
    const profile = await readStudentProfile(env.DB, visitor);
    if (!profile && url.pathname === '/api/join' && lockedClassesAcceptingReplacements.has(data.id)) {
      return problem('请先填写并保存学员资料，再报名补位。', 409);
    }
    if (profile) {
      if (rosterProfileStatus(profile) !== 0) return problem('请先核对并保存学员资料，补全姓名、邮箱和 WhatsApp 号码。', 409);
      data.nickname = profile.nickname;
      data.wechat = profile.wechat_id;
      data.englishName = profile.english_name;
    }
  }

  if (['/api/comments-list', '/api/comments-post', '/api/comments-delete'].includes(url.pathname)) {
    return discussion(env.DB, url.pathname, data, visitor, admin, headers);
  }

  if (['/api/my-created-groups', '/api/group-note', '/api/group-capacity', '/api/group-schedule'].includes(url.pathname)) {
    const code = typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
    if (code && !idPattern.test(code)) return problem('报名管理码格式不正确。');
    // Class edits are reserved for the organizer, including legacy inherited managers.
    if (!admin) {
      if (url.pathname === '/api/my-created-groups') return reply({ groups: [] }, 200, headers);
      return problem('班级修改请联系组织者。成员可使用报名管理码自行退出。', 403);
    }
    const selected = typeof data.id === 'string'
      ? await env.DB.prepare('SELECT creator FROM groups WHERE id = ?').bind(data.id).first()
      : null;
    const owner = selected?.creator ?? '';
    if (url.pathname === '/api/my-created-groups') {
      const { results } = await env.DB.prepare(`
        SELECT g.*, n.note, (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied,
          EXISTS(SELECT 1 FROM seats WHERE group_id = g.id AND visitor = ?) AS joined
        FROM groups g LEFT JOIN group_notes n ON n.group_id = g.id
        WHERE (? OR g.creator = ?) AND g.kind = 'student' AND g.cancelled_at IS NULL
        ORDER BY g.created_at DESC
      `).bind(owner, Number(admin), owner).all();
      const names = await getClassLabels();
      const groups = await Promise.all(results.map(row => describeGroup(env.DB, row, names)));
      return reply({ groups }, 200, headers);
    }

    if (typeof data.id !== 'string' || !idPattern.test(data.id)) return problem('班级不存在。', 404);
    if (url.pathname === '/api/group-schedule') {
      const schedule = canonicalSlots(data.schedule);
      if (!schedule) return problem('请选择每周1至5个时段，开始时间限北京时间15:00–22:00的整点或半点，每次2小时；时段不能重叠。');
      const friday = schedule.filter(slot => slot.day === 5);
      const slots = JSON.stringify(schedule), active = JSON.stringify([...officialMetadata.keys()]);
      const updated = await env.DB.prepare(`
        UPDATE groups SET schedule = ?
        WHERE id = ? AND creator = ? AND kind = 'student' AND cancelled_at IS NULL
          AND (filled_at IS NULL OR filled_at > ?)
          AND NOT EXISTS (
            SELECT 1 FROM json_each(?) incoming WHERE NOT EXISTS (
              SELECT 1 FROM json_each(groups.schedule) existing
              WHERE json_extract(existing.value,'$.day') = 5
                AND json_extract(existing.value,'$.start') = json_extract(incoming.value,'$.start')
                AND json_extract(existing.value,'$.end') = json_extract(incoming.value,'$.end')
            )
          )
          AND (SELECT count(*) FROM seats WHERE group_id = groups.id) < capacity
          AND NOT EXISTS (
            SELECT 1 FROM seats member JOIN seats other ON
              (other.visitor = member.visitor OR (member.wechat_id IS NOT NULL AND member.wechat_id <> '' AND other.wechat_id = member.wechat_id COLLATE NOCASE))
            JOIN groups g ON g.id = other.group_id, json_each(g.schedule) a, json_each(?) b
            WHERE member.group_id = groups.id AND g.id <> groups.id AND g.cancelled_at IS NULL
              AND (g.kind = 'student' OR g.id IN (SELECT value FROM json_each(?)))
              AND json_extract(a.value,'$.day') = json_extract(b.value,'$.day')
              AND json_extract(a.value,'$.start') < json_extract(b.value,'$.end')
              AND json_extract(b.value,'$.start') < json_extract(a.value,'$.end')
          )
          AND NOT EXISTS (
            SELECT 1 FROM groups g WHERE g.id <> groups.id AND g.cancelled_at IS NULL
              AND (g.kind = 'student' OR g.id IN (SELECT value FROM json_each(?)))
              AND g.language = groups.language
              AND (CASE WHEN g.language = '英语口语' AND instr(g.level,'/') > 0 THEN substr(g.level,instr(g.level,'/')+1) ELSE g.level END)
                = (CASE WHEN groups.language = '英语口语' AND instr(groups.level,'/') > 0 THEN substr(groups.level,instr(groups.level,'/')+1) ELSE groups.level END)
              AND g.capacity = groups.capacity AND g.schedule = ?
              AND (SELECT count(*) FROM seats WHERE group_id = g.id) < g.capacity
          )
      `).bind(slots, data.id, owner, Date.now() - classLockDelay, JSON.stringify(friday), slots, active, active, slots).run();
      if (!updated.meta.changes) {
        const group = await env.DB.prepare(`SELECT g.*, (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied FROM groups g WHERE id = ?`).bind(data.id).first();
        if (!group || group.creator !== owner || group.kind !== 'student' || group.cancelled_at != null) return problem('只有班级发起人可以修改上课时间。请使用建班时的浏览器或报名管理码。', 403);
        if (classLocked(group)) return problem('这个班已锁班，无法修改上课时间。', 409);
        if (friday.some(slot => !JSON.parse(group.schedule).some(existing =>
          existing.day === 5 && existing.start === slot.start && existing.end === slot.end))) {
          return problem('不能新增周五时段。原有周五时段可以保留。', 409);
        }
        if (group.occupied >= group.capacity) return problem('这个班已满员，无法修改上课时间。', 409);
        return problem('未保存：新时间与已报名同学的其他班级冲突，或已有相同科目、等级、人数和时间的未满员班级。请调整后重试。', 409);
      }
      return reply({ schedule }, 200, headers);
    }

    if (url.pathname === '/api/group-capacity') {
      const capacity = data.capacity;
      if (!Number.isInteger(capacity) || capacity < 5 || capacity > 10) return problem('请选择 5 至 10 人的满员人数。');
      const now = Date.now();
      const updated = await env.DB.prepare(`
        UPDATE groups SET capacity = ?,
          filled_at = CASE
            WHEN (SELECT count(*) FROM seats WHERE group_id = groups.id) >= ? THEN COALESCE(filled_at, ?)
            ELSE NULL
          END
        WHERE id = ? AND creator = ? AND kind = 'student' AND cancelled_at IS NULL
          AND (filled_at IS NULL OR filled_at > ?)
          AND (SELECT count(*) FROM seats WHERE group_id = groups.id) <= ?
      `).bind(capacity, capacity, now, data.id, owner, now - classLockDelay, capacity).run();
      if (!updated.meta.changes) {
        const group = await env.DB.prepare(`
          SELECT g.*, (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied
          FROM groups g WHERE id = ?
        `).bind(data.id).first();
        if (!group || group.creator !== owner || group.kind !== 'student' || group.cancelled_at != null) {
          return problem('只有班级发起人可以修改满员人数。请使用建班时的浏览器或报名管理码。', 403);
        }
        if (classLocked(group)) return problem('这个班已锁班，无法修改满员人数。', 409);
        return problem('满员人数不能少于当前已报名的 ' + group.occupied + ' 人。', 409);
      }
      return reply({ capacity }, 200, headers);
    }

    const note = typeof data.note === 'string' ? data.note.trim() : null;
    if (note === null || note.length > 300) return problem('备注最多 300 字。');
    const saved = await env.DB.prepare(`
      INSERT INTO group_notes (group_id, note)
      SELECT id, ? FROM groups WHERE id = ? AND creator = ? AND kind = 'student' AND cancelled_at IS NULL
      ON CONFLICT(group_id) DO UPDATE SET note = excluded.note
    `).bind(note, data.id, owner).run();
    if (!saved.meta.changes) return problem('只有这个班的发起人可以修改备注。请使用建班时的浏览器或报名管理码。', 403);
    return reply({ note }, 200, headers);
  }

  if (url.pathname === '/api/search') {
    const query = typeof data.query === 'string' ? normalizeLookup(data.query) : '';
    const code=typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
    if (code && !idPattern.test(code)) return problem('报名管理码格式不正确。');
    const ownerVisitor=code || visitor;
    const profileOwner = (await readStudentProfile(env.DB, ownerVisitor))?.visitor ?? ownerVisitor;
    if (!code && query && (query.length < 1 || query.length > 80)) return problem('请输入完整昵称、英文名或微信 ID（1–80 个字符），也可填写报名管理码。');
    const ownOnly = Boolean(code) || !query;
    const matches = [];
    const { results: live } = await env.DB.prepare(`
      SELECT s.group_id, s.visitor, COALESCE(p.nickname,s.nickname) AS nickname,
        COALESCE(p.english_name,s.english_name) AS english_name,
        COALESCE(p.wechat_id,s.wechat_id) AS wechat_id,
        s.nickname AS original_nickname, s.english_name AS original_english_name,
        s.wechat_id AS original_wechat_id, COALESCE(link.profile_visitor,s.visitor) AS profile_visitor, g.kind
      FROM seats s JOIN groups g ON g.id = s.group_id
      LEFT JOIN student_profile_links link ON link.visitor = s.visitor
      LEFT JOIN student_profiles p ON p.visitor = COALESCE(link.profile_visitor,s.visitor)
      WHERE g.cancelled_at IS NULL AND (? OR s.visitor = ? OR COALESCE(link.profile_visitor,s.visitor) = ?)
    `).bind(Number(!ownOnly), ownerVisitor, profileOwner).all();
    for (const seat of live) {
      if (seat.kind !== 'student' && !officialMetadata.has(seat.group_id)) continue;
      if (!ownOnly && ![seat.nickname, seat.english_name, seat.wechat_id,
        seat.original_nickname, seat.original_english_name, seat.original_wechat_id]
        .some(value => value && normalizeLookup(value) === query)) continue;
      const identity = seat.wechat_id ? await lookupHash(seat.wechat_id) : seat.visitor;
      let match = matches.find(m => m.liveHash === identity);
      if (!match) { match = { nickname: seat.nickname, english_name: seat.english_name, groups: new Map(), liveHash: identity }; matches.push(match); }
      match.groups.set(seat.group_id, Boolean(match.groups.get(seat.group_id)) || seat.visitor === ownerVisitor || seat.profile_visitor === profileOwner);
    }
    const names = await getClassLabels();
    const output = await Promise.all(matches.map(async item => ({ nickname: item.nickname, english_name: item.english_name,
      groups: (await Promise.all(Array.from(item.groups, async ([id, joined]) => {
        const row = await env.DB.prepare(`
          SELECT g.*, n.note, (SELECT count(*) FROM seats WHERE group_id = g.id) AS occupied,
            (? AND EXISTS(SELECT 1 FROM seats owned LEFT JOIN student_profile_links owned_link ON owned_link.visitor = owned.visitor
              WHERE owned.group_id = g.id AND (owned.visitor = ? OR COALESCE(owned_link.profile_visitor,owned.visitor) = ?))) AS joined
          FROM groups g LEFT JOIN group_notes n ON n.group_id = g.id WHERE g.id = ?
        `).bind(Number(joined), ownerVisitor, profileOwner, id).first();
        return activeGroup(row) ? describeGroup(env.DB, row, names) : null;
      }))).filter(Boolean) })));
    return reply({ matches: output }, 200, headers);
  }

  if (url.pathname === '/api/create') {
    const note = data.note === undefined ? '' : typeof data.note === 'string' ? data.note.trim() : null;
    if (note === null || note.length > 300) return problem('备注最多 300 字。');
    const capacity = data.capacity === undefined ? 10 : data.capacity;
    if (!Number.isInteger(capacity) || capacity < 5 || capacity > 10) return problem('请选择 5 至 10 人的班级人数。');
    if (!validNickname(data.nickname)) return problem('请填写 1 至 20 个字的微信昵称。');
    const wechat = typeof data.wechat === 'string' ? data.wechat.trim() : '';
    const englishName = typeof data.englishName === 'string' ? data.englishName.trim() : '';
    if (!/^[A-Za-z0-9_-]{2,32}$/.test(wechat)) return problem('请填写有效的微信号（2–32 个字符）。');
    if (!englishName || englishName.length>60 || !/\p{Script=Latin}/u.test(englishName) || /[\x00-\x1f\x7f]/.test(englishName)) return problem('请填写有效英文名，最多60个字符。');
    if (!Object.hasOwn(courseLevels,data.language) || !courseLevels[data.language].includes(data.level)) return problem('请选择对应科目的有效等级。');
    const schedule=canonicalSlots(data.schedule);
    if (schedule?.some(slot => slot.day === 5)) return problem('新班级不能选择周五上课。', 400);
    if(!schedule) return problem('请选择每周1至5个时段，开始时间限北京时间15:00–22:00的整点或半点，每次2小时；时段不能重叠。');
    const id=crypto.randomUUID(), now=Date.now(), slots=JSON.stringify(schedule), active=JSON.stringify([...officialMetadata.keys()]);
    const [created] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO groups (id,creator,kind,language,level,schedule,capacity,created_at)
        SELECT ?,?,'student',?,?,?,?,?
        WHERE NOT EXISTS (SELECT 1 FROM groups g WHERE g.cancelled_at IS NULL AND (g.kind='student' OR g.id IN (SELECT value FROM json_each(?))) AND g.language=?
          AND (CASE WHEN g.language='英语口语' AND instr(g.level,'/')>0 THEN substr(g.level,instr(g.level,'/')+1) ELSE g.level END)=? AND g.schedule=? AND g.capacity=?
          AND (g.filled_at IS NULL OR g.filled_at > ?) AND g.id <> ?
          AND (SELECT count(*) FROM seats WHERE group_id=g.id) < g.capacity)
        AND NOT EXISTS (SELECT 1 FROM seats s JOIN groups g ON g.id=s.group_id, json_each(g.schedule) a, json_each(?) b
          WHERE (s.visitor=? OR s.wechat_id=? COLLATE NOCASE) AND (g.kind='student' OR g.id IN (SELECT value FROM json_each(?)))
          AND json_extract(a.value,'$.day')=json_extract(b.value,'$.day') AND json_extract(a.value,'$.start')<json_extract(b.value,'$.end') AND json_extract(b.value,'$.start')<json_extract(a.value,'$.end'))
        AND EXISTS (SELECT 1 FROM enrollment_consents WHERE token = ? AND visitor = ? AND used_at IS NULL AND confirmed_at IS NOT NULL)
      `).bind(id,visitor,data.language,data.level,slots,capacity,now,active,data.language,data.level,slots,capacity,now-classLockDelay,speakingFiveId,slots,visitor,wechat,active,data.rulesToken,visitor),
      env.DB.prepare(`INSERT INTO seats (group_id,visitor,nickname,wechat_id,english_name,joined_at) SELECT id,?,?,?,?,? FROM groups WHERE id=?`).bind(visitor,data.nickname.trim(),wechat,englishName,now,id),
      ...(note ? [env.DB.prepare('INSERT INTO group_notes (group_id, note) SELECT id, ? FROM groups WHERE id = ?').bind(note, id)] : []),
      env.DB.prepare('UPDATE enrollment_consents SET used_at = ? WHERE token = ? AND EXISTS (SELECT 1 FROM groups WHERE id = ? AND creator = ?)')
        .bind(now,data.rulesToken,id,visitor),
    ]);
    if(!created.meta.changes){
      const duplicate=await env.DB.prepare(`SELECT * FROM groups g WHERE g.cancelled_at IS NULL AND (g.kind='student' OR g.id IN (SELECT value FROM json_each(?))) AND language=? AND (CASE WHEN language='英语口语' AND instr(level,'/')>0 THEN substr(level,instr(level,'/')+1) ELSE level END)=? AND schedule=? AND capacity=?
        AND (g.filled_at IS NULL OR g.filled_at > ?) AND g.id <> ?
          AND (SELECT count(*) FROM seats WHERE group_id=g.id) < g.capacity
        ORDER BY g.rowid LIMIT 1`).bind(active,data.language,data.level,slots,capacity,now-classLockDelay,speakingFiveId).first();
      if(duplicate) return reply({message:'相同科目、等级、人数和时间的「'+groupName(duplicate, await getClassLabels())+'」还有名额，请先加入；满员后可再发起相同班级。',groupId:duplicate.id},409,headers);
      return problem(await conflictMessage(env.DB,visitor,wechat,schedule,getClassLabels) || '未能发起班级，请刷新后重试。',409);
    }
    const name = (await readClassLabels(env.DB)).get(id).name;
    return reply({ok:true,id,name,capacity},201,headers);
  }

  if (typeof data.id !== 'string' || !idPattern.test(data.id)) return problem('班级不存在。', 404);
  if (url.pathname === '/api/join') {
    if (!validNickname(data.nickname)) return problem('请填写 1 至 20 个字的微信昵称。');
    const wechat = typeof data.wechat === 'string' ? data.wechat.trim() : '';
    if (!/^[A-Za-z0-9_-]{2,32}$/.test(wechat)) return problem('请填写可添加好友的微信号，使用 2–32 个英文字母、数字、下划线或短横线。');
    const englishName = typeof data.englishName === 'string' ? data.englishName.trim() : '';
    if (!englishName || englishName.length > 60 || !/\p{Script=Latin}/u.test(englishName) ||
        /[\x00-\x1f\x7f]/.test(englishName)) return problem('请填写英文名，最多 60 个字符。');
    const selected = await env.DB.prepare('SELECT * FROM groups WHERE id=?').bind(data.id).first();
    if (!activeGroup(selected)) return problem('这个班已停止报名，请选择当前班级。', 404);
    const acceptsReplacements = lockedClassesAcceptingReplacements.has(selected.id);
    if (classLocked(selected) && !acceptsReplacements) return problem('这个班已锁班，无法加入。', 409);
    const now = Date.now();
    const [result] = await env.DB.batch([
      env.DB.prepare(`
        INSERT INTO seats (group_id, visitor, nickname, wechat_id, english_name, joined_at)
        SELECT g.id, ?, ?, ?, ?, ? FROM groups g WHERE g.id = ? AND g.cancelled_at IS NULL AND g.kind IN ('official','student')
          AND (g.filled_at IS NULL OR g.filled_at > ? OR ?)
          AND (SELECT count(*) FROM seats WHERE group_id = g.id) < g.capacity
          AND EXISTS (SELECT 1 FROM enrollment_consents WHERE token = ? AND visitor = ? AND used_at IS NULL AND confirmed_at IS NOT NULL)
          AND NOT EXISTS (
            SELECT 1 FROM seats s JOIN groups other ON other.id = s.group_id,
              json_each(other.schedule) previous_slot, json_each(g.schedule) next_slot
            WHERE (s.visitor = ? OR s.wechat_id = ? COLLATE NOCASE)
              AND (other.kind='student' OR s.group_id IN (SELECT value FROM json_each(?)))
              AND json_extract(previous_slot.value, '$.day') = json_extract(next_slot.value, '$.day')
              AND json_extract(previous_slot.value, '$.start') < json_extract(next_slot.value, '$.end')
              AND json_extract(next_slot.value, '$.start') < json_extract(previous_slot.value, '$.end')
          )
        ON CONFLICT DO NOTHING
      `).bind(visitor, data.nickname.trim(), wechat, englishName, now, data.id, now - classLockDelay, Number(acceptsReplacements), data.rulesToken,visitor,visitor, wechat, JSON.stringify([...officialMetadata.keys()])),
      env.DB.prepare(`
        UPDATE groups SET filled_at = ? WHERE id = ? AND kind IN ('official','student') AND filled_at IS NULL
          AND (SELECT count(*) FROM seats WHERE group_id = groups.id) >= capacity
      `).bind(now, data.id),
      env.DB.prepare(`UPDATE enrollment_consents SET used_at = ? WHERE token = ?
        AND EXISTS (SELECT 1 FROM seats WHERE group_id = ? AND visitor = ? AND joined_at = ?)`)
        .bind(now,data.rulesToken,data.id,visitor,now),
    ]);
    if (!result.meta.changes) {
      const current = await env.DB.prepare(`
        SELECT g.id, g.filled_at, EXISTS(SELECT 1 FROM seats WHERE group_id = g.id AND visitor = ?) AS joined,
          EXISTS(SELECT 1 FROM seats WHERE group_id = g.id AND wechat_id = ?) AS duplicate
        FROM groups g WHERE g.id = ? AND g.cancelled_at IS NULL AND g.kind IN ('official','student')
      `).bind(visitor, wechat, data.id).first();
      if (!current) return problem('这个班已经关闭。', 404);
      if (classLocked(current) && !acceptsReplacements) return problem('这个班已锁班，无法加入。', 409);
      if (current.joined || current.duplicate) return problem('你已加入这个班，不会重复占位。', 409);
      const conflict=await conflictMessage(env.DB,visitor,wechat,JSON.parse(selected.schedule),getClassLabels);
      if(conflict) return problem(conflict,409);
      return problem('这个班已拼满，请选择其他班次。', 409);
    }
    return reply({ ok: true }, 200, headers);
  }
  if (url.pathname === '/api/leave') {
    if (data.id === speakingFiveId && classLocked({ id: data.id })) {
      return problem('这个班已锁班，无法退出。', 409);
    }
    const code=typeof data.managementCode === 'string' ? data.managementCode.trim().toLowerCase() : '';
    if(code && !idPattern.test(code)) return problem('报名管理码格式不正确。');
    let ownerVisitor = code || visitor;
    if (!idPattern.test(data.id ?? '')) return problem('班级不存在。', 404);
    if (data.registration) {
      const fields = ['nickname', 'wechat_id', 'english_name'];
      if (fields.some(key => typeof data.registration[key] !== 'string' ||
          !data.registration[key].trim() || data.registration[key].length > 80)) {
        return problem('请完整填写报名时的微信昵称、微信号和英文名。');
      }
      const { results } = await env.DB.prepare(`SELECT s.visitor,s.nickname,s.wechat_id,s.english_name,
        p.nickname AS profile_nickname,p.wechat_id AS profile_wechat_id,p.english_name AS profile_english_name
        FROM seats s LEFT JOIN student_profile_links link ON link.visitor = s.visitor
        LEFT JOIN student_profiles p ON p.visitor = COALESCE(link.profile_visitor,s.visitor) WHERE s.group_id = ?`
      ).bind(data.id).all();
      const matches = results.filter(seat => ['', 'profile_'].some(prefix => fields.every(key =>
        seat[prefix + key] && normalizeLookup(seat[prefix + key]) === normalizeLookup(data.registration[key]))));
      if (matches.length !== 1) return problem('报名信息未完全匹配，请核对当时填写的微信昵称、微信号和英文名。仍有问题请联系组织者。', 403);
      ownerVisitor = matches[0].visitor;
    } else {
      const profileOwner = (await readStudentProfile(env.DB, ownerVisitor))?.visitor ?? ownerVisitor;
      const linkedSeat = await env.DB.prepare(`SELECT s.visitor FROM seats s
        LEFT JOIN student_profile_links link ON link.visitor = s.visitor
        WHERE s.group_id = ? AND COALESCE(link.profile_visitor,s.visitor) = ? LIMIT 1`)
        .bind(data.id,profileOwner).first();
      if (linkedSeat) ownerVisitor = linkedSeat.visitor;
    }
    const now = Date.now();
    const [removed] = await env.DB.batch(leaveStatements(env.DB, data.id, ownerVisitor, now));
    if (!removed.meta.changes) {
      const selected = await env.DB.prepare('SELECT id, filled_at, cancelled_at FROM groups WHERE id=?').bind(data.id).first();
      if (!selected || selected.cancelled_at != null) return reply({ ok: true }, 200, headers);
      if (classLocked(selected)) return problem('这个班已满员超过 24 小时，已锁班，无法退出。', 409);
      return problem('没有找到可取消的报名。请使用报名时的浏览器，或在查班页填写正确的报名管理码；也可能已取消。',403);
    }
    return reply({ ok:true },200,headers);
  }
  return problem('找不到这个页面。', 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/everglow' || url.pathname.startsWith('/everglow/'))) {
      const name = url.pathname === '/everglow' || url.pathname === '/everglow/' ? 'index.html' : url.pathname.slice('/everglow/'.length);
      if (!Object.hasOwn(everglowFiles,name)) return new Response('Not found',{status:404});
      const type = name.endsWith('.html') ? 'text/html' : name.endsWith('.css') ? 'text/css' : name.endsWith('.json') ? 'application/json' : 'text/javascript';
      return new Response(everglowFiles[name],{headers:{
        'Content-Type': type + '; charset=utf-8',
        'Cache-Control':'no-cache',
        'X-Content-Type-Options':'nosniff',
        'Permissions-Policy':'camera=(self), microphone=()',
        'Content-Security-Policy':"default-src 'none'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self'; connect-src 'self' https://cdn.jsdelivr.net https://storage.googleapis.com; base-uri 'none'; frame-ancestors 'none'",
      }});
    }
    if (request.method === 'GET' && Object.hasOwn(siteAssets, url.pathname)) {
      return new Response(Uint8Array.from(atob(siteAssets[url.pathname]), byte => byte.charCodeAt(0)), {
        headers: { 'Content-Type': url.pathname.endsWith('.ttf') ? 'font/ttf' : 'image/webp', 'Cache-Control': 'public, max-age=86400' },
      });
    }
    if (url.pathname.startsWith('/api/')) {
      try { return await api(request, env, url); }
      catch (error) {
        console.error('拼班请求失败', error.message);
        return problem('服务暂时不可用，请稍后重试。', 500);
      }
    }
    if (request.method === 'GET' && url.pathname === '/christmas-tree') {
      return new Response(christmasTree, { headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
        'Permissions-Policy': 'camera=(self), microphone=(self)',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src 'self'; connect-src https://cdn.jsdelivr.net https://storage.googleapis.com; base-uri 'none'; frame-ancestors 'none'",
      } });
    }
    if (request.method === 'GET' && ['/', '/admin', '/my-class', '/school'].includes(url.pathname)) {
      const schoolView = url.pathname === '/school' || (url.pathname === '/' && url.searchParams.get('lang') === 'ar');
      return new Response(schoolView ? schoolPage : page, { headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      } });
    }
    return new Response('页面不存在', { status: 404 });
  },
};
