const gameCopy = {
  zh: {
    play:'开始玩',
    how:'轻捏、点按或喊「biu」', voiceUnavailable:'喊声不可用，可点按或轻捏。',
    calm:'冷静', score:'得分', combo:'连中'
  },
  en: {
    play:'Start playing',
    how:'Pinch, tap, or say “pew”', voiceUnavailable:'Voice unavailable. Tap or pinch.',
    calm:'Stay calm', score:'Score', combo:'Combo'
  },
  ar: {
    play:'ابدأ اللعب',
    how:'اضغط أو قرّب إصبعيك أو قل «بيو»', voiceUnavailable:'الصوت غير متاح. استخدم اللمس أو الإيماءة.',
    calm:'اهدأ', score:'النقاط', combo:'الإصابات المتتالية'
  }
}[locale];

const [invitationTitle, invitationLaterLabel] = {
  zh: ['要开始玩吗？','先看看'],
  en: ['Ready to play?','Maybe later'],
  ar: ['هل تريد اللعب؟','ربما لاحقًا']
}[locale];
const invitation = byId('play-invitation');
const invitationPlay = byId('invitation-play');
const invitationLater = byId('invitation-later');
byId('invitation-title').textContent = invitationTitle;
invitationPlay.textContent = gameCopy.play;
invitationLater.textContent = invitationLaterLabel;
invitationLater.onclick = () => invitation.close();
invitationPlay.onclick = () => {
  invitation.close();
  startPlaying();
};

let treeTransitions = 0;
function trackInvitation(expanded) {
  if (playing || treeTransitions >= 3) return;
  treeTransitions++;
  if (treeTransitions === 3 && expanded) invitation.showModal();
}

const playButton = byId('start-game');
const returnButton = byId('return-to-tree');
const starDialog = byId('star-message');
const starClose = byId('star-close');
const [returnLabel, starLabel, closeLabel] = {
  zh:['回到圣诞树','摘一颗星','继续看星星'],
  en:['Back to the tree','Pick a star','Back to the stars'],
  ar:['العودة إلى الشجرة','اقطف نجمة','العودة إلى النجوم']
}[locale];
returnButton.textContent = returnLabel;
byId('star-title').textContent = starLabel;
starClose.textContent = closeLabel;
const postcardArt = byId('postcard-art');
const starNote = byId('star-note');
const starTranslation = byId('star-translation');
const postcardScenes = [
  ...Array.from({length:30},(_,i)=>'winter-postcard-'+(i+1)),
  'winter-starlight-paris','winter-starlight-village','winter-starlight-coast'
];
const postcardTextDeck = makePostcardDeck(postcardNotes.map((text,index)=>({text,bilingual:index%3===1})),'pinke-postcard-notes-v2');
const postcardArtDeck = makePostcardDeck(postcardScenes,'pinke-postcard-art-v2');

function makePostcardDeck(items,key) {
  const ids = items.map((_,index)=>index);
  let remaining = [...ids];
  let previous;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.remaining)) {
      remaining = [...new Set(saved.remaining.filter(id=>Number.isInteger(id) && id>=0 && id<items.length))];
      previous = saved.previous;
    }
  } catch {}
  return () => {
    if (!remaining.length) remaining = [...ids];
    const eligible = remaining.length > 1 ? remaining.filter(id=>id!==previous) : remaining;
    const id = eligible[Math.floor(Math.random()*eligible.length)];
    remaining.splice(remaining.indexOf(id),1);
    previous = id;
    try { localStorage.setItem(key,JSON.stringify({remaining,previous})); } catch {}
    return items[id];
  };
}
const charmTray = byId('quiet-charms');
const charmPositions = [
  ['gift',-.11,-.48,.09],['bell',.12,-.43,-.07],
  ['gift',-.21,-.24,-.07],['star',.02,-.24,.24],['gift',.19,-.20,.14],
  ['bow',-.34,.05,-.08],['gift',-.14,.02,.33],['snow',.14,.07,.31],['bell',.32,.10,.03],
  ['gift',-.44,.31,-.08],['gift',-.06,.32,.45],['bell',.38,.40,.24]
];
const charmColors = ['#ad3e51','#dbac5c','#446d77','#ceae68','#8c4e6d','#ba7755'];
const charms = charmPositions.map(([kind,treeX,treeY,treeZ],index) => {
  const button = document.createElement('button');
  const ornament = document.createElement('span');
  button.type = 'button';
  button.className = 'quiet-star';
  ornament.className = 'charm-glyph charm-'+kind;
  ornament.textContent = {star:'✧',snow:'❄',bow:'♢'}[kind] ?? '';
  ornament.style.color = charmColors[index%charmColors.length];
  ornament.setAttribute('aria-hidden','true');
  button.append(ornament);
  button.setAttribute('aria-label',starLabel);
  button.onclick = () => revealPostcard(button);
  charmTray.append(button);
  return {button,phase:tau*index/charmPositions.length,treeX,treeY,treeZ,x:0,y:0};
});
let lastCharmButton;

function revealPostcard(button) {
  if (playing || starDialog.open) return;
  const note = postcardTextDeck();
  const scene = postcardArtDeck();
  lastCharmButton = button;
  postcardArt.src = '/assets/'+scene+'.webp';
  postcardArt.toggleAttribute('data-wide',true);
  starNote.textContent = note.text[1];
  const showTranslation = note.bilingual && locale !== 'en';
  starTranslation.hidden = !showTranslation;
  starTranslation.lang = locale === 'ar' ? 'ar' : 'zh-CN';
  starTranslation.dir = locale === 'ar' ? 'rtl' : 'ltr';
  starTranslation.textContent = showTranslation ? note.text[locale === 'ar' ? 2 : 0] : '';
  starDialog.showModal();
}
starClose.onclick = () => starDialog.close();
starDialog.addEventListener('close',() => {
  const destination = lastCharmButton?.hidden && winterScene ? constellationButtons[0] : lastCharmButton;
  destination?.focus({preventScroll:true});
});

