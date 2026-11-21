async function importMasterInformation(request, env, url) {
  const key = env.MASTER_INFORMATION_IMPORT_KEY;
  if (!key || request.headers.get('Authorization') !== 'Bearer ' + key) return problem('没有导入权限。', 403);
  if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json')) return problem('导入请求无效。', 403);
  const raw = await request.text();
  if (raw.length > 120000) return problem('请分批导入。', 413);
  let data;
  try { data = JSON.parse(raw); } catch { return problem('导入内容无效。'); }
  if (!/^[a-f0-9]{64}$/.test(data?.importId ?? '')) return problem('导入文件编号无效。');
  const rows = data.rows ?? [], matches = data.matches ?? [];
  if (!Array.isArray(rows) || !Array.isArray(matches) || rows.length > 25 || matches.length > 25) return problem('每次最多导入 25 条。');
  const now = Date.now();
  for (const row of rows) {
    if (!Number.isInteger(row.row) || row.row < 2 || typeof row.nickname !== 'string' ||
        typeof row.english_name !== 'string' || JSON.stringify(row).length > 16000) return problem('表格记录无效。');
  }
  if (rows.length) {
    await env.DB.batch(rows.map(row => env.DB.prepare(`INSERT INTO master_information_import_rows
      (import_id,source_row,payload,imported_at) VALUES (?,?,?,?)
      ON CONFLICT(import_id,source_row) DO NOTHING`).bind(data.importId,row.row,JSON.stringify(row),now)));
  }
  await backupBeforeProfiles(env.DB);
  const results = [];
  for (const match of matches) {
    if (!idPattern.test(match.visitor ?? '') || !Number.isInteger(match.row)) return problem('匹配记录无效。');
    const already = await env.DB.prepare('SELECT 1 FROM master_information_import_audit WHERE import_id = ? AND visitor = ?')
      .bind(data.importId,match.visitor).first();
    if (already) { results.push({ visitor:match.visitor,status:'already_imported' }); continue; }
    const stored = await env.DB.prepare('SELECT payload FROM master_information_import_rows WHERE import_id = ? AND source_row = ?')
      .bind(data.importId,match.row).first();
    if (!stored) { results.push({ visitor:match.visitor,status:'source_missing' }); continue; }
    const source = JSON.parse(stored.payload);
    const { results: seats } = await env.DB.prepare('SELECT nickname,wechat_id,english_name FROM seats WHERE visitor = ? ORDER BY joined_at,rowid')
      .bind(match.visitor).all();
    const seat = seats.find(seat => normalizeLookup(seat.nickname) === normalizeLookup(source.nickname) &&
      normalizeLookup(seat.english_name ?? '') === normalizeLookup(source.english_name));
    if (!seat || !seat.wechat_id || !source.email) {
      results.push({ visitor:match.visitor,status:'identity_mismatch' }); continue;
    }
    const existing = await readStudentProfile(env.DB,match.visitor);
    if (existing) { results.push({ visitor:match.visitor,status:'existing_profile_preserved' }); continue; }
    const sameWechat = await env.DB.prepare('SELECT * FROM student_profiles WHERE wechat_id = ? COLLATE NOCASE').bind(seat.wechat_id).first();
    if (sameWechat) {
      if (normalizeLookup(sameWechat.email) !== normalizeLookup(source.email) ||
          normalizeLookup(sameWechat.english_name) !== normalizeLookup(source.english_name)) {
        results.push({ visitor:match.visitor,status:'profile_conflict' }); continue;
      }
      await env.DB.batch([
        env.DB.prepare('INSERT INTO student_profile_links (visitor,profile_visitor) VALUES (?,?) ON CONFLICT(visitor) DO NOTHING')
          .bind(match.visitor,sameWechat.visitor),
        env.DB.prepare(`INSERT INTO master_information_import_audit (import_id,visitor,source_row,profile_visitor,applied_at)
          SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM student_profile_links WHERE visitor = ? AND profile_visitor = ?)
          ON CONFLICT(import_id,visitor) DO NOTHING`)
          .bind(data.importId,match.visitor,match.row,sameWechat.visitor,now,match.visitor,sameWechat.visitor),
      ]);
      results.push({ visitor:match.visitor,status:'linked_existing_identity' });
      continue;
    }
    const whatsapp = String(source.whatsapp ?? '').trim();
    const normalizedWhatsapp = whatsapp.replace(/[\s()-]/g,'');
    const profile = {
      student_id:'LC-' + crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),
      nickname:seat.nickname,wechat_id:seat.wechat_id,english_name:source.english_name,
      pinyin_name:source.pinyin ?? '',email:source.email,
      whatsapp:/^\+[1-9]\d{6,14}$/.test(normalizedWhatsapp) ? normalizedWhatsapp : whatsapp,
      whatsapp_pending:0,returning_student:0,previous_course:source.previous_course ?? '',school_student_id:'',
      consented_at:0,created_at:now,updated_at:now,revision:1,needs_review:1,
      import_source:data.importId,import_row:match.row,target_languages:source.target_languages ?? '',remarks:source.remarks ?? '',
      family_name:null,given_name:null,whatsapp_country_code:null,whatsapp_national_number:null,
    };
    const [inserted] = await env.DB.batch([
      env.DB.prepare(`INSERT INTO student_profiles (visitor,${profileFields.join(',')})
        VALUES (${Array(profileFields.length+1).fill('?').join(',')}) ON CONFLICT DO NOTHING`)
        .bind(match.visitor,...profileFields.map(field=>profile[field])),
      env.DB.prepare(`INSERT INTO student_profile_versions (visitor,revision,payload,saved_at)
        SELECT ?,1,?,? WHERE changes() = 1`).bind(match.visitor,JSON.stringify(profile),now),
      env.DB.prepare(`INSERT INTO master_information_import_audit (import_id,visitor,source_row,profile_visitor,applied_at)
        SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM student_profiles WHERE visitor = ? AND import_source = ? AND import_row = ?)
        ON CONFLICT(import_id,visitor) DO NOTHING`)
        .bind(data.importId,match.visitor,match.row,match.visitor,now,match.visitor,data.importId,match.row),
    ]);
    results.push({ visitor:match.visitor,status:inserted.meta.changes ? 'imported' : 'concurrent_change_preserved' });
  }
  return reply({ staged:rows.length,results });
}
