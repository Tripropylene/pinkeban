const [winterLabel,winterBack,winterGuide] = {
  zh:['冬夜星河','回到圣诞树','张手散开 · 握拳聚回 · 也可轻点'],
  en:['Winter Starlight','Back to the tree','Open your palm or tap to scatter · Make a fist to gather'],
  ar:['نجوم ليلة شتوية','العودة إلى الشجرة','افتح كفك أو المس لتفريق النجوم، وأغلق قبضتك لجمعها']
}[locale];
const winterEnter = byId('winter-enter');
const winterExit = byId('winter-exit');
const winterSky = byId('winter-sky');
const winterMoon = byId('winter-moon');
const winterSanta = byId('winter-santa');
const winterMeteor = byId('winter-meteor');
const winterLantern = byId('winter-lantern');
const [meteorLabel,lanternLabel] = {
  zh:['接住流星','点亮雪地里的灯'], en:['Catch a shooting star','Light the lantern'],
  ar:['التقط شهابًا','أضئ الفانوس']
}[locale];
for (const [button,label] of [[winterMeteor,meteorLabel],[winterLantern,lanternLabel]]) {
  button.setAttribute('aria-label',label);
  button.title = label;
}
const [winterSkyLabel,winterMoonLabel,winterSantaLabel] = {
  zh:['切换冬夜背景','月亮来信','迷路的圣诞老人'],
  en:['Change winter scenery','A letter from the moon','The lost Santa'],
  ar:['بدّل منظر الشتاء','رسالة من القمر','سانتا التائه']
}[locale];
for (const [button,label] of [[winterSky,winterSkyLabel],[winterMoon,winterMoonLabel],[winterSanta,winterSantaLabel]]) {
  button.setAttribute('aria-label',label);
  button.title = label;
}
const winterHint = byId('winter-hint');
const sceneTitle = document.querySelector('h1');
const normalHeading = sceneTitle.textContent;
winterEnter.textContent = winterLabel;
winterExit.textContent = winterBack;
winterHint.textContent = winterGuide;

const constellationTray = byId('winter-constellation');
const [constellationGuide,constellationLit,constellationAgain,constellationLabel] = {
  zh:['点亮天空里的三颗星','再点一颗星看明信片','握拳或轻点空白可聚回','点亮星星'],
  en:['Light the three stars in the sky','Tap a star for a postcard','Make a fist or tap the sky to gather','Light a star'],
  ar:['أضئ النجوم الثلاث في السماء','المس نجمة لفتح بطاقة','أغلق قبضتك أو المس السماء لجمع النجوم','أضئ نجمة']
}[locale];
const winterPatterns = [
  {name:['小狐狸','Fox','الثعلب'],color:'#ffdfa8',paths:[
    [[-.43,.02],[-.35,-.48],[-.09,-.29],[.12,-.29],[.36,-.48],[.44,.02],[.32,.23],[0,.43],[-.32,.23],[-.43,.02]],
    [[-.22,.07],[-.14,.10]],[[.16,.10],[.24,.07]],[[0,.26],[.045,.29],[0,.32],[-.045,.29],[0,.26]]
  ]},
  {name:['星海鲸鱼','Whale','الحوت'],color:'#aee9ff',paths:[
    [[-.48,.14],[-.46,-.10],[-.28,-.27],[-.02,-.25],[.20,-.09],[.31,-.08],[.49,-.32],[.45,.05],[.52,.18],[.29,.11],[.08,.25],[-.23,.27],[-.48,.14]],
    [[-.29,-.10],[-.25,-.10]],[[-.25,-.33],[-.33,-.45],[-.42,-.43]]
  ]},
  {name:['月亮小船','Crescent','الهلال'],color:'#ffeab5',paths:[
    [[.13,-.49],[-.13,-.42],[-.32,-.25],[-.39,-.03],[-.36,.21],[-.20,.37],[.05,.42],[.28,.34],[.42,.15],[.23,.19],[.05,.12],[-.06,-.05],[-.09,-.23],[.13,-.49]],
    [[.27,-.28],[.27,-.12]],[[.19,-.20],[.35,-.20]]
  ]},
  {name:['夜蝶','Butterfly','الفراشة'],color:'#edc6ff',paths:[
    [[0,-.14],[-.30,-.40],[-.49,-.24],[-.40,.01],[-.12,.13],[-.30,.33],[-.13,.43],[0,.16],[.13,.43],[.30,.33],[.12,.13],[.40,.01],[.49,-.24],[.30,-.40],[0,-.14],[0,.23]],
    [[-.04,-.19],[-.15,-.30]],[[.04,-.19],[.15,-.30]]
  ]},
  {name:['纸船','Paper boat','القارب الورقي'],color:'#d4f9ed',paths:[
    [[-.53,.10],[-.34,.37],[.31,.37],[.52,.10],[-.53,.10]],
    [[-.36,.10],[-.07,-.31],[.35,.10]],[[-.07,-.31],[-.02,.10]],
    [[-.48,.49],[-.28,.43],[-.04,.50],[.19,.44],[.44,.48]]
  ]},
  {name:['小小鹿角','Deer','غزال'],color:'#f5d9b5',paths:[
    [[-.20,-.06],[-.23,-.28],[-.42,-.46]],[[-.23,-.28],[-.16,-.44]],[[-.29,-.34],[-.45,-.29]],
    [[.20,-.06],[.23,-.28],[.42,-.46]],[[.23,-.28],[.16,-.44]],[[.29,-.34],[.45,-.29]],
    [[-.20,-.06],[-.35,.01],[-.20,.11],[-.13,.31],[0,.40],[.13,.31],[.20,.11],[.35,.01],[.20,-.06],[-.20,-.06]]
  ]},
  {name:['夜航灯塔','Lighthouse','المنارة'],color:'#f8cc9b',paths:[
    [[-.25,.43],[-.12,-.20],[.12,-.20],[.25,.43],[-.25,.43]],
    [[-.18,-.20],[-.15,-.37],[.15,-.37],[.18,-.20],[-.18,-.20]],
    [[-.19,-.37],[0,-.52],[.19,-.37]],[[-.22,-.30],[-.52,-.41]],[[.22,-.30],[.52,-.41]]
  ]},
  {name:['银河信封','Star letter','رسالة النجوم'],color:'#f4cbe8',paths:[
    [[-.48,-.27],[.48,-.27],[.48,.30],[-.48,.30],[-.48,-.27],[0,.07],[.48,-.27]],
    [[-.48,.30],[-.09,.01]],[[.48,.30],[.09,.01]],[[0,-.33],[0,-.51]],[[-.09,-.42],[.09,-.42]]
  ]}
];
const winterPatternDeck = makePostcardDeck(winterPatterns,'pinke-winter-patterns-v1');
let activeWinterPattern;
const starFlashes = [];
function winterPatternLabel(pattern) {
  return pattern.name[locale==='ar' ? 2 : locale==='en' ? 1 : 0];
}
function winterPatternStatus(pattern) {
  const name = winterPatternLabel(pattern);
  const lead = {zh:name+'亮了',en:name+' lit up',ar:'أضاءت '+name}[locale];
  return lead+' · '+constellationLit;
}

