const enrollmentRulesVersion = '2026-11-21-v7';
const enrollmentReadDelay = 3000;
const enrollmentConsentLifetime = 30 * 60 * 1000;
const enrollmentRequiredAnswers = 3;
const enrollmentRequiredReviews = 3;
const enrollmentDraftPrefix = enrollmentRulesVersion + ':';
const enrollmentWaiverVersion = enrollmentRulesVersion + '-waived';

function randomEnrollmentItem(items) {
  return items[crypto.getRandomValues(new Uint32Array(1))[0] % items.length];
}

function sampleEnrollmentQuestion(excludedTopics) {
  const topics = enrollmentQuestionBank.map((_, index) => index)
    .filter(index => !excludedTopics.includes(index));
  const topic = randomEnrollmentItem(topics);
  const variants = enrollmentQuestionBank[topic];
  return [topic, randomEnrollmentItem(variants.map((_, index) => index))];
}

function enrollmentQuestionText([topic, variant]) {
  const [[question], ...answers] = enrollmentQuestionBank[topic][variant];
  const available = answers.map(([answer]) => answer);
  const options = [];
  while (available.length) {
    const next = randomEnrollmentItem(available);
    options.push(next);
    available.splice(available.indexOf(next), 1);
  }
  return { question, options };
}

async function hasCompletedEnrollmentReviews(db, visitor) {
  const result = await db.prepare(`
    WITH owner AS (
      SELECT COALESCE((SELECT profile_visitor FROM student_profile_links WHERE visitor = ?1), ?1) AS id
    )
    SELECT COUNT(*) AS completed FROM (
      SELECT 1 FROM enrollment_consents AS consent
      WHERE consent.visitor IN (
        SELECT id FROM owner
        UNION ALL
        SELECT link.visitor FROM student_profile_links AS link JOIN owner ON link.profile_visitor = owner.id
      )
      AND consent.version = ?2 AND consent.confirmed_at IS NOT NULL AND consent.used_at IS NOT NULL
      LIMIT ?3
    )
  `).bind(visitor, enrollmentRulesVersion, enrollmentRequiredReviews).first();
  return result.completed >= enrollmentRequiredReviews;
}

async function handleEnrollmentConsent(db, path, data, visitor, headers) {
  const now = Date.now();
  if (path === '/api/rules-start') {
    if (!['join','create'].includes(data.purpose)) return problem('请重新选择要报名的班级。');
    const groupId = data.purpose === 'join' ? data.id : null;
    if (data.purpose === 'join' && !idPattern.test(groupId ?? '')) return problem('班级不存在。', 404);
    const token = crypto.randomUUID();
    const cleanup = db.prepare('DELETE FROM enrollment_consents WHERE visitor = ? AND used_at IS NULL AND issued_at < ?')
      .bind(visitor,now-enrollmentConsentLifetime);
    if (await hasCompletedEnrollmentReviews(db, visitor)) {
      await db.batch([
        cleanup,
        db.prepare(`INSERT INTO enrollment_consents
          (token,visitor,purpose,group_id,version,issued_at,confirmed_at) VALUES (?,?,?,?,?,?,?)`)
          .bind(token,visitor,data.purpose,groupId,enrollmentWaiverVersion,now,now),
      ]);
      return reply({ token, reviewRequired:false },200,headers);
    }
    const questions = [];
    while (questions.length < enrollmentRequiredAnswers) {
      questions.push(sampleEnrollmentQuestion(questions.map(([topic]) => topic)));
    }
    const draft = enrollmentDraftPrefix + JSON.stringify({ correctCount:0, questions });
    await db.batch([
      cleanup,
      db.prepare('INSERT INTO enrollment_consents (token,visitor,purpose,group_id,version,issued_at) VALUES (?,?,?,?,?,?)')
        .bind(token,visitor,data.purpose,groupId,draft,now),
    ]);
    return reply({ token,readDelay:enrollmentReadDelay,...enrollmentQuestionText(questions[0]) },200,headers);
  }

  const expired = '须知确认已过期，请关闭后重新打开。';
  const incomplete = '请确认答案后继续。';
  if (!idPattern.test(data.token ?? '')) return problem(expired,409);
  const entry = await db.prepare(`SELECT version, issued_at FROM enrollment_consents
    WHERE token = ? AND visitor = ? AND used_at IS NULL AND issued_at > ?`)
    .bind(data.token,visitor,now-enrollmentConsentLifetime).first();
  if (!entry) return problem(expired,409);
  if (entry.issued_at > now-enrollmentReadDelay) return problem('请完整阅读报名须知至少 ' + enrollmentReadDelay / 1000 + ' 秒。',409);

  const draft = entry.version.startsWith(enrollmentDraftPrefix)
    ? JSON.parse(entry.version.slice(enrollmentDraftPrefix.length))
    : null;
  if (path === '/api/rules-answer') {
    if (!draft) return problem(expired,409);
    const { questions } = draft;
    const index = draft.correctCount;
    if (index === enrollmentRequiredAnswers) return reply({ correct:true,correctCount:index },200,headers);
    const [topic, variant] = questions[index];
    const [[question], [answer], ...alternatives] = enrollmentQuestionBank[topic][variant];
    const validOption = data.answer === answer || alternatives.some(([option]) => option === data.answer);
    if (data.question !== question || !validOption) {
      return reply({ correctCount:index,...enrollmentQuestionText(questions[index]) },200,headers);
    }
    const correct = data.answer === answer;
    if (correct) draft.correctCount++;
    else questions[index] = sampleEnrollmentQuestion(questions.map(([questionTopic]) => questionTopic));
    const update = await db.prepare(`UPDATE enrollment_consents SET version = ?
      WHERE token = ? AND visitor = ? AND version = ? AND used_at IS NULL`)
      .bind(enrollmentDraftPrefix + JSON.stringify(draft),data.token,visitor,entry.version).run();
    if (!update.meta.changes) return problem(incomplete,409);
    const next = questions[draft.correctCount];
    return reply({ correct,correctCount:draft.correctCount,...(next ? enrollmentQuestionText(next) : {}) },200,headers);
  }

  if (data.accepted !== true || data.adultConfirmed !== true) {
    return problem('请确认已阅读须知，且实际上课学员已满 18 周岁。');
  }
  if (entry.version !== enrollmentRulesVersion && draft?.correctCount !== enrollmentRequiredAnswers) {
    return problem(incomplete,409);
  }
  const result = await db.prepare(`UPDATE enrollment_consents SET version = ?, confirmed_at = COALESCE(confirmed_at,?)
    WHERE token = ? AND visitor = ? AND version = ? AND used_at IS NULL`)
    .bind(enrollmentRulesVersion,now,data.token,visitor,entry.version).run();
  if (!result.meta.changes) return problem(expired,409);
  return reply({ token:data.token },200,headers);
}

async function validEnrollmentConsent(db, data, visitor, purpose) {
  if (!idPattern.test(data.rulesToken ?? '')) return false;
  return Boolean(await db.prepare(`SELECT 1 FROM enrollment_consents
    WHERE token = ? AND visitor = ? AND purpose = ? AND group_id IS ?
      AND version IN (?,?) AND confirmed_at IS NOT NULL AND used_at IS NULL AND issued_at > ?`)
    .bind(data.rulesToken,visitor,purpose,purpose==='join' ? data.id : null,
      enrollmentRulesVersion,enrollmentWaiverVersion,Date.now()-enrollmentConsentLifetime).first());
}