function drawQuietStar(time) {
  if (playing || starDialog.open || !width || !height) return;
  const scale = regularTreeScale();
  const yawCos = Math.cos(angle), yawSin = Math.sin(angle);
  const tiltCos = Math.cos(tilt), tiltSin = Math.sin(tilt);
  for (const charm of charms) {
    const depth = charm.treeZ*yawCos-charm.treeX*yawSin;
    const tiltedDepth = charm.treeY*tiltSin+depth*tiltCos;
    const projectedY = charm.treeY*tiltCos-depth*tiltSin;
    const perspective = 3.8/(3.8-tiltedDepth);
    const drift = reduced.matches ? 0 : time*.00055;
    charm.x = width/2+(charm.treeX*yawCos+charm.treeZ*yawSin)*scale*perspective+Math.cos(charm.phase+drift)*width*.21*blend;
    charm.y = height*.47+(projectedY+tiltedDepth*.085)*scale*perspective+25+Math.sin(charm.phase+drift)*height*.16*blend;
    const shade = Math.round((.74+Math.min(.26,Math.max(0,tiltedDepth+.1)))*20)/20;
    const thread = Math.round((1-blend)*16)/16;
    const focused = Boolean(aim && Math.hypot(charm.x-aim.x,charm.y-aim.y)<34);
    if (thread !== charm.thread) charm.button.style.setProperty('--thread',charm.thread=thread);
    if (shade !== charm.shade) charm.button.style.opacity = charm.shade=shade;
    if (focused !== charm.focused) charm.button.toggleAttribute('data-aimed',charm.focused=focused);
    charm.button.style.transform = 'translate3d('+Math.round(charm.x-21)+'px,'+Math.round(charm.y-21)+'px,0)';
  }
}

function pinchPostcard() {
  const close = charms.map(charm => ({charm,distance:Math.hypot(charm.x-aim.x,charm.y-aim.y)}))
    .filter(entry => entry.distance <= 42).sort((a,b) => a.distance-b.distance)[0];
  if (close) revealPostcard(close.charm.button);
}

const gameStatus = byId('game-status');
const scoreDisplay = byId('battle-score');
const comboDisplay = byId('battle-combo');
byId('score-label').textContent = gameCopy.score;
byId('combo-label').textContent = gameCopy.combo;
playButton.textContent = gameCopy.play;
byId('game-hint').textContent = gameCopy.how;

const targetDesigns = [
  ['🎃','#ff9e58'], ['🔔','#ffcf72'], ['🦊','#ff9b76'], ['prince','#ffe0a0'],
  ['🎁','#ff7cac'], ['👻','#c5b5ff'], ['🍓','#ff6991'], ['🍊','#ffb45d'],
  ['🍬','#ff9acf'], ['🍪','#dda777'], ['🧁','#f1b6fd'], ['🎈','#ff878c'],
  ['❄️','#92e8ff'], ['⛄','#e5f5ff'], ['🌙','#d2b5ff'], ['🪐','#89baff'],
  ['💎','#73e2f8'], ['🦋','#9d9fff'], ['🫧','#81f3dd'], ['🌻','#ffda76'],
  ['🦉','#ddb99a'], ['🐧','#a6cfff'], ['🛷','#ed8d8d'], ['⭐','#ffe49e']
];
let nextTarget = 9;
const gifts = Array.from({length:9}, (_, index) => ({
  column: (index % 3) + .5, row: Math.floor(index/3),
  phase: random(0, tau), ready: 0, design:targetDesigns[index]
}));
const starShots = [];
const fireworks = [];
const fireworkColors = ['#ffc979','#ff95d5','#7ce1ff','#b3a7ff','#f8faff'];
let score = 0;
let combo = 0;
let totalHits = 0;
const celebrationDuration = 1700;
const starFlightDuration = 215;
const celebrationCanvas = byId('celebration-canvas');
const celebrationContext = celebrationCanvas.getContext('2d');
let celebrationUntil = 0;
let celebrationStart = 0;
let celebrationStars = [];
const splashes = [];

function fireworksPause(time) {
  return time < celebrationUntil;
}
const surpriseDeck = [
  ['calm','rays','#ffe096',12], ['👻','orbit','#b5b5ff',4], ['🦊','comet','#ffac78',5],
  ['🎃','spiral','#ff9d51',8], ['❄️','snow','#a1f0ff',6], ['⛄','rings','#e6f5ff',2],
  ['🦌','trail','#edbd98',9], ['🛷','comet','#a7e3ff',11], ['🔔','rings','#ffdb7a',3],
  ['🧦','ribbons','#f6a4b7',3], ['🕯️','rise','#ffd08d',5], ['🍪','crumbs','#dba96b',12],
  ['🍬','spiral','#ff97cd',10], ['🧁','crumbs','#e9a9ff',9], ['🍓','ribbons','#ff799e',4],
  ['☕','rise','#ffc8a1',8], ['🦉','orbit','#dab3f7',6], ['🐧','snow','#b2cffd',9],
  ['🐈','trail','#f4afa5',6], ['🐰','rings','#f4c7ff',4], ['🦋','ribbons','#81d6ff',5],
  ['🐳','comet','#71cfff',7], ['🌙','orbit','#d1b9ff',8], ['🪐','spiral','#7bc9ff',14],
  ['🌈','ribbons','#ffdc8b',7], ['🎈','rise','#ff8da5',10], ['🫧','rings','#87fae5',5],
  ['🌻','rays','#ffd057',15], ['💎','rays','#8bf0ff',8], ['🚀','comet','#ff6caa',13]
];
const seenKey = 'pinke-christmas-egg-collection-v1';
const seenSurprises = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(seenKey));
  if (Array.isArray(saved)) saved.forEach(icon => seenSurprises.add(icon));
} catch {}
const reveals = [];
const scorePops = [];
let openedGifts = 0;
let surprise;