let constellationCount = 0;
let constellationShownAt = 0;
const constellationAnchors = [[.22,.35],[.47,.25],[.78,.37]];
const starterStarHint = {zh:'拖动树身旋转 · 点亮树旁的星',en:'Drag the tree to turn it · Tap the star beside it',ar:'اسحب الشجرة لتدويرها · أضئ النجمة بجانبها'}[locale];
const constellationButtons = constellationAnchors.map(([x,y],index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'winter-constellation-star';
  button.textContent = '✦';
  button.hidden = true;
  button.style.left = x*100+'%';
  button.style.top = y*100+'%';
  button.setAttribute('aria-label',constellationLabel);
  button.setAttribute('aria-pressed','false');
  button.onclick = () => {
    if (!winterScene || constellationTray.hidden || button.hidden) return;
    if (!scattered && index === 0) {
      startWinterMusic();
      setScattered(true);
    }
    if (constellationCount === 3) {
      revealPostcard(button);
      return;
    }
    if (button.hasAttribute('data-lit')) return;
    button.setAttribute('data-lit','');
    button.setAttribute('aria-pressed','true');
    button.textContent = '✦';
    starFlashes.push({index,start:performance.now(),turn:random(0,tau),kind:Math.floor(random(0,3))});
    if (++constellationCount===3) {
      constellationShownAt = performance.now();
      winterHint.textContent = winterPatternStatus(activeWinterPattern);
      if (musicMode === 'winter') {
        tone(587,587,.48,0,'sine',.026);
        tone(784,784,.72,.08,'sine',.025);
        tone(1175,1175,.98,.16,'sine',.020);
      }
    }
  };
  constellationTray.append(button);
  return button;
});

function setConstellationVisible(show) {
  constellationTray.hidden = !winterScene;
  constellationCount = 0;
  constellationShownAt = 0;
  starFlashes.length = 0;
  if (show) activeWinterPattern = winterPatternDeck();
  for (const [index,button] of constellationButtons.entries()) {
    button.hidden = !show && index !== 0;
    button.toggleAttribute('data-starter',!show && index === 0);
    button.removeAttribute('data-lit');
    button.setAttribute('aria-pressed','false');
    button.textContent = '✦';
  }
  winterHint.textContent = show ? constellationGuide + ' · ' + constellationAgain : starterStarHint;
}

let winterScene = false;
let winterEnteredAt = 0;
let displayedWinterArt;
let winterSpread = 0;
let winterMotion;
let winterMusic;
let winterAudioAllowed = false;
let musicMode;
const treeMusicButton=byId('tree-music');
const treeMusicLabel={zh:'背景音乐',en:'Background music',ar:'الموسيقى الخلفية'}[locale];
treeMusicButton.setAttribute('aria-label',treeMusicLabel);
treeMusicButton.title=treeMusicLabel;
let treeMuted=false;
try{treeMuted=localStorage.getItem('tree-music-muted')==='1'}catch{}
function updateTreeMusic(){
  treeMusicButton.setAttribute('aria-pressed',String(musicMode==='tree'&&winterMusic!==undefined));
}
treeMusicButton.onclick=()=>{
  const wasPlaying=musicMode==='tree'&&winterMusic!==undefined;
  treeMuted=wasPlaying;
  try{localStorage.setItem('tree-music-muted',treeMuted?'1':'0')}catch{}
  if(wasPlaying)stopWinterMusic();
  else {startWinterMusic('tree');globalThis.explorationGuide.complete('music')}
};
const treeMelody=[
  [76,null,79,81,null,79],[74,null,72,76,null,74],
  [72,null,76,83,null,79],[81,null,79,76,null,null],
  [77,null,81,84,null,81],[76,null,79,86,null,84],
  [81,null,79,76,null,74],[72,null,76,79,null,null],
];
const treeBass=[48,45,40,43,41,43,45,48];
const treeBeat=.57;
let treeBar=0;
const noteFrequency=note=>440*2**((note-69)/12);
function playTreeBar(){
  const index=treeBar++%treeMelody.length;
  const bass=noteFrequency(treeBass[index]);
  tone(bass,bass,3.3,0,'sine',.065);
  tone(bass*1.5,bass*1.5,2.1,treeBeat*1.5,'sine',.024);
  for(const [step,note] of treeMelody[index].entries()){
    if(note===null)continue;
    const hz=noteFrequency(note),delay=step*treeBeat;
    tone(hz,hz,1.46,delay,'sine',step===0?.088:.064);
    tone(hz*2.005,hz*2,.58,delay,'sine',.018);
    tone(hz,hz,1.05,delay+.21,'sine',.012);
  }
}
let skyIndex = 0;
let winterZoom = 1;
let winterPanX = .5, winterPanY = .5;
let winterViewX = .5, winterViewY = .5;
function moveWinterPan(x,y) {
  winterPanX = Math.max(0,Math.min(1,x));
  winterPanY = Math.max(0,Math.min(1,y));
}
let touchZoomStart;
let santaTimer;
let lanternTimer;
let meteorCaught = -1;
let nextWinterRocket = 0;
let winterGatherCount = 0;
let winterRockets = [];
const winterSkies = [
  ['winter-starlight-paris','lights'],['winter-starlight-village','snow'],['winter-starlight-coast','water'],
  ['winter-panorama-tokyo','petals'],['winter-panorama-sydney','water'],['winter-panorama-lake','moonwater'],
  ['winter-panorama-palace','lanterns'],['winter-panorama-scroll','silk'],['winter-panorama-academy','mist'],
  ['winter-panorama-observatory','stars'],['winter-panorama-clouds','clouds'],
];
let winterBar = 0;
const winterChords = [
  [196,293.66,392,493.88],[164.81,246.94,329.63,440],
  [130.81,196,261.63,392],[146.83,220,293.66,440]
];

