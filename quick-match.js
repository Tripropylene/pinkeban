function matchRecruiting(group, now = Date.now()) {
  return group.occupied < group.capacity && (group.lockAt == null || group.lockAt > now);
}

function compareRecruitingClasses(a, b) {
  const now = Date.now();
  const openA = matchRecruiting(a, now);
  const openB = matchRecruiting(b, now);
  return Number(openB) - Number(openA) ||
    (openA && openB ? (a.capacity - a.occupied) - (b.capacity - b.occupied) : 0) ||
    compareClasses(a, b);
}

function compareMatchSchedules(source, target) {
  const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const sourceDays = new Map(source.map(slot => [slot.day, slot]));
  const targetDays = new Map(target.map(slot => [slot.day, slot]));
  const common = [...sourceDays.keys()].filter(day => targetDays.has(day)).sort();
  const removed = [...sourceDays.keys()].filter(day => !targetDays.has(day)).sort();
  const added = [...targetDays.keys()].filter(day => !sourceDays.has(day)).sort();
  // Compare shared days directly, then compare remaining lessons in weekday order.
  const pairs = [...common.map(day => [sourceDays.get(day), targetDays.get(day)]),
    ...removed.slice(0, added.length).map((day, i) => [sourceDays.get(day), targetDays.get(added[i])])];
  const shifts = pairs.map(([a, b]) => [minutes(b.start) - minutes(a.start), minutes(b.end) - minutes(a.end)]);
  const sameDays = !removed.length && !added.length;
  return {
    common, removed, added, sameDays,
    identical: sameDays && shifts.every(([start, end]) => !start && !end),
    startShift: shifts.length && shifts.every(([start]) => start === shifts[0][0]) ? shifts[0][0] : null,
    endShift: shifts.length && shifts.every(([, end]) => end === shifts[0][1]) ? shifts[0][1] : null,
    timeDifference: shifts.reduce((sum, [start, end]) => sum + Math.abs(start) + Math.abs(end), 0),
  };
}

function buildMatchPlans(source, candidates, now = Date.now()) {
  if (source.lockAt != null && source.lockAt <= now) return [];
  return candidates.filter(target => target.id !== source.id &&
    target.language === source.language && target.level === source.level && matchRecruiting(target, now))
    .map(target => {
      const remaining = target.capacity - target.occupied;
      const personal = source.occupied > 0 ? target.occupied + 1 : null;
      const whole = source.occupied > 1 && source.occupied <= remaining
        ? target.occupied + source.occupied : null;
      return { target, remaining, personal, whole, schedule: compareMatchSchedules(source.schedule, target.schedule),
        priority: personal === target.capacity ? 0 : whole === target.capacity ? 1 : 2 };
    })
    .sort((a, b) => a.priority - b.priority || a.remaining - b.remaining ||
      a.schedule.removed.length + a.schedule.added.length - b.schedule.removed.length - b.schedule.added.length ||
      a.schedule.timeDifference - b.schedule.timeDifference || compareClasses(a.target, b.target));
}

const matchDialog = byId('quick-match-modal');
const matchForm = byId('quick-match-form');
const matchResults = byId('match-results');
const matchStatus = byId('match-status');
let matchRequest = 0;
let matchSourceId = null;
let matchSnapshotReady = false;

function matchScheduleText(schedule) {
  const slotsByTime = new Map();
  for (const slot of schedule) {
    const time = slot.start + '–' + slot.end;
    if (!slotsByTime.has(time)) slotsByTime.set(time, []);
    slotsByTime.get(time).push(days[slot.day - 1]);
  }
  return [...slotsByTime].map(([time, weekdays]) => weekdays.join('、') + ' ' + time).join('；');
}