function queueSurprise(shot) {
  if (seenSurprises.size + reveals.length < surpriseDeck.length) reveals.push(shot);
}

function nextSurprise(time) {
  const available = surpriseDeck.filter(([icon]) => !seenSurprises.has(icon));
  if (!available.length || !reveals.length) return;
  const [icon,effect,color,count] = available[Math.floor(Math.random()*available.length)];
  seenSurprises.add(icon);
  try { localStorage.setItem(seenKey,JSON.stringify([...seenSurprises])); } catch {}
  return {...reveals.shift(),icon,effect,color,count,start:time};
}
let aim;
let pinchOpenSince = null;
let pinchCloseSince = null;
let pinchArmed = false;
function resetPinch() {
  pinchOpenSince = pinchCloseSince = null;
  pinchArmed = false;
}
let playing = false;
let audio;
let lastShot = -Infinity;
let soundOutput;
let voiceCapture;
let voiceInput;
let voiceAnalyser;
let voiceSamples;
let voiceRun = 0;
let voiceHigh = false;
let voiceReady = false;
let voiceCandidate = null;
let voiceFloor = .007;
let voiceFeedbackUntil = 0;
let voiceUnavailable = false;
const voiceStatus = byId('voice-status');
let clapBuffer;
let celebrationPraise;
const compliments = [
  ['好厉害！','zh-CN'], ['太棒了！','zh-CN'], ['漂亮！','zh-CN'], ['神准！','zh-CN'],
  ['你也太会了吧！','zh-CN'], ['这一发绝了！','zh-CN'], ['打得真准！','zh-CN'],
  ['Nice shot!','en-US'], ['Amazing!','en-US'], ['Nailed it!','en-US'], ['Brilliant!','en-US'],
  ['You got it!','en-US'], ['So good!','en-US'], ['What a shot!','en-US']
];
const praiseSounds = ['clap','voice','cheer'];
let lastCompliment;
let lastPraiseSound;

function chooseDifferent(items, previous) {
  const options = items.filter(item => item !== previous);
  return options[Math.floor(Math.random()*options.length)];
}

function wakeAudio() {
  try {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    if (!audio) {
      audio = new AudioEngine();
      soundOutput = audio.createGain();
      soundOutput.connect(audio.destination);
    }
    if (audio.state !== 'running') void audio.resume().catch(() => {});
  } catch {}
}

function tone(frequency, end, duration, delay = 0, type = 'sine', level = .07) {
  if (audio?.state !== 'running') return;
  const start = audio.currentTime+delay;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency,start);
  oscillator.frequency.exponentialRampToValueAtTime(end,start+duration*.8);
  volume.gain.setValueAtTime(.0001,start);
  volume.gain.exponentialRampToValueAtTime(level,start+.012);
  volume.gain.exponentialRampToValueAtTime(.0001,start+duration);
  oscillator.connect(volume);
  volume.connect(soundOutput);
  oscillator.start(start);
  oscillator.stop(start+duration);
}

function playClaps() {
  if (audio?.state !== 'running') return;
  if (!clapBuffer) {
    clapBuffer = audio.createBuffer(1,Math.round(audio.sampleRate*.09),audio.sampleRate);
    const data = clapBuffer.getChannelData(0);
    let previous = 0;
    for (let i=0; i<data.length; i++) {
      const sample = Math.random()*2-1;
      data[i] = (sample-previous*.66)*Math.exp(-5*i/data.length);
      previous = sample;
    }
  }
  for (let i=0; i<6; i++) {
    const clap = audio.createBufferSource();
    const volume = audio.createGain();
    volume.gain.value = .10 + (i%3)*.035;
    clap.buffer = clapBuffer;
    clap.playbackRate.value = random(.83,1.19);
    clap.connect(volume);
    volume.connect(soundOutput);
    clap.start(audio.currentTime+i*.061+random(0,.022));
  }
}

function cheerNotes() {
  tone(660,690,.16);
  tone(880,915,.18,.075);
  tone(1180,1340,.23,.15);
}

function playPraise(compliment) {
  const sound = chooseDifferent(praiseSounds,lastPraiseSound);
  lastPraiseSound = sound;
  if (sound === 'clap') {
    playClaps();
    return;
  }
  if (sound === 'voice' && window.speechSynthesis && window.SpeechSynthesisUtterance) {
    const synth = window.speechSynthesis;
    const utterance = new window.SpeechSynthesisUtterance(compliment[0]);
    utterance.lang = compliment[1];
    utterance.rate = 1.13;
    utterance.volume = .65;
    const voice = synth.getVoices().find(candidate => candidate.localService && candidate.lang.startsWith(utterance.lang.slice(0,2)));
    if (voice) utterance.voice = voice;
    utterance.onerror = event => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') cheerNotes();
    };
    utterance.onstart = () => { voiceFeedbackUntil = Math.max(voiceFeedbackUntil,performance.now()+950); };
    synth.cancel();
    synth.speak(utterance);
    return;
  }
  cheerNotes();
}

function stopVoice() {
  voiceRun++;
  voiceCapture?.getTracks().forEach(track => track.stop());
  voiceInput?.disconnect();
  voiceAnalyser?.disconnect();
  voiceCapture = voiceInput = voiceAnalyser = voiceSamples = undefined;
  voiceHigh = voiceReady = false;
  voiceCandidate = null;
  if (soundOutput && playing) soundOutput.gain.value = 1;
}