function winterMusicBar() {
  if(musicMode==='tree'){playTreeBar();return}
  const chord = winterChords[winterBar++ % winterChords.length];
  for (let i=0;i<chord.length;i++) {
    if (musicMode === 'game') {
      tone(chord[i],chord[i],.48,i*.31,'triangle',.011);
      tone(chord[i]*2,chord[i]*2,.26,i*.31+.15,'sine',.007);
    } else {
      tone(chord[i],chord[i],1.35,i*.38,'sine',.038);
      tone(chord[i]*2,chord[i]*2,.58,i*.38,'sine',.015);
    }
  }
}

function startWinterMusic(mode = 'winter') {
  if (document.hidden || (mode==='tree'&&treeMuted) || (winterMusic !== undefined && musicMode === mode)) return;
  stopWinterMusic();
  musicMode = mode;
  winterAudioAllowed = true;
  wakeAudio();
  if (soundOutput) soundOutput.gain.value = 1;
  winterMusic = setInterval(winterMusicBar,mode === 'game' ? 1460 : mode === 'tree' ? treeBeat*6000 : 2180);
  if(mode==='tree'&&audio&&audio.state!=='running'){
    const timer=winterMusic;
    void audio.resume().then(()=>{if(winterMusic===timer)winterMusicBar()}).catch(()=>{});
  }else winterMusicBar();
  updateTreeMusic();
}

function stopWinterMusic() {
  if (winterMusic !== undefined) {
    clearInterval(winterMusic);
    winterMusic = undefined;
    if (soundOutput) soundOutput.gain.value = 0;
  }
  updateTreeMusic();
}

function moveWinterStars(spread,time,intro = false) {
  winterMotion = {from:winterSpread,to:spread ? 1 : 0,start:time,intro};
  if (!intro) {
    setConstellationVisible(spread);
    if (spread) nextWinterRocket = 0;
    else if (++winterGatherCount%3 === 1) nextWinterRocket = time+730;
  }
  if (!intro && winterMusic !== undefined) {
    if (spread) {
      nextWinterRocket = 0;
      tone(180,740,.28,0,'triangle',.055);
      tone(1318,1760,.54,.04,'sine',.035);
    } else {
      tone(390,150,.49,0,'triangle',.035);
      tone(784,988,.62,.26,'sine',.038);
    }
  }
}

let winterArt,previousArt,skyRelease,skyFade=0,ambient='lights';
function setWinterSky() {
  const image = new Image();
  image.onload = () => {
    if (image !== winterArt) return;
    previousArt = reduced.matches ? undefined : displayedWinterArt;
    displayedWinterArt = image;
    skyFade = performance.now();
    ambient = winterSkies[skyIndex][1];
    if(previousArt) { clearTimeout(skyRelease);skyRelease=setTimeout(()=>{previousArt=undefined},650); }
  };
  if(winterArt&&winterArt!==displayedWinterArt)winterArt.removeAttribute('src');
  winterArt = image;
  const [name]=winterSkies[skyIndex];
  image.src = '/assets/'+name+'.webp';
}
winterSky.onclick = () => {
  startWinterMusic();
  globalThis.explorationGuide.hide();
  globalThis.explorationGuide.discover('panoramas');
  skyIndex = (skyIndex+1)%winterSkies.length;
  setWinterSky();
};
winterMoon.onclick = () => {
  startWinterMusic();
  revealPostcard(winterMoon);
};
winterSanta.onclick = () => {
  startWinterMusic();
  revealPostcard(winterSanta);
  winterSanta.hidden = true;
  queueSanta(22000);
};
winterSanta.addEventListener('animationend',event => {
  if (event.target !== winterSanta) return;
  winterSanta.hidden = true;
  queueSanta(random(17000,29000));

});

function queueSanta(delay = 4800) {
  clearTimeout(santaTimer);
  santaTimer = setTimeout(() => {
    if (!winterScene) return;
    if (starDialog.open || document.hidden) {
      queueSanta(2400);
      return;
    }
    winterSanta.hidden = false;
  },delay);
}

function queueLantern(delay = 13000) {
  clearTimeout(lanternTimer);
  lanternTimer = setTimeout(() => {
    if (!winterScene) return;
    if (starDialog.open || document.hidden) {
      queueLantern(2600);
      return;
    }
    winterLantern.hidden = false;
  },delay);
}

winterLantern.onclick = () => {
  if (!winterScene) return;
  startWinterMusic();
  revealPostcard(winterLantern);
  winterLantern.hidden = true;
  queueLantern(30000);
};

function currentMeteorCycle(time) {
  return Math.floor((time-winterEnteredAt+10600)/14500);
}

winterMeteor.onclick = () => {
  if (!winterScene || winterMeteor.hidden) return;
  meteorCaught = currentMeteorCycle(performance.now());
  startWinterMusic();
  tone(698,988,.66,0,'sine',.025);
  tone(1047,1318,.68,.11,'sine',.025);
  revealPostcard(winterMeteor);
  winterMeteor.hidden = true;
};