function matchScheduleDifference(source, target, difference) {
  if (difference.identical) return '上课时间完全相同';
  const weekdayText = values => values.map(day => days[day - 1]).join('、');
  const parts = [];
  if (difference.sameDays) parts.push('上课日期相同');
  else {
    if (difference.common.length) parts.push(weekdayText(difference.common) + '相同');
    if (difference.removed.length && difference.removed.length === difference.added.length) {
      parts.push(weekdayText(difference.removed) + '调整为' + weekdayText(difference.added));
    } else {
      if (difference.removed.length) parts.push('去掉' + weekdayText(difference.removed));
      if (difference.added.length) parts.push('增加' + weekdayText(difference.added));
    }
  }
  if (source.schedule.length !== target.schedule.length) {
    parts.push('每周 ' + source.schedule.length + ' 次改为 ' + target.schedule.length + ' 次');
  }
  const shiftText = shift => {
    const duration = Math.abs(shift);
    const units = duration % 60 === 0 ? duration / 60 + ' 小时' : duration + ' 分钟';
    return (shift > 0 ? '晚 ' : '早 ') + units;
  };
  if (difference.startShift == null) parts.push('开始时间有变化');
  else if (difference.startShift) {
    parts.push('开始时间' + shiftText(difference.startShift));
  }
  if (difference.endShift == null) parts.push('结束时间有变化');
  else if (difference.endShift) {
    parts.push('结束时间' + shiftText(difference.endShift));
  }
  return parts.join('，');
}

function matchGroupTitle(group) {
  return [group.name, group.level].filter(Boolean).join(' · ');
}

function goToMatchGroup(id, discussion = false) {
  const group = groups.find(item => item.id === id);
  if (!group) {
    matchStatus.textContent = '班级已不可用，请刷新后重试。';
    return;
  }
  let node = byId('g-' + id);
  if (!node) {
    for (const filter of ['language', 'level', 'day', 'time', 'class-status', 'capacity', 'frequency']) {
      byId(filter + '-filter').value = '';
    }
    updateBrowseOptions();
    render();
    node = byId('g-' + id);
  }
  if (!node) {
    matchStatus.textContent = '班级已不可用，请刷新后重试。';
    return;
  }
  matchDialog.close();
  const anchor = discussion ? node.querySelector('.discussion-entry') : node;
  anchor.scrollIntoView({ block: 'center' });
  if (discussion) openDiscussion(group);
}

function showMatchPlans(source, limit = 3) {
  const plans = buildMatchPlans(source, groups);
  const title = el('h3', matchGroupTitle(source));
  const reference = classSchedule(source.schedule);
  matchResults.replaceChildren(title, reference);
  if (!plans.length) {
    const locked = source.lockAt != null && Date.now() >= source.lockAt;
    matchResults.append(el('p', locked ? '原班已锁班，无法自行转班。' :
      '暂时没有找到合适的协调方案，你可以继续留在原班等待其他学员加入。', 'subtle'));
    return;
  }
  for (const { target, personal, whole, schedule } of plans.slice(0, limit)) {
    const node = el('article', undefined, 'match-plan');
    const facts = el('ul');
    const occupancy = target.occupied + '/' + target.capacity;
    const classTimes = el('li');
    classTimes.append(classSchedule(target.schedule));
    facts.append(el('li', '当前人数：' + occupancy), classTimes,
      el('li', '与原班时间差异：' + matchScheduleDifference(source, target, schedule)));
    if (personal != null) {
      facts.append(el('li', '个人转入后：预计 ' + personal + '/' + target.capacity +
        (personal === target.capacity ? ' · 可能满员' : '')));
    }
    if (whole != null) {
      facts.append(el('li', '如果原班 ' + source.occupied + ' 位学员都转入：预计 ' + whole + '/' + target.capacity +
        (whole === target.capacity ? ' · 可能满员' : '')));
    }
    const actions = el('div', undefined, 'match-actions');
    actions.append(button('前往班级', () => goToMatchGroup(target.id), 'primary'),
      button('参与讨论', () => goToMatchGroup(target.id, true)));
    node.append(el('h4', matchGroupTitle(target)));
    if (schedule.identical) node.append(el('p', '相同课表 · 更易成班', 'subtle'));
    node.append(facts, actions);
    matchResults.append(node);
  }
  matchResults.append(el('p', '以上为理论协调方案，是否调整由学员自行决定。正式报名以班级最新状态为准。', 'subtle'));
  if (plans.length > limit) matchResults.append(button('查看更多', () => showMatchPlans(source, plans.length)));
}