async function startVoice() {
  if (voiceUnavailable) {
    voiceStatus.textContent = gameCopy.voiceUnavailable;
    return;
  }
  const run = ++voiceRun;
  voiceStatus.textContent = '';
  try {
    if (!audio) throw new Error('Web Audio unavailable');
    const capture = await navigator.mediaDevices.getUserMedia({audio:{
      echoCancellation:true,noiseSuppression:true,autoGainControl:false
    }});
    if (run !== voiceRun || !playing || document.hidden) {
      capture.getTracks().forEach(track => track.stop());
      return;
    }
    voiceCapture = capture;
    voiceInput = audio.createMediaStreamSource(capture);
    voiceAnalyser = audio.createAnalyser();
    voiceAnalyser.fftSize = 512;
    voiceSamples = new Float32Array(voiceAnalyser.fftSize);
    voiceInput.connect(voiceAnalyser);
    voiceFloor = .007;
    voiceFeedbackUntil = performance.now()+630;
    capture.getAudioTracks()[0]?.addEventListener('ended',() => {
      if (run !== voiceRun) return;
      stopVoice();
      voiceStatus.textContent = gameCopy.voiceUnavailable;
    });
  } catch (error) {
    if (run !== voiceRun) return;
    stopVoice();
    voiceUnavailable = error.name === 'NotAllowedError' || error.name === 'NotFoundError';
    voiceStatus.textContent = gameCopy.voiceUnavailable;
  }
}

function listenForBiu(time) {
  if (!voiceAnalyser) return;
  voiceAnalyser.getFloatTimeDomainData(voiceSamples);
  let power = 0;
  let sum = 0;
  for (const sample of voiceSamples) {
    power += sample*sample;
    sum += sample;
  }
  const count = voiceSamples.length;
  const level = Math.sqrt(Math.max(0,power/count-(sum/count)**2));
  const threshold = Math.max(.023,voiceFloor*3.65);
  if (level < threshold*.57) {
    voiceReady = true;
    voiceHigh = false;
    voiceFloor += (level-voiceFloor)*.04;
  }
  if (time < voiceFeedbackUntil || time-lastShot < 215 || fireworksPause(time) || level < threshold*.57) {
    if (voiceCandidate !== null && soundOutput) soundOutput.gain.value = 1;
    voiceCandidate = null;
    return;
  }
  if (voiceCandidate === null) {
    if (!voiceReady || voiceHigh || level < threshold) return;
    voiceCandidate = time;
    if (soundOutput) soundOutput.gain.value = .015;
    return;
  }
  // Confirm the sound continues after the local speakers have been ducked.
  if (time-voiceCandidate < 70) return;
  if (soundOutput) soundOutput.gain.value = 1;
  voiceCandidate = null;
  voiceHigh = true;
  if (level < threshold*.81) return;
  if (aim) shoot(aim.x,aim.y,time,true);
  else {
    const target = gifts.find(gift => gift.ready <= time);
    if (!target) return;
    const {x,y} = giftPosition(target,time);
    shoot(x,y,time);
  }
}

addEventListener('pagehide',stopVoice);
document.addEventListener('visibilitychange',() => {
  if (document.hidden) stopVoice();
  else if (playing && !voiceUnavailable) void startVoice();
});

function startPlaying() {
  if (playing) return;
  playing = true;
  targetAngle = angle;
  targetTilt = tilt;
  document.body.dataset.battle = '';
  document.querySelector('h1').textContent = title;
  byId('battle-hud').hidden = false;
  playButton.hidden = true;
  byId('winter-enter').hidden = true;
  returnButton.hidden = false;
  charmTray.hidden = true;
  aim = undefined;
  resetPinch();
  byId('game-controls').hidden = false;
  wakeAudio();
  if (soundOutput) soundOutput.gain.value = 1;
  startWinterMusic('game');
  void startVoice();
}
playButton.onclick = startPlaying;
returnButton.onclick = () => {
  playing = false;
  stopVoice();
  stopWinterMusic();
  delete document.body.dataset.battle;
  document.querySelector('h1').textContent = title;
  byId('battle-hud').hidden = true;
  byId('game-controls').hidden = true;
  returnButton.hidden = true;
  playButton.hidden = false;
  byId('winter-enter').hidden = false;
  charmTray.hidden = false;
  treeTransitions = 3;
  setScattered(false);
  window.speechSynthesis?.cancel();
  if (soundOutput) soundOutput.gain.value = 0;
  aim = undefined;
  resetPinch();
  celebrationUntil = 0;
  celebrationStars = [];
  celebrationCanvas.hidden = true;
  playButton.focus({preventScroll:true});
  startWinterMusic('tree');
};
function giftPosition(gift, time) {
  const left = width < 600 ? width*.10 : width*.22;
  const span = width-2*left;
  const drift = reduced.matches ? gift.phase : time*.00175 + gift.phase;
  return {
    x:left+span*(gift.column/3)+Math.sin(drift)*Math.min(100,width*.097),
    y:height*(.24+gift.row*.245)+Math.cos(drift*.84)*height*.061
  };
}

function nearestGift(x, y, time, assisted = false) {
  const radius = width < 600 ? 40 : 46;
  let nearest = null;
  for (const gift of gifts) {
    if (gift.ready > time) continue;
    const position = giftPosition(gift,time);
    const distance = Math.hypot(x-position.x,y-position.y);
    const reach = radius + (assisted ? (gift.row > 1 ? 24 : 12) : 0);
    if (distance <= reach && (!nearest || distance < nearest.distance)) nearest = {gift,...position,distance};
  }
  return nearest;
}