const winterPaintButton = byId('winter-paint');
const winterErase = byId('winter-erase');
const [paintLabel, paintDone, eraseLabel, paintHint] = {
  zh:['画星光','完成画画','清空画迹','在星空里拖动绘画，松手召唤流星雨 · 空中绘画请开启手势'],
  en:['Draw with starlight','Done drawing','Clear drawing','Draw across the sky and release for a meteor shower. Enable gestures to pinch-draw in the air.'],
  ar:['ارسم بضوء النجوم','إنهاء الرسم','امسح الرسم','ارسم في السماء ثم ارفع إصبعك لمشاهدة الشهب، أو فعّل الإيماءات للرسم في الهواء.'],
}[locale];
let winterPainting = false;
let winterStrokes = [];
let winterStroke;
let winterPen;
let airPinched = false;

function finishWinterStroke(launch = true) {
  if(winterStroke){
    const now=performance.now();
    winterStroke.finished=now;
    if(launch)releasePaintedStars(winterStroke,now);
  }
  winterStroke = undefined;
  winterPen = undefined;
}

function setWinterPainting(enabled) {
  winterPainting = enabled;
  finishWinterStroke();
  airPinched = false;
  touchZoomStart = undefined;
  document.body.toggleAttribute('data-winter-paint',enabled);
  winterPaintButton.setAttribute('aria-pressed',String(enabled));
  winterPaintButton.textContent = enabled ? paintDone : paintLabel;
  winterErase.hidden = !enabled;
  winterHint.textContent = enabled ? paintHint : winterGuide;
}

winterPaintButton.textContent = paintLabel;
winterErase.textContent = eraseLabel;
winterPaintButton.onclick = () => setWinterPainting(!winterPainting);
winterErase.onclick = () => {
  winterStrokes = [];
  finishWinterStroke(false);
};

function paintWinterPoint(x,y,pen) {
  if (!width || !height) return;
  x = Math.max(0,Math.min(1,x));
  y = Math.max(0,Math.min(1,y));
  if (!winterStroke || winterPen !== pen || winterStroke.length >= 1400) {
    const previous = winterPen === pen ? winterStroke?.at(-1) : undefined;
    if(winterStroke)finishWinterStroke(false);
    winterStroke = previous ? [previous] : [];
    winterPen = pen;
    winterStrokes.push(winterStroke);
    if (winterStrokes.length > 14) winterStrokes.shift();
  }
  const previous = winterStroke.at(-1);
  if (previous && Math.hypot((x-previous.x)*width,(y-previous.y)*height) < 2.5) return;
  winterStroke.push({x,y,time:performance.now()});
}

function paintWinterPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const samples=event.getCoalescedEvents?.()??[];
  for(const sample of samples.length?samples:[event]){
    paintWinterPoint((sample.clientX-bounds.left)/bounds.width,(sample.clientY-bounds.top)/bounds.height,'pointer');
  }
}

function paintWinterHand(landmarks,palmSize) {
  if (!landmarks || pointer || starDialog.open) {
    airPinched = false;
    if (winterPen === 'air') finishWinterStroke();
    return;
  }
  const thumb = landmarks[4], index = landmarks[8];
  const pinch = Math.hypot(thumb.x-index.x,thumb.y-index.y)/Math.max(.075,palmSize);
  airPinched = pinch < (airPinched ? .42 : .29);
  if (airPinched) {
    const x = Math.max(0,Math.min(1,(1-(thumb.x+index.x)*.5-.5)*1.65+.5));
    const y = Math.max(0,Math.min(1,((thumb.y+index.y)*.5-.5)*1.65+.5));
    const last = winterPen === 'air' ? winterStroke?.at(-1) : undefined;
    paintWinterPoint(last ? last.x+(x-last.x)*.55 : x,last ? last.y+(y-last.y)*.55 : y,'air');
  } else if (winterPen === 'air') finishWinterStroke();
}

