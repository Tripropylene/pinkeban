let activeRulesReview = null;
const enrollmentCheers = [
  ['Oh yeah!','🎉'],
  ['答对啦！','✨'],
  ['漂亮！','🌟'],
  ['好样的！','🙌'],
  ['太稳了！','💫'],
];

function celebrateEnrollmentAnswer(state) {
  const choices = enrollmentCheers.filter(cheer => cheer !== state.lastCheer);
  const cheer = choices[Math.floor(Math.random() * choices.length)];
  state.lastCheer = cheer;
  const [message, glyph] = cheer;
  const decoration = el('span', glyph, 'rules-cheer-icon');
  const feedback = el('span', undefined, 'rules-cheer');
  feedback.append(decoration, document.createTextNode(message));
  byId('rules-celebration').replaceChildren(feedback);
}

function renderEnrollmentQuestion(state, focus = false) {
  const quiz = byId('rules-quiz');
  quiz.hidden = !state.question;
  if (!state.question) return;
  const heading = byId('rules-question');
  heading.textContent = state.question;
  const options = byId('rules-options');
  options.replaceChildren();
  for (const option of state.options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.addEventListener('click', () => answerEnrollmentQuestion(state,option));
    options.append(button);
  }
  if (focus) heading.focus();
}

async function answerEnrollmentQuestion(state, answer) {
  if (activeRulesReview !== state || state.answering) return;
  state.answering = true;
  const buttons = [...byId('rules-options').querySelectorAll('button')];
  for (const button of buttons) button.disabled = true;
  try {
    const response = await api('rules-answer',{ token:state.token,question:state.question,answer });
    if (activeRulesReview !== state) return;
    state.question = response.question;
    state.options = response.options;
    byId('rules-status').textContent = response.correct === false ? '这题答错了，已换题。' : '';
    byId('rules-timer').textContent = '已答对 ' + response.correctCount + '/3 题';
    if (response.correct === true && response.correctCount > state.correctCount) {
      celebrateEnrollmentAnswer(state);
    } else {
      byId('rules-celebration').replaceChildren();
    }
    state.correctCount = response.correctCount;
    renderEnrollmentQuestion(state,true);
    if (!state.question) {
      byId('rules-agree').disabled = false;
      byId('rules-agree').focus();
    }
  } catch (error) {
    if (activeRulesReview === state) {
      byId('rules-status').textContent = error.message;
      for (const button of buttons) button.disabled = false;
    }
  } finally {
    state.answering = false;
  }
}

async function showEnrollmentRules(purpose, id = null) {
  const modal = byId('rules-modal');
  if (activeRulesReview) return null;
  const state = { token:null,elapsed:0,last:0,timer:0,correctCount:0,reachedEnd:false,observer:null,resolve:null };
  activeRulesReview = state;
  let response;
  try {
    response = await api('rules-start',{ purpose,id });
  } catch (error) {
    activeRulesReview = null;
    notice(error.message);
    return null;
  }
  if (response.reviewRequired === false) {
    activeRulesReview = null;
    return response.token;
  }
  byId('rules-agree').checked = false;
  byId('rules-agree').disabled = true;
  byId('rules-confirm').disabled = true;
  byId('rules-quiz').hidden = true;
  byId('rules-status').textContent = '';
  byId('rules-celebration').replaceChildren();
  byId('rules-timer').textContent = '正在加载…';
  modal.showModal();
  modal.scrollTop = 0;
  const answer = new Promise(resolve => { state.resolve = resolve; });
  state.observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      state.reachedEnd = true;
      state.observer.disconnect();
    }
  },{ root:modal });
  state.observer.observe(byId('rules-end'));
  state.token = response.token;
  state.question = response.question;
  state.options = response.options;
  state.last = performance.now();
  const tick = () => {
    if (activeRulesReview !== state || !modal.open) return;
    const now = performance.now();
    if (!document.hidden) state.elapsed += now - state.last;
    state.last = now;
    const remaining = Math.max(0,Math.ceil((response.readDelay-state.elapsed)/1000));
    const message = remaining ? '请阅读报名须知（' + remaining + ' 秒）'
      : state.reachedEnd ? '答对 3 道题后继续。' : '请读到须知末尾。';
    if (state.timerMessage !== message) {
      byId('rules-timer').textContent = message;
      state.timerMessage = message;
    }
    if (remaining === 0 && state.reachedEnd) {
      clearInterval(state.timer);
      renderEnrollmentQuestion(state);
    }
  };
  state.timer = setInterval(tick,100);
  tick();
  return answer;
}

function finishEnrollmentReview(state, token = null) {
  clearInterval(state.timer);
  state.observer.disconnect();
  activeRulesReview = null;
  state.resolve(token);
}

byId('rules-agree').addEventListener('change', () => {
  byId('rules-confirm').disabled = byId('rules-agree').disabled || !byId('rules-agree').checked;
});
document.addEventListener('visibilitychange', () => {
  if (activeRulesReview) activeRulesReview.last = performance.now();
});
byId('rules-modal').addEventListener('close', () => {
  if (activeRulesReview) finishEnrollmentReview(activeRulesReview);
});
byId('rules-confirm').addEventListener('click', async () => {
  const state = activeRulesReview;
  if (!state?.token || byId('rules-agree').disabled || !byId('rules-agree').checked) return;
  byId('rules-confirm').disabled = true;
  try {
    const response = await api('rules-confirm',{ token:state.token,accepted:true,adultConfirmed:true });
    if (activeRulesReview !== state) return;
    finishEnrollmentReview(state,response.token);
    byId('rules-modal').close();
  } catch (error) {
    if (activeRulesReview === state) {
      byId('rules-status').textContent = error.message;
      byId('rules-confirm').disabled = false;
    }
  }
});