function shoot(x, y, time, assisted = false) {
  if (!playing || fireworksPause(time) || time-lastShot < 125 || !width) return;
  lastShot = time;
  const hit = nearestGift(x,y,time,assisted);
  let pointsAwarded = 0;
  let milestone = false;
  let splashColor;
  if (hit) {
    hit.gift.ready = time+1250;
    splashColor = hit.gift.design[1];
    hit.gift.design = targetDesigns[nextTarget++ % targetDesigns.length];
    combo++;
    pointsAwarded = 100 + Math.min(combo-1,4)*25;
    score += pointsAwarded;
    milestone = ++totalHits % 5 === 0;
    if (milestone) celebrationUntil = time+starFlightDuration+celebrationDuration;
  } else combo = 0;
  scoreDisplay.textContent = score.toLocaleString(locale);
  comboDisplay.textContent = combo.toLocaleString(locale);
  starShots.push({x:hit?.x ?? x,y:hit?.y ?? y,start:time,pointsAwarded,milestone,splashColor});
  tone(1120,410,.135,0,'triangle');
  tone(760,270,.105,.041);
}

function aimWithHand(landmarks, palmSize, indexExtended, time) {
  if (!landmarks || (!indexExtended && !aim)) {
    aim = undefined;
    resetPinch();
    return;
  }
  const tip = landmarks[8];
  const thumb = landmarks[4];
  const gap = Math.hypot(thumb.x-tip.x,thumb.y-tip.y)/Math.max(.04,palmSize);
  if (!indexExtended && gap > .62) {
    aim = undefined;
    resetPinch();
    return;
  }
  // Map the inner camera region to the whole game area, leaving space for the wrist.
  const rawX = Math.max(0,Math.min(width,(1.22-tip.x*1.44)*width));
  const rawY = Math.max(0,Math.min(height,(tip.y-.20)/.49*height));
  if (!aim) aim = {x:rawX,y:rawY};
  else if (gap > .52) {
    aim.x += (rawX-aim.x)*.72;
    aim.y += (rawY-aim.y)*.72;
  }
  if (gap > .67 && indexExtended) {
    pinchOpenSince ??= time;
    pinchCloseSince = null;
    if (time-pinchOpenSince >= 75) pinchArmed = true;
    return;
  }
  pinchOpenSince = null;
  if (gap > .48) {
    pinchCloseSince = null;
    return;
  }
  if (!pinchArmed) return;
  pinchCloseSince ??= time;
  if (time-pinchCloseSince < 28) return;
  resetPinch();
  if (starDialog.open) return;
  if (playing) shoot(aim.x,aim.y,time,true);
  else if (!winterScene) pinchPostcard();
}

function burstFireworks(x, y, time, count) {
  if (fireworks.length > 420) fireworks.splice(0,count);
  for (let index=0; index<count; index++) {
    const theta = tau * index/count + random(-.08,.08);
    const speed = random(.055,.19);
    fireworks.push({
      x,y,start:time, vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,
      color:fireworkColors[index % fireworkColors.length], life:random(480,940)
    });
  }
}