function drawWinterPainting(time) {
  winterStrokes=winterStrokes.filter(stroke=>!stroke.finished||time-stroke.finished<2600);
  if (!winterStrokes.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ink = ctx.createLinearGradient(0,0,width,height);
  ink.addColorStop(0,'#ceebff');
  ink.addColorStop(.5,'#fff5e5');
  ink.addColorStop(1,'#ffe4a4');
  for (const stroke of winterStrokes) {
    if (!stroke.length) continue;
    ctx.globalAlpha=stroke.finished?Math.max(0,1-(time-stroke.finished)/2600):1;
    ctx.beginPath();
    for (const [i,{x,y}] of stroke.entries()) {
      if (i) ctx.lineTo(x*width,y*height);
      else ctx.moveTo(x*width,y*height);
    }
    ctx.shadowColor = '#f8c879';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3.3;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#fff4fb';
    ctx.stroke();
    const tip=stroke.at(-1);
    if(stroke===winterStroke)sparkle(tip.x*width,tip.y*height,8,'#fffbdf');
    for (let i = 0; i < stroke.length; i += 5) {
      const {x,y} = stroke[i];
      const light = reduced.matches ? 2.5 : 2.5+Math.sin(time*.003+i)*1.3;
      sparkle(x*width,y*height,light,'#fff3d9');
    }
  }
  ctx.restore();
}

function changeWinterZoom(value) {
  winterZoom = Math.max(.8,Math.min(1.38,value));
}

canvas.addEventListener('wheel',event => {
  if (!winterScene || winterPainting) return;
  event.preventDefault();
  changeWinterZoom(winterZoom*Math.exp(-event.deltaY*.0015));
},{passive:false});
const touchDistance = touches => Math.hypot(touches[0].clientX-touches[1].clientX,touches[0].clientY-touches[1].clientY);
canvas.addEventListener('touchstart',event => {
  if (!winterScene || winterPainting || event.touches.length !== 2) return;
  touchZoomStart = {distance:touchDistance(event.touches),zoom:winterZoom};
  if (pointer) pointer.dragged = true;
},{passive:true});
canvas.addEventListener('touchmove',event => {
  if (!winterScene || !touchZoomStart || event.touches.length !== 2) return;
  event.preventDefault();
  changeWinterZoom(touchZoomStart.zoom*touchDistance(event.touches)/Math.max(1,touchZoomStart.distance));
},{passive:false});
for (const event of ['touchend','touchcancel']) canvas.addEventListener(event,() => { touchZoomStart = undefined; });

function switchWinter(show) {
  if (winterScene === show) return;
  if (show && playing) returnButton.click();
  winterScene = show;
  globalThis.explorationGuide.hide();
  if(show)globalThis.explorationGuide.discover('winter');
  winterHandX = null;
  setWinterPainting(false);
  winterPaintButton.hidden = !show;
  setConstellationVisible(false);
  if (show) {
    winterSpread = 1;
    winterEnteredAt = performance.now();
    winterGatherCount = 0;
    winterZoom = .9;
    winterPanX = winterViewX = .53;
    winterPanY = winterViewY = .48;
    queueSanta();
    queueLantern();
    meteorCaught = -1;
    winterBar = 0;
    moveWinterStars(false,performance.now(),true);
  } else {
    winterMotion = undefined;
    stopWinterMusic();
    clearTimeout(santaTimer);
    clearTimeout(lanternTimer);
    winterSanta.hidden = true;
    winterMeteor.hidden = true;
    winterLantern.hidden = true;
    nextWinterRocket = 0;
    winterRockets = [];
    winterAudioAllowed = false;
  }
  if(show&&!winterArt)setWinterSky();
  if(!show){clearTimeout(skyRelease);previousArt=displayedWinterArt=winterArt=undefined;}
  winterMagic.clear();
  magicToggle.hidden=!show;magicActions.hidden=true;magicToggle.setAttribute('aria-expanded','false');
  if(detector)detector.setOptions({numHands:show?2:1}).catch(()=>{stopCamera();status.textContent=unavailable});
  document.body.toggleAttribute('data-winter-scene',show);
  winterEnter.hidden = show;
  winterExit.hidden = !show;
  winterHint.hidden = !show;
  winterMoon.hidden = !show;
  winterSky.hidden = !show;
  playButton.hidden = show;
  charmTray.hidden = show;
  sceneTitle.textContent = show ? winterLabel : normalHeading;
  scattered = false;
  blend = 0;
  angle = targetAngle = tilt = targetTilt = 0;
  aim = undefined;
  resetPinch();
}

winterEnter.onclick = () => {
  location.hash = '#winter';
  switchWinter(true);
  startWinterMusic();
};
winterExit.onclick = () => {
  history.replaceState(null,'',location.pathname+location.search);
  switchWinter(false);
  winterEnter.focus();
  startWinterMusic('tree');
};
addEventListener('hashchange',() => switchWinter(location.hash === '#winter'));
switchWinter(location.hash === '#winter');
if(winterScene&&new URLSearchParams(location.search).get('paint')==='1')setWinterPainting(true);
addEventListener('pagehide',stopWinterMusic);
document.addEventListener('visibilitychange',() => {
  if (document.hidden) stopWinterMusic();
  else if (winterAudioAllowed) startWinterMusic(winterScene ? 'winter' : playing ? 'game' : 'tree');
});

const winterPalette = ['#ffe5ad','#fff5d9','#bee8f9','#d4f6e8','#e4d7fc','#edb9d7','#a5ccfa'];
const winterParticles = Array.from({length:2050},(_,index) => {
  const ribbon = index < 360;
  const y = ribbon ? index/360 : Math.pow(Math.random(),.79);
  const theta = ribbon ? y*tau*6 : random(0,tau);
  const radius = (.025+y*.62)*(ribbon ? 1 : random(.42,1.10));
  const spreadAngle = random(0,tau);
  const distance = Math.pow(Math.random(),.64);
  return {
    x:radius*Math.cos(theta),y:y*1.46-.85,z:radius*Math.sin(theta),
    sx:Math.cos(spreadAngle)*distance*.68,sy:Math.sin(spreadAngle)*distance*.67,
    speed:random(.24,1.2),phase:random(0,tau),size:random(.65,2.65),
    color:ribbon && index%3===0 ? '#ffe1a2' : winterPalette[index%winterPalette.length]
  };
});
const skyDust = Array.from({length:185},()=>({x:Math.random(),y:random(.02,.57),phase:random(0,tau),size:random(.55,1.55)}));

function winterBackdrop(time) {
  if (displayedWinterArt) {
    const follow=reduced.matches?1:.28;
    winterViewX+=(winterPanX-winterViewX)*follow;
    winterViewY+=(winterPanY-winterViewY)*follow;
    function imageLayer(art){
      const ratio=art.naturalWidth/art.naturalHeight;
      const scroll=art.src.includes('panorama-scroll');
      const h=Math.max(width*1.14/ratio,height*(scroll ? .67 : .91)*winterZoom/.9);
      const w=h*ratio;
      const x=(width-w)*winterViewX,y=(height-h)*(h>height?winterViewY:.5);
      if(y>0){
        const band=Math.max(1,art.naturalHeight*.12);
        ctx.globalAlpha*=.45;
        ctx.drawImage(art,0,0,art.naturalWidth,band,x,0,w,y+.5);
        ctx.drawImage(art,0,art.naturalHeight-band,art.naturalWidth,band,x,y+h,w,height-y-h);
        ctx.globalAlpha/=.45;
      }
      ctx.drawImage(art,x,y,w,h);
    }
    ctx.save();
    if(previousArt){
      imageLayer(previousArt);
      ctx.globalAlpha=Math.min(1,(time-skyFade)/620);
    }
    imageLayer(displayedWinterArt);ctx.restore();
  }
  const vignette = ctx.createLinearGradient(0,0,0,height);
  vignette.addColorStop(0,'#060b24a8');
  vignette.addColorStop(.45,'#08152c22');
  vignette.addColorStop(.83,'#0a163844');
  vignette.addColorStop(1,'#060b25bb');
  ctx.fillStyle = vignette;
  ctx.fillRect(0,0,width,height);
}

function drawScenery(time){
  if(reduced.matches)return;
  const depth=(.5-winterViewX)*width*.13,t=time*.001;
  ctx.save();ctx.globalCompositeOperation='screen';
  if(['water','moonwater','silk'].includes(ambient)){
    ctx.strokeStyle=ambient==='moonwater'?'#dfc6ff':ambient==='silk'?'#f7e0ac':'#ffe2ac';
    for(let i=0;i<9;i++){
      const x=((i*.177+t*.016)%1)*width+depth, y=height*(.57+i*.038);
      ctx.globalAlpha=(.5+.5*Math.sin(t*1.4+i))*.23;
      ctx.beginPath();ctx.moveTo(x-11,y);ctx.lineTo(x+17+i*3,y);ctx.stroke();
    }
  }else if(ambient==='mist'||ambient==='clouds'){
    for(let i=0;i<3;i++){
      const x=((t*.013+i*.41)%1)*width+depth,y=height*(.64+i*.085),r=Math.min(width*.31,230);
      const cloud=ctx.createRadialGradient(x,y,1,x,y,r);cloud.addColorStop(0,'#ebdafa24');cloud.addColorStop(1,'#ebdafa00');
      ctx.fillStyle=cloud;ctx.save();ctx.translate(x,y);ctx.scale(1,.26);ctx.translate(-x,-y);
      ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
    }
  }else{
    for(let i=0;i<16;i++){
      const drifting=['snow','petals'].includes(ambient);
      const x=((i*.618+(drifting?t*.021:0))%1)*width+depth;
      const y=((i*.381+(drifting?t*.062:0))%1)*height;
      const sway=ambient==='lanterns'?Math.sin(t*1.2+i)*5:0;
      ctx.globalAlpha=.28+.28*Math.sin(t*1.8+i);
      ctx.fillStyle=ambient==='petals'?'#ffc9e7':ambient==='lanterns'?'#ffce71':'#e2eaff';
      ctx.beginPath();ctx.ellipse(x+sway,y,ambient==='petals'?4:1.6,ambient==='lanterns'?3:1.5,t+i,0,tau);ctx.fill();
    }
  }
  ctx.restore();
}

function sparkle(x,y,reach,color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x-reach,y);
  ctx.lineTo(x+reach,y);
  ctx.moveTo(x,y-reach);
  ctx.lineTo(x,y+reach);
  ctx.stroke();
}