function showMatchChoices(matches) {
  if (matches.length === 1) {
    showMatchPlans(matches[0]);
    return;
  }
  matchResults.replaceChildren(el('p', '找到多个班级，请选择自己报名的班级。', 'subtle'));
  const choices = el('div', undefined, 'match-choices');
  for (const group of matches) {
    const label = matchGroupTitle(group) + ' · ' + matchScheduleText(group.schedule);
    choices.append(button(label, () => showMatchPlans(group)));
  }
  matchResults.append(choices);
}

async function loadMatch(sourceId, query = '') {
  const request = ++matchRequest;
  const submit = byId('match-submit');
  const retry = byId('match-retry');
  const active = () => request === matchRequest && matchDialog.open;
  submit.disabled = true;
  retry.disabled = true;
  matchResults.replaceChildren();
  matchStatus.textContent = '正在查询…';
  try {
    if (!matchSnapshotReady) {
      const ok = await refresh({ quiet: true });
      if (!active()) return;
      if (!ok) throw new Error('班级列表读取失败');
      matchSnapshotReady = true;
    }
    const result = query ? await api('quick-match-lookup', { query }) : null;
    if (!active()) return;
    matchStatus.textContent = '';
    if (sourceId) {
      const source = groups.find(group => group.id === sourceId);
      if (source) showMatchPlans(source);
      else matchStatus.textContent = '班级已不可用，请刷新后重试。';
    } else if (result) {
      const matches = groups.filter(group => result.groupIds.includes(group.id));
      if (matches.length) showMatchChoices(matches);
      else if (result.groupIds.length) matchStatus.textContent = '班级列表已更新，请刷新后重试。';
      else matchStatus.textContent = '未找到报名班级，请核对报名时使用的信息。';
    }
  } catch {
    if (active()) matchStatus.textContent = '暂时无法查询，请点击刷新重试。';
  } finally {
    if (active()) {
      submit.disabled = false;
      retry.disabled = false;
    }
  }
}

function openQuickMatch(sourceId = null) {
  matchSourceId = sourceId;
  matchSnapshotReady = false;
  matchForm.reset();
  matchForm.hidden = Boolean(sourceId);
  matchDialog.showModal();
  loadMatch(sourceId);
}

byId('open-quick-match').addEventListener('click', () => openQuickMatch());
matchDialog.addEventListener('close', () => { matchRequest++; });
matchForm.addEventListener('submit', event => {
  event.preventDefault();
  const query = byId('match-query').value.trim();
  if (!query) {
    matchResults.replaceChildren();
    matchStatus.textContent = '请输入报名昵称、英文名或微信 ID。';
    return;
  }
  loadMatch(null, query);
});
byId('match-retry').addEventListener('click', () => {
  matchSnapshotReady = false;
  loadMatch(matchSourceId, matchSourceId ? '' : byId('match-query').value.trim());
});

const discussionSeen = new Map();
function discussionReadPosition(id) {
  if (discussionSeen.has(id)) return discussionSeen.get(id);
  try { return Number(localStorage.getItem('pinke:discussion:' + id)) || 0; }
  catch { return 0; }
}

function styleDiscussionEntry(entry, group) {
  const unread = Number(group.discussionCursor) > discussionReadPosition(group.id);
  entry.classList.toggle('discussion-unread', unread);
  entry.classList.toggle('discussion-read', Boolean(group.discussionHistory) && !unread);
  entry.setAttribute('aria-label', unread ? '班级讨论 · 有新消息' : '班级讨论 · 评论与回复');
}

function markDiscussionRead(group, result) {
  const position = Number(result.latestVisiblePosition) || 0;
  const seen = Math.max(position, discussionReadPosition(group.id));
  if (seen) {
    discussionSeen.set(group.id, seen);
    try { localStorage.setItem('pinke:discussion:' + group.id, String(seen)); } catch {}
  }
  group.discussionHistory = result.hasDiscussionHistory;
  if (position || !result.hasDiscussionHistory) group.discussionCursor = position;
  const entry = byId('g-' + group.id)?.querySelector('.discussion-entry');
  if (entry) styleDiscussionEntry(entry, group);
}