function drawFireworks(time) {
  ctx.lineWidth = 2;
  for (let index=fireworks.length-1; index>=0; index--) {
    const particle = fireworks[index];
    const age = time-particle.start;
    if (age > particle.life) {
      fireworks.splice(index,1);
      continue;
    }
    const travel = reduced.matches ? 240 : age;
    const x = particle.x + particle.vx*travel;
    const y = particle.y + particle.vy*travel + .000075*travel*travel;
    ctx.globalAlpha = 1-age/particle.life;
    ctx.strokeStyle = particle.color;
    ctx.beginPath();
    ctx.moveTo(x-particle.vx*34,y-particle.vy*34);
    ctx.lineTo(x,y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawLauncher() {
  ctx.save();
  ctx.translate(width/2,height-10);
  const slide = ctx.createLinearGradient(-25,0,25,0);
  slide.addColorStop(0,'#232630');
  slide.addColorStop(.32,'#777e8b');
  slide.addColorStop(.52,'#b1b6bc');
  slide.addColorStop(.72,'#646b78');
  slide.addColorStop(1,'#282c37');
  ctx.strokeStyle = '#9aa5b6';
  ctx.lineWidth = 1.15;
  ctx.fillStyle = '#1a1c26';
  ctx.beginPath();
  ctx.moveTo(-24,10);
  ctx.lineTo(-18,-13);
  ctx.lineTo(-13,-38);
  ctx.lineTo(13,-38);
  ctx.lineTo(18,-13);
  ctx.lineTo(24,10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = slide;
  ctx.beginPath();
  ctx.moveTo(-18,1);
  ctx.lineTo(-8,-43);
  ctx.lineTo(8,-43);
  ctx.lineTo(18,1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#171922';
  ctx.beginPath();
  ctx.roundRect(-10,-45,20,8,3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#060811';
  ctx.beginPath();
  ctx.ellipse(0,-42,5,2.4,0,0,tau);
  ctx.fill();
  ctx.strokeStyle = '#d5dae2';
  ctx.beginPath();
  ctx.moveTo(-5,-36);
  ctx.lineTo(-10,-7);
  ctx.moveTo(5,-36);
  ctx.lineTo(10,-7);
  ctx.stroke();
  ctx.restore();
}

function drawGiftTarget(color) {
  const wrap = ctx.createLinearGradient(-16,-11,10,17);
  wrap.addColorStop(0,'#fff2d3');
  wrap.addColorStop(.22,color);
  wrap.addColorStop(1,'#602b4a');
  const face = (fill,vertices) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (const [index,[x,y]] of vertices.entries()) {
      if (index===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.closePath();
    ctx.fill();
  };
  face('#582a4a',[[3,-7],[18,-13],[18,8],[3,16]]);
  face(wrap,[[-17,-11],[3,-7],[3,16],[-17,11]]);
  face('#eebd9e',[[-17,-11],[-1,-17],[18,-13],[3,-7]]);
  face('#ddb47d',[[-9,-9],[-4,-8],[-4,14],[-9,13]]);
  face('#ac8458',[[10,-10],[14,-12],[14,10],[10,12]]);
  face('#ffe9ac',[[-9,-9],[7,-15],[12,-14],[-4,-8]]);
  ctx.strokeStyle = '#f8d8a7';
  ctx.lineWidth = .65;
  ctx.beginPath();
  ctx.moveTo(-16,-5);
  ctx.lineTo(3,-1);
  ctx.lineTo(17,-7);
  ctx.stroke();
  ctx.strokeStyle = '#ffe7ba';
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(0,-14);
  ctx.bezierCurveTo(-11,-15,-13,-24,-7,-24);
  ctx.quadraticCurveTo(-3,-24,0,-14);
  ctx.bezierCurveTo(4,-24,13,-22,11,-19);
  ctx.quadraticCurveTo(8,-15,0,-14);
  ctx.stroke();
  ctx.fillStyle = '#fff1c6';
  ctx.beginPath();
  ctx.ellipse(0,-14,2.4,1.9,-.2,0,tau);
  ctx.fill();
}

function drawBellTarget() {
  const metal = ctx.createLinearGradient(-15,0,16,0);
  metal.addColorStop(0,'#744b2b');
  metal.addColorStop(.38,'#f9d17c');
  metal.addColorStop(.57,'#fff2bb');
  metal.addColorStop(1,'#ae732f');
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.moveTo(-15,9);
  ctx.quadraticCurveTo(-9,2,-9,-7);
  ctx.bezierCurveTo(-9,-19,9,-19,9,-7);
  ctx.quadraticCurveTo(9,3,15,9);
  ctx.quadraticCurveTo(0,14,-15,9);
  ctx.fill();
  ctx.fillStyle = '#ffda83';
  ctx.beginPath();
  ctx.ellipse(0,12,3.4,3.3,0,0,tau);
  ctx.fill();
  ctx.strokeStyle = '#fff1b5';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0,-15,3.4,4.6,0,0,tau);
  ctx.stroke();
}

function drawTarget(design,x,y) {
  const [icon,color] = design;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1.06,1.06);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  const halo = ctx.createRadialGradient(0,0,2,0,0,34);
  halo.addColorStop(0,color+'34');
  halo.addColorStop(1,color+'00');
  ctx.fillStyle = halo;
  ctx.fillRect(-34,-34,68,68);
  ctx.fillStyle = color;
  ctx.globalAlpha = .23;
  ctx.beginPath();
  ctx.ellipse(0,9,25,9,-.22,0,tau);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (icon === '🎁') drawGiftTarget(color);
  else if (icon === '🔔') drawBellTarget();
  else if (icon === 'prince') {
    ctx.fillStyle = '#ffdca8';
    ctx.beginPath();
    ctx.ellipse(0,0,11,12,0,0,tau);
    ctx.fill();
    ctx.fillStyle = '#f9c558';
    ctx.beginPath();
    ctx.moveTo(-12,-2);
    ctx.quadraticCurveTo(-12,-15,-6,-13);
    ctx.lineTo(-1,-17);
    ctx.lineTo(3,-13);
    ctx.lineTo(8,-15);
    ctx.quadraticCurveTo(15,-12,11,0);
    ctx.quadraticCurveTo(5,-10,-5,-7);
    ctx.lineTo(-12,-2);
    ctx.fill();
    ctx.fillStyle = '#51383c';
    ctx.fillRect(-5,0,2,2);
    ctx.fillRect(4,0,2,2);
    ctx.strokeStyle = '#b07061';
    ctx.beginPath();
    ctx.arc(0,2,4,.2,Math.PI-.2);
    ctx.stroke();
    ctx.strokeStyle = '#80b97c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7,11);
    ctx.quadraticCurveTo(2,15,11,9);
    ctx.stroke();
  } else {
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;
    ctx.font = '34px system-ui';
    ctx.fillText(icon,0,0);
  }
  ctx.restore();
}

function burstSplash(shot,time) {
  for (let index=0; index<27; index++) {
    const theta = index*tau/27+random(-.16,.16);
    const speed = random(.06,.27);
    splashes.push({
      x:shot.x,y:shot.y,vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed,
      color:index%5===0 ? '#fff3ce' : index%3===0 ? shot.splashColor : '#f6b8c7',
      start:time,life:random(320,680),size:random(2,7)
    });
  }
}

function drawSplashes(time) {
  for (let index=splashes.length-1; index>=0; index--) {
    const drop = splashes[index];
    const age = time-drop.start;
    if (age >= drop.life) {
      splashes.splice(index,1);
      continue;
    }
    const travel = reduced.matches ? 180 : age;
    const x = drop.x+drop.vx*travel;
    const y = drop.y+drop.vy*travel+.00016*travel*travel;
    ctx.fillStyle = drop.color;
    ctx.globalAlpha = (1-age/drop.life)*.94;
    ctx.beginPath();
    ctx.ellipse(x,y,drop.size*1.23,drop.size*.60,Math.atan2(drop.vy,drop.vx)+age*.004,0,tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function launchCelebration(time) {
  celebrationStart = time;
  celebrationUntil = time+celebrationDuration;
  celebrationCanvas.hidden = false;
  celebrationStars = [];
  const blooms = [
    [.48,.36,0,.56,'#ffd07c'], [.14,.26,95,.41,'#ff91c7'],
    [.87,.29,200,.47,'#89dfff'], [.24,.72,320,.49,'#a991ff'],
    [.78,.74,390,.51,'#ffad88'], [.53,.57,585,.48,'#f9f4ff']
  ];
  for (const [x,y,delay,reach,color] of blooms) {
    for (let i=0; i<104; i++) {
      const angle = tau*i/104+random(-.065,.065);
      const radius = reach*random(.42,1.08);
      celebrationStars.push({
        x,y,ox:Math.cos(angle)*radius,oy:Math.sin(angle)*radius,
        delay:delay+random(0,80),life:random(780,1080),
        color:i%10===0 ? '#fff6cd' : color,bright:i%5===0
      });
    }
  }
}

function drawCelebration(time) {
  if (celebrationCanvas.hidden) return;
  if (!fireworksPause(time)) {
    celebrationCanvas.hidden = true;
    celebrationStars = [];
    return;
  }
  const displayWidth = celebrationCanvas.clientWidth;
  const displayHeight = celebrationCanvas.clientHeight;
  const density = Math.min(devicePixelRatio,2);
  const bufferWidth = Math.round(displayWidth*density);
  const bufferHeight = Math.round(displayHeight*density);
  if (celebrationCanvas.width !== bufferWidth || celebrationCanvas.height !== bufferHeight) {
    celebrationCanvas.width = bufferWidth;
    celebrationCanvas.height = bufferHeight;
  }
  const fx = celebrationContext;
  fx.setTransform(density,0,0,density,0,0);
  fx.clearRect(0,0,displayWidth,displayHeight);
  fx.fillStyle = '#0a0d20a0';
  fx.fillRect(0,0,displayWidth,displayHeight);
  fx.lineWidth = 2.3;
  fx.lineCap = 'round';
  const scale = Math.max(displayWidth,displayHeight);
  for (const star of celebrationStars) {
    const age = time-celebrationStart-star.delay;
    if (age < 0 || age >= star.life) continue;
    const progress = age/star.life;
    const expansion = reduced.matches ? .76 : 1-Math.pow(1-progress,2.2);
    const trail = reduced.matches ? .045 : .10*(1-progress)+.025;
    const x = star.x*displayWidth+star.ox*scale*expansion;
    const y = star.y*displayHeight+star.oy*scale*expansion+progress*progress*38;
    fx.globalAlpha = Math.min(1,(1-progress)*1.45);
    fx.strokeStyle = star.color;
    fx.lineWidth = star.bright ? 3.5 : 1.6;
    fx.beginPath();
    fx.moveTo(x-star.ox*scale*trail,y-star.oy*scale*trail);
    fx.lineTo(x,y);
    fx.stroke();
    if (star.bright) {
      fx.fillStyle = '#fff8e3';
      fx.beginPath();
      fx.arc(x,y,2,0,tau);
      fx.fill();
    }
  }
  fx.globalAlpha = 1;
  if (celebrationPraise) {
    fx.font = 'bold 28px system-ui';
    fx.textAlign = 'center';
    fx.fillStyle = '#fff1c2';
    fx.fillText(celebrationPraise,displayWidth/2,Math.max(80,displayHeight*.17));
  }
}

const gameSkyStars = Array.from({length:350},(_,index) => {
  const x = Math.random();
  const inBand = index < 235;
  const jitter = (Math.random()+Math.random()+Math.random()-1.5)*.27;
  return {
    x,y:inBand ? .92-x*.78+jitter : Math.random(),size:random(.45,1.28),phase:random(0,tau),
    blue:index%4===0,near:index>=328
  };
});

function drawGameSky(time) {
  ctx.save();
  const haze = ctx.createLinearGradient(width*.31,height*.25,width*.62,height*.82);
  haze.addColorStop(0,'#14182f00');
  haze.addColorStop(.36,'#8d7de12b');
  haze.addColorStop(.49,'#c6b9ee36');
  haze.addColorStop(.59,'#465da025');
  haze.addColorStop(1,'#12172d00');
  ctx.fillStyle = haze;
  ctx.fillRect(0,0,width,height);
  const quiet = reduced.matches;
  for (const star of gameSkyStars) {
    const phase = quiet ? .72 : .70+.30*Math.sin(time*.0012+star.phase);
    const x = star.x*width;
    const y = star.y*height;
    ctx.fillStyle = star.blue ? '#bccdff' : '#fff2dc';
    ctx.globalAlpha = phase*(star.near ? .84 : .27);
    ctx.fillRect(x,y,star.near ? star.size*1.55 : star.size,star.near ? star.size*1.55 : star.size);
    if (star.near && star.size > 1) {
      ctx.globalAlpha = phase*.23;
      ctx.fillRect(x-3,y+.3,7,1);
      ctx.fillRect(x+.3,y-3,1,7);
    }
  }
  ctx.restore();
}

function drawFlyingStar(shot,progress) {
  const startX = width/2, startY = height-52;
  const dx = shot.x-startX, dy = shot.y-startY;
  const x = startX+dx*progress;
  const y = startY+dy*progress;
  const tail = Math.max(0,progress-.24);
  const tx = startX+dx*tail, ty = startY+dy*tail;
  ctx.save();
  const ribbon = ctx.createLinearGradient(tx,ty,x+.01,y+.01);
  ribbon.addColorStop(0,'#f39ab200');
  ribbon.addColorStop(.55,'#e6a4c0c2');
  ribbon.addColorStop(1,'#fff3bf');
  ctx.strokeStyle = ribbon;
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx,ty);
  ctx.quadraticCurveTo((tx+x)/2-(y-ty)*.10,(ty+y)/2+(x-tx)*.10,x,y);
  ctx.stroke();
  ctx.translate(x,y);
  ctx.rotate(progress*1.8);
  ctx.shadowColor = '#ffcf8d';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff3c1';
  ctx.beginPath();
  for (let point=0;point<10;point++) {
    const turn = point*tau/10-Math.PI/2;
    const r = point%2 ? 5.5 : 14;
    if (point===0) ctx.moveTo(Math.cos(turn)*r,Math.sin(turn)*r);
    else ctx.lineTo(Math.cos(turn)*r,Math.sin(turn)*r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGame(time) {
  if (!playing) return;
  listenForBiu(time);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '32px system-ui';
  drawLauncher();
  const targetTime = !celebrationCanvas.hidden && fireworksPause(time) ? celebrationStart : time;
  for (const gift of gifts) {
    if (gift.ready > targetTime) continue;
    const {x,y} = giftPosition(gift,targetTime);
    drawTarget(gift.design,x,y);
  }
  for (let i=starShots.length-1; i>=0; i--) {
    const shot = starShots[i];
    const progress = reduced.matches ? 1 : Math.min(1,(time-shot.start)/starFlightDuration);
    if (progress === 1) {
      starShots.splice(i,1);
      if (shot.pointsAwarded) {
        burstSplash(shot,time);
        burstFireworks(shot.x,shot.y,time,44);
        const compliment = chooseDifferent(compliments,lastCompliment);
        lastCompliment = compliment;
        if (shot.milestone) {
          celebrationPraise = compliment[0];
          launchCelebration(time);
        }
        queueSurprise(shot);
        scorePops.push({...shot,start:time,praise:compliment[0]});
        gameStatus.textContent = compliment[0] + ' ' + (++openedGifts).toLocaleString(locale);
        voiceFeedbackUntil = Math.max(voiceFeedbackUntil,time+230);
        playPraise(compliment);
      }
      continue;
    }
    drawFlyingStar(shot,progress);
  }
  drawFireworks(time);
  drawSplashes(time);
  drawScorePops(time);
  if (!fireworksPause(time)) {
    if (surprise && time-surprise.start > 770) surprise = undefined;
    surprise ??= nextSurprise(time);
    if (surprise) drawSurprise(surprise,time);
    if (aim) drawHandCursor();
  }
  ctx.restore();
  drawCelebration(time);
}

function drawHandCursor() {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(aim.x,aim.y,9,0,tau);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#131523';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fff2ca';
  ctx.stroke();
  ctx.restore();
}

function drawScorePops(time) {
  ctx.fillStyle = '#ffebad';
  for (let i=scorePops.length-1; i>=0; i--) {
    const {x,y,start,pointsAwarded,praise} = scorePops[i];
    const progress = (time-start)/680;
    if (progress >= 1) {
      scorePops.splice(i,1);
      continue;
    }
    ctx.globalAlpha = 1-progress*.85;
    const center = Math.max(82,Math.min(width-82,x));
    const top = Math.max(66,y-30-(reduced.matches ? 0 : 24*progress));
    ctx.font = 'bold 19px system-ui';
    ctx.strokeStyle = '#18213e';
    ctx.lineWidth = 4;
    ctx.strokeText(praise,center,top);
    ctx.fillText(praise,center,top);
    ctx.font = 'bold 17px system-ui';
    ctx.fillText('+'+pointsAwarded,center,top+21);
  }
  ctx.globalAlpha = 1;
}

function drawSurprise(reward,time) {
  const {icon,effect,color,count,start} = reward;
  const life = (time-start)/770;
  const motion = reduced.matches ? .48 : life;
  const x = Math.max(52,Math.min(width-52,reward.x));
  const y = Math.max(78,Math.min(height-58,reward.y+20));
  const radius = 29+motion*35;
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha = Math.min(1,(1-life)*4);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  for (let i=0; i<count; i++) {
    const theta = tau*i/count;
    const angle = theta+motion*(effect === 'spiral' ? 7 : 2);
    const dx = Math.cos(angle)*radius;
    const dy = Math.sin(angle)*radius;
    ctx.beginPath();
    switch (effect) {
      case 'rays':
        ctx.moveTo(Math.cos(theta)*24,Math.sin(theta)*24);
        ctx.lineTo(Math.cos(theta)*radius,Math.sin(theta)*radius);
        ctx.stroke();
        break;
      case 'rings':
        ctx.ellipse(0,0,27+motion*19+i*5,15+motion*11+i*4,i*.44,0,tau);
        ctx.stroke();
        break;
      case 'comet':
      case 'trail':
        ctx.moveTo(dx-25*Math.sin(angle),dy+25*Math.cos(angle));
        ctx.quadraticCurveTo(dx*.52,dy*.44,dx,dy);
        ctx.stroke();
        break;
      case 'ribbons':
        ctx.moveTo(dx,dy);
        ctx.quadraticCurveTo(-dy*.6,dx*.6,-dx*.68,-dy*.68);
        ctx.stroke();
        break;
      case 'rise':
      case 'snow': {
        const drift = effect === 'rise' ? -motion*35 : motion*28;
        ctx.arc(dx*.74,dy*.66+drift,2+i%3,0,tau);
        ctx.fill();
        break;
      }
      default: {
        const reach = effect === 'orbit' ? 1 : .62+.38*(i%3)/2;
        ctx.arc(dx*reach,dy*reach,2+i%3,0,tau);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = '#fff3c9';
  ctx.font = icon === 'calm' ? 'bold 24px system-ui' : '43px system-ui';
  ctx.fillText(icon === 'calm' ? gameCopy.calm : icon,0,0);
  ctx.restore();
}