function drawWinterShock(time,x,y) {
  if (!winterMotion || winterMotion.intro || reduced.matches) return;
  const {start,to} = winterMotion;
  const progress = Math.max(0,(time-start)/(to ? 570 : 700));
  if (progress >= 1) return;
  const pulse = to ? 1-Math.pow(1-progress,3.1) : 1-progress;
  const reach = Math.max(2,Math.min(width,height)*(.08+pulse*.66));
  ctx.save();
  ctx.globalAlpha = to ? .56*(1-progress) : Math.sin(progress*Math.PI)*.42;
  ctx.strokeStyle = to ? '#daf6ff' : '#ffd7a0';
  ctx.shadowBlur = 17;
  ctx.shadowColor = ctx.strokeStyle;
  ctx.lineWidth = to ? 2.4 : 1.6;
  for (let ring=0;ring<3;ring++) {
    ctx.beginPath();
    ctx.ellipse(x,y,reach*(1+ring*.09),Math.max(2,reach*(.57+ring*.058)),0,0,tau);
    ctx.stroke();
  }
  ctx.restore();
}

function advanceWinterMotion(time) {
  if (!winterMotion) return 0;
  const {from,to,start,intro} = winterMotion;
  const duration = intro ? 1500 : to ? 620 : 680;
  const progress = reduced.matches ? 1 : Math.min(1,Math.max(0,(time-start)/duration));
  const easing = to
    ? 1-Math.pow(1-progress,4)
    : progress*progress*(3-2*progress);
  winterSpread = from+(to-from)*easing;
  if (progress >= 1) {
    winterMotion = undefined;
    return 0;
  }
  return intro ? 0 : to ? Math.sin(progress*Math.PI)*.29 : -Math.sin(progress*Math.PI)*.13;
}

function drawWinterFireworks(time) {
  if (nextWinterRocket && time >= nextWinterRocket) {
    const sources = [[.16,.31],[.82,.31],[.49,.23],[.32,.43],[.69,.43]];
    winterRockets = sources.map(([x,y],index) => ({
      x,y,start:time+index*125,
      sparks:Array.from({length:136},(_,i)=>({
        angle:i*tau/136+random(-.045,.045),
        speed:(i%3===0 ? .62 : i%3===1 ? .87 : 1.02)*random(.9,1.05),
        offset:random(0,72),
        life:random(780,1470),
        seed:random(0,tau),
        bright:i%7===0,
        color:['#fff5ca','#ffd480','#ffb451','#f98b48','#ffe2a4'][i%5]
      }))
    }));
    nextWinterRocket = 0;
    if (musicMode === 'winter') {
      tone(170,55,.64,0,'triangle',.040);
      tone(111,41,.7,.22,'triangle',.032);
      tone(302,128,.36,.34,'triangle',.022);
    }
  }
  if (!winterRockets.length) return;
  const radius = Math.min(width,height)*.41;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const fire of winterRockets) {
    const originX = fire.x*width;
    const originY = fire.y*height;
    for (const spark of fire.sparks) {
      const live = time-fire.start-spark.offset;
      if (live < 0 || live >= spark.life) continue;
      const p = reduced.matches ? .37 : live/1000;
      const tail = Math.max(0,p-(spark.bright ? .13 : .08));
      const vx = Math.cos(spark.angle)*spark.speed*radius;
      const vy = Math.sin(spark.angle)*spark.speed*radius;
      const gravity = radius*.18;
      const ease = value => 1-Math.exp(-value*1.65);
      const x = originX+vx*ease(p);
      const y = originY+vy*ease(p)+gravity*p*p;
      const brightness = Math.pow(1-live/spark.life,.6)*(.68+.32*Math.sin(live*.026+spark.seed)**2);
      ctx.globalAlpha = brightness*Math.max(0,Math.min(1,(height*.73-y)/(height*.14)));
      ctx.strokeStyle = spark.color;
      ctx.lineWidth = spark.bright ? 2.5 : .85;
      ctx.beginPath();
      ctx.moveTo(originX+vx*ease(tail),originY+vy*ease(tail)+gravity*tail*tail);
      ctx.lineTo(x,y);
      ctx.stroke();
      if (spark.bright) {
        ctx.fillStyle = '#fff6cd';
        ctx.fillRect(x-1,y-1,2.4,2.4);
      }
    }
  }
  ctx.restore();
  if (time > winterRockets.at(-1).start+2020) winterRockets = [];
}

function drawWinterMeteor(time) {
  const cycle = (time-winterEnteredAt+10600)%14500;
  const id = currentMeteorCycle(time);
  const visible = !winterRockets.length && cycle <= 2700 && meteorCaught !== id;
  winterMeteor.hidden = !visible;
  if (!visible) return;
  const progress = reduced.matches ? .65 : Math.min(1,cycle/2300);
  const reversed = id%2===0;
  const dx = reversed ? -1 : 1;
  const x = width*(reversed ? .88-.68*progress : .12+.68*progress);
  const y = height*(.12+.16*progress);
  winterMeteor.style.left = x+'px';
  winterMeteor.style.top = y+'px';
  const tx = x-dx*width*.19, ty = y-height*.065;
  ctx.save();
  ctx.globalAlpha = Math.max(.18,Math.sin(Math.PI*progress)*.78);
  const tail = ctx.createLinearGradient(tx,ty,x,y);
  tail.addColorStop(0,'#eabae600');
  tail.addColorStop(.68,'#f2cbe974');
  tail.addColorStop(1,'#ffe8ad');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tx,ty);
  ctx.quadraticCurveTo((tx+x)/2,ty+height*.028,x,y);
  ctx.stroke();
  ctx.shadowColor = '#ffcf90';
  ctx.shadowBlur = 12;
  sparkle(x,y,3.6,'#fff1c2');
  ctx.restore();
}

function drawWinterTreeLights(centerX,centerY,scale,yaw,time,growth) {
  const quiet = reduced.matches;
  const fade = Math.max(0,1-winterSpread*1.8);
  if (fade < .03) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let tier=0;tier<7;tier++) {
    if((7-tier)/8>growth)continue;
    const y = -.70+tier*.199;
    const radius = .061+tier*.078;
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#cdeaff';
    ctx.globalAlpha = fade*(.14+tier*.012);
    ctx.beginPath();
    for (let index=0;index<12;index++) {
      const angle = index*tau/12+yaw;
      const x = Math.cos(angle)*radius;
      const depth = Math.sin(angle)*radius;
      const perspective = 3.5/(3.5-depth);
      ctx.moveTo(centerX+x*scale*.18,centerY+(y-.071)*scale);
      ctx.quadraticCurveTo(centerX+x*scale*.65,centerY+(y-.031)*scale,centerX+x*scale*perspective,centerY+(y+.066+depth*.18)*scale);
    }
    ctx.stroke();
  }

  ctx.shadowColor = '#ffd490';
  ctx.shadowBlur = 11;
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = '#ffde9b';
  ctx.beginPath();
  for (let step=Math.max(0,Math.ceil((1-growth)*150));step<=150;step++) {
    const h = step/150;
    const theta = h*tau*5.3+yaw;
    const r = .026+h*.61;
    const x = centerX+Math.cos(theta)*r*scale;
    const y = centerY+(-.77+h*1.34+Math.sin(theta)*r*.16)*scale;
    if (step===Math.max(0,Math.ceil((1-growth)*150))) ctx.moveTo(x,y);
    else ctx.lineTo(x,y);
  }
  ctx.globalAlpha = fade*.83;
  ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i=0;i<17;i++) {
    const h = .12+i*.051;
    if(1-h>growth)continue;
    const theta = i*2.4+yaw;
    const x = centerX+Math.cos(theta)*(.04+h*.51)*scale;
    const y = centerY+(-.74+h*1.3+Math.sin(theta)*.04)*scale;
    const glow = quiet ? .77 : .73+.21*Math.sin(time*.002+i*1.4);
    ctx.globalAlpha = fade*glow;
    ctx.fillStyle = i%4===0 ? '#e3d7ff' : i%3===0 ? '#ebfaff' : '#ffe6ad';
    ctx.beginPath();
    ctx.arc(x,y,i%4===0 ? 3.6 : 2.6,0,tau);
    ctx.fill();
    if (i%4===0) sparkle(x,y,6,'#fff2cd');
  }
  ctx.restore();
}

function drawWinterConstellation(time) {
  if (constellationTray.hidden || !constellationCount) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f3d7fa';
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = .65;
  const lit = constellationAnchors.filter((_,index)=>constellationButtons[index].hasAttribute('data-lit'));
  if (lit.length>1) {
    ctx.setLineDash([3,8]);
    ctx.beginPath();
    lit.forEach(([x,y],index) => {
      if (index===0) ctx.moveTo(width*x,height*y);
      else ctx.lineTo(width*x,height*y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (let i=starFlashes.length-1;i>=0;i--) {
    const flash = starFlashes[i];
    const progress = (time-flash.start)/640;
    if (progress>1) {
      starFlashes.splice(i,1);
      continue;
    }
    const [x,y] = constellationAnchors[flash.index];
    const reach = reduced.matches ? 22 : 8+Math.max(0,progress)*52;
    ctx.globalAlpha = Math.max(0,(1-progress)*.68);
    ctx.strokeStyle = activeWinterPattern.color;
    ctx.fillStyle = activeWinterPattern.color;
    ctx.lineWidth = 1.4;
    for(let dot=0;dot<10;dot++) {
      const angle = flash.turn+dot*tau/10;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const px = width*x+dx*reach;
      const py = height*y+dy*reach;
      ctx.beginPath();
      if (flash.kind===0) {
        ctx.moveTo(px-dx*9,py-dy*9);
        ctx.lineTo(px,py);
        ctx.stroke();
      } else {
        ctx.arc(px,py,flash.kind===1 ? 2.3 : 3.4,0,tau);
        if (flash.kind===1) ctx.fill();
        else ctx.stroke();
      }
    }
  }
  if (constellationCount===3) {
    const glow = reduced.matches ? 1 : Math.min(1,(time-constellationShownAt)/540);
    const scale = Math.min(width*.62,height*.48);
    const cx=width*.5,cy=height*.43;
    ctx.globalAlpha = Math.max(0,glow*.86);
    ctx.strokeStyle = activeWinterPattern.color;
    ctx.lineWidth = 1.9;
    ctx.shadowColor = activeWinterPattern.color;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    for (const path of activeWinterPattern.paths) {
      for (const [index,[x,y]] of path.entries()) {
        if (index===0) ctx.moveTo(cx+x*scale,cy+y*scale);
        else ctx.lineTo(cx+x*scale,cy+y*scale);
      }
    }
    ctx.stroke();
    for(const path of activeWinterPattern.paths) {
      for(let i=0;i<path.length;i+=2) {
        const [x,y] = path[i];
        sparkle(cx+x*scale,cy+y*scale,3.1,activeWinterPattern.color);
      }
    }
  }
  ctx.restore();
}

function winterTreeSize() {
  return Math.min(height*.43,width*.60)*winterZoom;
}

function isWinterTreeDrag(clientX,clientY) {
  if (!winterScene || scattered) return false;
  const bounds = canvas.getBoundingClientRect();
  const size = winterTreeSize();
  const x = clientX-bounds.left-width*.47;
  const y = clientY-bounds.top-height*.46;
  const span = size*(.24+.42*Math.max(0,(y/Math.max(size,1)+.72)/1.36));
  return y > -size*.98 && y < size*.73 && Math.abs(x) < span;
}

function drawWinterScene(time) {
  if (!width || !height) return;
  ctx.clearRect(0,0,width,height);
  winterBackdrop(time);
  drawScenery(time);
  drawWinterMeteor(time);
  const impulse = advanceWinterMotion(time);
  const blend = winterSpread;
  const quiet = reduced.matches;
  const centerX = width*.47;
  const centerY = height*.46;
  drawWinterShock(time,centerX,centerY);
  const scale = winterTreeSize();
  const yaw = angle+(quiet ? 0 : time*.00012);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  for (const star of skyDust) {
    const shimmer = quiet ? .64 : .57+.43*Math.sin(time*.0016+star.phase);
    ctx.globalAlpha = shimmer*.68;
    ctx.fillStyle = '#c4e2ff';
    ctx.fillRect((star.x+Math.sin(angle)*.025)*width,star.y*height,star.size,star.size);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const growth=winterMagic.growth(time);
  winterMagic.draw(time,centerX,centerY,scale,true);
  drawWinterTreeLights(centerX,centerY,scale,yaw,time,growth);
  const stride=width<700?2:1;
  for (let index=0;index<winterParticles.length;index+=stride) {
    const p=winterParticles[index];
    const reveal=Math.max(0,Math.min(1,(growth-(.66-p.y)/1.51)*14));
    if(!reveal)continue;
    const shimmer = quiet ? .8 : .68+.32*Math.sin(time*.0026*p.speed+p.phase);
    const depth = (p.z*cos-p.x*sin)*(1-blend);
    const perspective = 3.5/(3.5-depth);
    const drift = quiet ? 0 : Math.sin(time*.00051*p.speed+p.phase)*.048*blend;
    const x = centerX+(p.x*cos+p.z*sin)*scale*perspective*(1-blend)+(p.sx+drift)*width*(blend+impulse);
    const cloudY = height*.33+(p.sy+drift*.55)*height*.55;
    const y = (centerY+p.y*scale*perspective)*(1-blend)+cloudY*blend+p.sy*height*.36*impulse;
    const size = p.size*perspective*(1+blend*.23);
    ctx.globalAlpha = shimmer*.37*reveal;
    ctx.fillStyle = p.color;
    ctx.fillRect(x-size,y-size,size*2,size*2);
    ctx.globalAlpha = shimmer*.83*reveal;
    ctx.fillRect(x-size*.42,y-size*.42,size*.84,size*.84);
    if (p.size > 2.59) sparkle(x,y,size*(1.5+blend*.95),p.color);
  }
  ctx.restore();

  if (blend < .96&&growth>=.98) {
    const y = centerY-scale*.88*(1-blend);
    ctx.globalAlpha = 1-blend;
    ctx.save();
    const halo = ctx.createRadialGradient(centerX,y,0,centerX,y,33);
    halo.addColorStop(0,'#fff6cd90');
    halo.addColorStop(.34,'#ffdf8d42');
    halo.addColorStop(1,'#ffdf8d00');
    ctx.fillStyle = halo;
    ctx.fillRect(centerX-33,y-33,66,66);
    ctx.shadowBlur = 21;
    ctx.shadowColor = '#ffe7a0';
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath();
    ctx.arc(centerX,y,5.4,0,tau);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff9e5';
    ctx.beginPath();
    ctx.arc(centerX-1.25,y-1.45,2.6,0,tau);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  drawWinterFireworks(time);
  drawWinterConstellation(time);
  drawWinterPainting(time);
  drawPaintedShowers(time);
  winterMagic.draw(time,centerX,centerY,scale);
}
