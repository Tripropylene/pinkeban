import './exploration-guide.js';
import {createDiscovery,nearbyIndex} from './discovery.js';
import {frameRate} from './frame-policy.js';
import {loadLibraryWindow} from './library-window.js';
import {createStudy,recordWord} from './study.js';
import {walkingRoute} from './navigation.js';
import {drawAtlas,mapProjection} from './atlas.js';
import {compatibleRenderer,renderer,clamp,TAU} from './render.js';
import {areas,bridges,bridgeSpan,objects,makeArea,makeBridge,makeDistance,makeProps} from './landscape.js';
import {blocked,walkable,floorAt,cameraPosition,clearAbove} from './physics.js';
import {newRegions} from './expansion.js';
import {handControls} from './hand.js';
import {languages,voices,vocabulary,wordIds} from './words.js';

const byId=id=>document.getElementById(id);
const canvas=byId('world'),gpu=byId('gpu'),panel=byId('panel'),content=byId('content'),waypoint=byId('waypoint');
const worldGuide=globalThis.explorationGuide;
const worldLang=new URLSearchParams(location.search).get('lang');
if(worldLang==='en'||worldLang==='ar')document.documentElement.lang=worldLang;
const worldBack=document.querySelector('header a');
worldBack.href=worldGuide.route('#winter');
worldBack.textContent=worldGuide.translate('‹ 冬夜星河','‹ Winter starlight','ليلة شتوية ›');
const worldHome=byId('world-home');
if(worldHome){
  worldHome.href=worldLang==='ar'?'/?lang=ar':'/';
  worldHome.textContent=worldGuide.translate('首页','Home','الرئيسية');
}
const key='everglow-world-v1';
const defaults={x:0,z:7,lang:'en',level:'beginner',quality:'auto',
  camera:'follow',hallOpen:true,prisms:[],entries:{},items:[],visited:['garden'],starPath:[],volume:[.34,.32,.36],decor:false};
let saved={};
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
const state={...defaults,...saved};
if(!Object.hasOwn(vocabulary,state.lang))state.lang='en';
if(!['auto','low','standard','high'].includes(state.quality))state.quality='auto';
let storageAvailable=true;
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{storageAvailable=false}
}
let notifyTimer;
function notify(message){
  byId('notice').textContent=message;
  clearTimeout(notifyTimer);
  notifyTimer=setTimeout(()=>{byId('notice').textContent=''},3400);
}
function availableArea(a){return a.id!=='forgotten'||state.visited.includes('forgotten')}
function passable(x,z){
  return walkable(x,z,availableArea,state.hallOpen,aboard);
}
const extraObjects=[
  {id:'hall-door',name:'开合学院大门',x:0,z:-25.58},
  {id:'east-portal',name:'穿过月纹门',x:-32,z:5.6},
  {id:'west-portal',name:'通过月纹门返回学院',x:249,z:21},
  {id:'eastern-books',name:'翻开藏书阁的单词书',x:188,z:2},
  {id:'east-tea',name:'和茶摊主人说话',x:302,z:13},
  {id:'eastern-lake',name:'在莲花湖放一盏花灯',x:310,z:-54},
  {id:'east-constellation',name:'在观星台画星座',x:246,z:-116},
  {id:'vault',name:'打开月影密室的藏品匣',x:-147,z:-68},
  {id:'garden-prism',name:'拾起花园的虹彩棱镜',x:3.35,z:6.0},
  {id:'library-prism',name:'拾起桥头的虹彩棱镜',x:-21.1,z:3.8},
  {id:'forest-prism',name:'拾起林间的虹彩棱镜',x:-23,z:23},
  {id:'learn-crystal',name:'聆听路边的蓝水晶',x:1.5,z:7.5},
  {id:'learn-desk',name:'坐到图书馆的写作桌前',x:-29.8,z:-.75},
  {id:'learn-window',name:'观察哥特式彩窗',x:-27.7,z:-3.3},
  {id:'learn-bridge',name:'辨认桥梁的结构',x:-13.6,z:0},
  {id:'learn-scroll',name:'打开宫阙廊下的卷轴',x:244,z:19},
  {id:'garden-archive',name:'翻开花园里的航行日志',x:-1.2,z:6.5},
  {id:'imperial-treasure',name:'探索月门地宫',x:181,z:-121},
];
const worldObjects=[...objects,...extraObjects];
const nearbyObjects=nearbyIndex(worldObjects);
const discovery=createDiscovery();
const canInteract=o=>o.id.endsWith('-prism')?!state.prisms.includes(o.id):o.id!=='chest'||state.visited.includes('forgotten');
const realmOf=(x,z)=>x>145&&z>-160&&z<120?'eastern':'everglow';
const regionsById=new Map(areas.map(a=>[a.id,a]));
const bridgeSections=bridges.map(link=>{
  const span=bridgeSpan(link);
  return {link,x:span.x+span.ux*(span.start+span.end)/2,z:span.z+span.uz*(span.start+span.end)/2,length:Math.max(0,span.end-span.start)};
});
const chordsEast={
  palace:[220,261.63,293.66,329.63,392],
  water:[261.63,293.66,392,440,523.25],
  mountain:[196,220,261.63,293.66,392],
};
const hand=handControls(notify);
let handMove=[0,0];
document.addEventListener('visibilitychange',()=>{if(document.hidden){hand.stop();handMove=[0,0]}});
addEventListener('pagehide',()=>hand.stop());
let audio,bus,musicTimer;
let studyDuck=false,speechDuck=false;
function applyVolume(){
  if(!bus||!audio)return;
  bus[0].gain.setTargetAtTime(state.volume[0]*((studyDuck||speechDuck) ? .12 : 1),audio.currentTime,.18);
  bus[1].gain.setTargetAtTime(state.volume[1]*((studyDuck||speechDuck) ? .24 : 1),audio.currentTime,.18);
}
function duckStudy(on){studyDuck=on;applyVolume()}
function startMusic(){
  if(audio?.state!=='running'||musicTimer||document.hidden)return;
  applyVolume();
  music();
  musicTimer=setInterval(music,1950);
}
function enableSound(){
  try{
    if(!audio){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      audio=new Context();
      bus=state.volume.map(value=>{const gain=audio.createGain();gain.gain.value=value;gain.connect(audio.destination);return gain});
    }
    if(audio.state==='running'){startMusic();return}
    void audio.resume().then(startMusic).catch(()=>{});
  }catch{}
}
function stopMusicTimer(){
  if(musicTimer)clearInterval(musicTimer);
  musicTimer=undefined;
}
function tone(note,duration,delay=0,channel=2,strength=.13,type='sine'){
  if(!audio||audio.state!=='running')return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
  o.type=type;o.frequency.value=note;o.connect(g).connect(bus[channel]);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(strength,t+.035);
  g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.start(t);o.stop(t+duration+.02);
}
let bar=0,currentArea='garden';
const chords={garden:[261.63,329.63,392,493.88],academy:[220,261.63,329.63,440],library:[196,246.94,293.66,392],lake:[293.66,369.99,440,554.37],tower:[246.94,293.66,369.99,493.88]};
function music(){
  if(document.hidden||!audio)return;
  const region=regionsById.get(currentArea);
  const kind=region?.kind;
  const chord=region?.realm==='eastern'?
    chordsEast[kind==='lake'||kind==='garden'?'water':kind==='bamboo'||kind==='temple'?'mountain':'palace']:
    chords[currentArea]||chords.garden;
  const dreamy=currentArea==='tower';
  const library=currentArea==='library';
  const palace=region?.realm==='eastern';
  const pattern=bar%2===0?[0,2,1,3]:[1,3,2,0];
  tone(chord[bar%2]*.5,2.5,0,0,.045);
  for(const [i,note] of pattern.entries()){
    const pitch=chord[note]*(dreamy?2:1);
    tone(pitch,library?1.4:1.85,i*.39,0,palace?.062:.052,palace?'triangle':'sine');
    if(i%2===0)tone(pitch*2,.75,i*.39+.02,0,.013);
  }
  if(currentArea==='academy')tone(chord[2],2.55,.13,0,.036,'triangle');
  if(currentArea==='lake')tone(105,1.42,.2,1,.044,'triangle');
  if(currentArea==='garden')tone(1160,.29,.9,1,.017);
  bar++;
}
function chime(){tone(660,.42);tone(988,.65,.11);tone(1318,.72,.23)}
for(const event of ['pointerdown','touchend','click','keydown']){
  document.addEventListener(event,()=>{
    if(!musicTimer)enableSound();
  },{capture:true,passive:true});
}
addEventListener('pagehide',()=>{save();stopMusicTimer()});
addEventListener('pageshow',event=>{if(event.persisted)enableSound()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){save();stopMusicTimer()}
  else enableSound();
});

function button(label,action,container=content){
  const element=document.createElement('button');
  element.type='button';element.textContent=label;element.onclick=action;container.append(element);return element;
}
function actions(){const group=document.createElement('div');group.className='actions';content.append(group);return group}
function line(value,tag='p',container=content){
  const element=document.createElement(tag);element.textContent=value;container.append(element);return element;
}
function open(title){worldGuide.hide();study.leave();stopSpeech();panel.classList.remove('atlas-panel');panel.hidden=false;content.replaceChildren();line(title,'h2');scheduleFrame()}
function close(){study.leave();stopSpeech();panel.hidden=true;wakeFrame()}
byId('close').onclick=close;
function select(label,current,options,change){
  const wrap=line(label,'label'),field=document.createElement('select');wrap.append(field);
  for(const [value,name] of Object.entries(options))field.add(new Option(name,value));
  field.value=current;field.onchange=()=>change(field.value);
}
const learnedIds=()=>Object.keys(state.entries).filter(id=>state.entries[id].due);
const markedIds=()=>Object.keys(state.entries).filter(id=>state.entries[id].star);
function word(id){const [lang,index]=id.split(':');return vocabulary[lang]?.[Number(index)]}
function nextWord(){
  const ids=wordIds(state.lang,state.level);
  return ids.find(id=>state.entries[id]?.due&&state.entries[id].due<=Date.now())||
    ids.find(id=>!state.entries[id]?.due)||ids.reduce((a,b)=>state.entries[a].due<=state.entries[b].due?a:b);
}
let speechVersion=0;
function stopSpeech(){
  speechVersion++;
  window.speechSynthesis?.cancel();
  speechDuck=false;applyVolume();
}
function say(text,lang){
  if(!('speechSynthesis' in window)){notify('这台设备暂不支持发音播放');return}
  stopSpeech();
  const version=speechVersion;
  const phrase=new SpeechSynthesisUtterance(text);
  phrase.lang=voices[lang];phrase.rate=.83;
  const available=speechSynthesis.getVoices();
  const voice=available.find(v=>v.lang.toLowerCase().startsWith(lang));
  if(!voice&&available.length){notify('这台设备尚未安装该语言的发音');return}
  if(voice)phrase.voice=voice;
  speechDuck=true;applyVolume();
  const restore=()=>{if(version===speechVersion){speechDuck=false;applyVolume()}};
  phrase.onend=restore;
  phrase.onerror=()=>{if(version===speechVersion)notify('设备暂时无法播放该语言的发音');restore()};
  speechSynthesis.speak(phrase);
}
function speech(id,sentence=false){say(word(id)[sentence?3:0],id.split(':')[0])}
const study=createStudy({state,save,open,close,select,line,button,actions,say,content,duck:duckStudy,onWord:record});
addEventListener('pagehide',study.leave);
function record(id,correct){
  const {existed,due}=recordWord(state.entries,id,correct);
  save();
  return !existed?'一颗新种子落进了星语花园。':due&&correct?'你的植物长高了一点。':!correct?'这株植物会在稍后再与你见面。':'练习完成。';
}
function wordPage(id=nextWord()){
  const area=regionsById.get(currentArea);
  const libraryName=area?.realm==='eastern'?'藏书阁':'永恒图书馆';
  const item=word(id);
  if(!item)return;
  const [term,sound,meaning,example,collocation,level,source]=item;
  open(libraryName+' · 魔法书页');
  if(level){
    const info=line(level+' · 阅读与写作词汇');
    info.className='muted';
  }
  const heading=line(term,'strong');heading.dir='auto';
  line(sound).dir='auto';line(meaning);line(example).dir='auto';line(collocation).dir='auto';
  if(source){
    const link=document.createElement('a');
    link.href=source;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=level==='C2'?'查 Cambridge Dictionary':'查看 Oxford 5000';
    link.className='word-source';content.append(link);
  }
  const row=actions();
  button('听单词',()=>speech(id),row);
  button('听例句／跟读',()=>speech(id,true),row);
  button(state.entries[id]?.star?'取消收藏':'收藏',()=>{const item=state.entries[id]??={};item.star=!item.star;save();wordPage(id)},row);
  button(state.entries[id]?.due?'复习':'收下种子',()=>{
    if(!state.entries[id]?.due){notify(record(id,true));chime();wordPage(id)}
    else quiz(id,'spell');
  },row);
  button('练习本批新题',()=>study.next(undefined,true),row);
  button('听音辨词',()=>quiz(id,'listen'),row);button('句子排序',()=>quiz(id,'order'),row);button('例句填空',()=>quiz(id,'cloze'),row);
  button('翻页',()=>{const [l,i]=id.split(':');const beginner=wordIds(l,'beginner');const ids=level?wordIds(l,level):beginner.includes(id)?beginner:wordIds(l,'advanced');wordPage(ids[(ids.indexOf(l+':'+i)+1)%ids.length])},row);
}
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f]/g,'').replace(/\s+/g,' ').trim();
function quiz(id,mode){
  const [term,,meaning,example]=word(id);const lang=id.split(':')[0];
  const parts=example.split(' ');
  const bare=s=>clean(s).replace(/[^\p{L}\p{M}]/gu,'');
  const keyWords=term.split(' ').map(bare);
  const firstMatch=parts.findIndex((p,i)=>i>0&&keyWords.some(k=>k.length>2&&bare(p).startsWith(k)));
  const blankIndex=firstMatch>=0?firstMatch:Math.max(0,Math.floor(parts.length/2));
  const missing=parts[blankIndex];
  open({spell:'拼写咒语',listen:'聆听回声',order:'重排魔法句子',cloze:'补全魔法例句'}[mode]);
  let complete=false;
  function answer(valid){
    if(complete)return;
    complete=true;
    const solution=mode==='order'?example:mode==='cloze'?missing:term;
    const feedback=line(valid?'答对了。':'答案是 '+solution);
    notify(record(id,valid));if(valid)chime();
    button('回到书页',()=>wordPage(id),feedback.parentElement);
  }
  if(mode==='spell'||mode==='cloze'){
    if(mode==='cloze'){
      line(parts.map((part,i)=>i===blankIndex?'____':part).join(' ')).dir='auto';
      button('听完整例句',()=>speech(id,true),actions());
    }else line(meaning);
    const form=document.createElement('form');content.append(form);
    const input=document.createElement('input');input.setAttribute('aria-label',mode==='cloze'?'输入缺失的词':'输入单词');input.autocomplete='off';input.dir='auto';form.append(input);
    const check=document.createElement('button');check.textContent='确认';form.append(check);
    form.onsubmit=event=>{
      event.preventDefault();
      if(input.value.trim())answer(mode==='cloze'?bare(input.value)===bare(missing):clean(input.value)===clean(term));
    };
  }else if(mode==='listen'){
    button('播放发音',()=>speech(id),actions());
    const row=actions();
    const picks=[term,...vocabulary[lang].map(w=>w[0]).filter(t=>t!==term).slice(0,2)];
    for(const t of picks.sort((a,b)=>a.localeCompare(b,lang)))button(t,()=>answer(t===term),row).dir='auto';
  }else{
    const display=line('');display.dir='auto';const selected=[];
    const row=actions();
    for(const i of parts.map((_,i)=>i).reverse()){
      const b=button(parts[i],()=>{selected.push(i);b.disabled=true;display.textContent=selected.map(k=>parts[k]).join(' ');if(selected.length===parts.length)answer(display.textContent===example)},row);
      b.dir='auto';
    }
    button('重来',()=>quiz(id,mode),actions());
  }
}
function garden(){
  open('星语花园');
  const learned=learnedIds();
  line(learned.length?'你的种子已种在树旁。完成到期复习后，植物会从幼苗逐步长成星光花。':'翻开魔法书或轻触星语花，种下第一颗种子。');
  for(const id of learned.slice(0,8)){
    const n=state.entries[id];
    button(word(id)[0]+(n.stage>=2?' · 已开花':n.stage===1?' · 成长中':' · 幼苗'),()=>wordPage(id),actions());
  }
}
function adventureLog(){
  open('航行日志');
  line('虹彩航标 · '+state.prisms.length+' / 3');
  line('花园、图书馆桥头和秘密森林各藏着一枚虹彩棱镜。靠近发光的棱镜就可以拾取。');
  const row=actions();
  button('打开地图',map,row);
  button('打开魔法书',journal,row);button('开始学习',()=>study.hub(),row);
  button('虹彩试炼',startTrial,row);
}
function journal(){
  open('魔法书');
  select('学习语言',state.lang,languages,v=>{
    state.lang=v;
    if(v!=='en'&&['B2','C1','C2'].includes(state.level))state.level='advanced';
    save();journal();
  });
  select('难度',state.level,state.lang==='en'?{beginner:'入门',advanced:'场景进阶',B2:'B2 · 实用学术词汇',C1:'C1 · 论证与分析',C2:'C2 · 精确表达'}:{beginner:'入门',advanced:'进阶'},v=>{state.level=v;save();journal()});
  const row=actions();
  button('学习手记',()=>study.hub(),row);const light=line('轻量学习','a',row);light.href='/everglow/study.html';button('翻开书页',()=>wordPage(),row);button('开始虹彩试炼',startTrial,row);button('我的花园',garden,row);
  const due=learnedIds().filter(id=>state.entries[id].due<=Date.now());
  if(due.length)button('复习到期的书页',()=>wordPage(due[0]),row);
  if(markedIds().length){line('收藏的书页');for(const id of markedIds())button(word(id)[0],()=>wordPage(id),actions())}
  if(state.items.length)line('收藏品 · '+state.items.join('、'));
}
function startTrial(){
  const due=wordIds(state.lang,state.level).filter(id=>state.entries[id]?.due<=Date.now());
  const ids=[...new Set([...due,nextWord(),...wordIds(state.lang,state.level).sort(()=>Math.random()-.5)])].slice(0,5);
  let index=0,score=0;
  function round(){
    if(index===ids.length){
      open('试炼完成');
      line('答对 '+score+' / '+ids.length+' 题。');
      button('查看种下的花',garden,actions());
      button('再练一轮',startTrial,actions());
      return;
    }
    open('虹彩试炼 · '+(index+1)+' / '+ids.length);
    const butterfly=document.createElement('div');butterfly.className='scan-butterfly';butterfly.setAttribute('aria-hidden','true');
    butterfly.append(document.createElement('i'),document.createElement('i'));content.append(butterfly);
    const id=ids[index],term=word(id)[0],listen=index%2===1&&'speechSynthesis' in window;
    if(listen){
      line('听发音，选出对应的单词。');
      button('播放发音',()=>speech(id),actions());
    }else line('选出 '+term+' 的中文意思。').dir='auto';
    const row=actions();
    const choices=[id,...wordIds(state.lang,state.level).filter(k=>k!==id&&word(k)[2]!==word(id)[2]).sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);
    let answered=false;
    for(const candidate of choices){
      button(word(candidate)[listen?0:2],()=>{
        if(answered)return;
        answered=true;
        const correct=candidate===id;
        if(correct){score++;chime()}
        line((correct?'答对了 · ':'再记一下 · ')+term+' · '+word(id)[2]).dir='auto';
        const learned=Boolean(state.entries[id]?.due);
        if(correct||learned)notify(record(id,correct));
        for(const choice of row.children)choice.disabled=true;
        button(index===ids.length-1?'查看结果':'下一题',()=>{index++;round()},actions());
      },row).dir='auto';
    }
  }
  round();
}
byId('spectral').onclick=startTrial;
function settings(){
  open('设置');
  select('画质',state.quality,{auto:'自动',low:'省电 · 30 FPS',standard:'平衡 · 45 FPS',high:'极致 · 60 FPS'},v=>{state.quality=v;resetSamples();save();wakeFrame()});
  button('性能监测 '+(stats.hidden?'开启':'关闭'),()=>{stats.hidden=!stats.hidden;settings()},actions());
  select('探索密度',state.discoveryMode??'immersive',{roam:'自由漫游',immersive:'沉浸学习',challenge:'知识挑战'},v=>{state.discoveryMode=v;save()});
  select('视角',state.camera,{follow:'第三人称',overview:'空中观察',close:'近距离'},v=>{state.camera=v;zoom={follow:8.7,overview:17,close:3.1}[v];pitch={follow:.39,overview:.79,close:.22}[v];save()});
  for(const [i,label] of ['音乐','环境音','交互音'].entries()){
    const wrap=line(label,'label'),range=document.createElement('input');
    range.type='range';range.min='0';range.max='1';range.step='.05';range.value=state.volume[i];wrap.append(range);
    range.oninput=()=>{enableSound();state.volume[i]=Number(range.value);if(bus){if(i===2)bus[2].gain.value=state.volume[2];else applyVolume()}save()};
  }
  line('拖动转动视角，双指或滚轮缩放。点地面、用摇杆或 WASD 移动。电脑端按空格跳跃，按 E 互动。');
  button('开启／关闭手势',async()=>{handMove=[0,0];await hand.toggle();handMove=[0,0];if(hand.status()==='开启')worldGuide.complete('gestures')},actions());
  if(engine?.compatible)line('当前使用兼容渲染。');
  line(storageAvailable?'进度保存在当前浏览器。':'当前浏览器阻止了存档。');
}
function map(){
  const realm=realmOf(x,z);
  open(realm==='eastern'?'千年宫阙 · 星图':'秘境魔法学院 · 星图');
  panel.classList.add('atlas-panel');
  const regions=areas.filter(a=>(a.realm??'everglow')===realm&&availableArea(a));
  const mapPoint=mapProjection(regions);
  const atlas=document.createElement('div');atlas.className='atlas';content.append(atlas);
  const mapCanvas=document.createElement('canvas');mapCanvas.setAttribute('aria-hidden','true');atlas.append(mapCanvas);
  drawAtlas(mapCanvas,regions,bridges,state.visited,{x,z},mapPoint);
  const details=line('金色光点是你的位置。点岛屿查看路线。');
  details.className='atlas-details';details.setAttribute('aria-live','polite');
  const row=actions();row.className='actions atlas-actions';
  const points=[];
  for(const area of regions){
    const visited=state.visited.includes(area.id);
    const marker=button(area.name,()=>{
      for(const point of points)point.setAttribute('aria-pressed',String(point===marker));
      row.replaceChildren();
      details.textContent=area.name+(visited?' · 已到访':' · 可探索');
      button('前往 · 自动步行',()=>beginJourney(area,false),row);
      button('飞过去',()=>beginJourney(area,true),row);
    },atlas);
    marker.className='atlas-marker';marker.dataset.visited=String(visited);marker.setAttribute('aria-pressed','false');
    const [mx,mz]=mapPoint(area.x,area.z);
    marker.style.left=mx/620*100+'%';marker.style.top=(mz+29)/680*100+'%';
    points.push(marker);
  }
}
const handlers={map,journal,settings,adventureLog};
for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>handlers[b.dataset.panel]();

let aboard=false,flight=false,yaw=.3,pitch={follow:.39,overview:.79,close:.22}[state.camera]??.39,
  zoom={follow:8.7,overview:17,close:3.1}[state.camera]??8.7,goal=null,jump=0;
let journey;
let x=state.x,z=state.z;
if(!Number.isFinite(x)||!Number.isFinite(z)||!passable(x,z)){x=0;z=7}
let engine,props,distantModel,windowSource,windowMeshes,windowLoading;
let rendered=false;
const chunks=new Map(),bridgeChunks=new Map();
let models,distance;
function setRenderer(next,useGPU){
  engine?.destroy?.();
  engine=next;
  windowMeshes=undefined;
  models??=makeProps();
  distance??=makeDistance();
  chunks.clear();bridgeChunks.clear();
  props=Object.fromEntries(Object.entries(models).map(([name,model])=>[name,engine.upload(model)]));
  distantModel=engine.upload(distance);
  document.querySelector('main').classList.toggle('gpu-active',useGPU);
  gpu.hidden=!useGPU;
  rendered=false;
}
function fallback(){
  setRenderer(compatibleRenderer(canvas),false);
}
try{
  try{setRenderer(renderer(gpu),true)}
  catch{fallback()}
}catch(error){
  console.error(error);
  byId('loading-world').textContent='场景暂时无法加载，仍可打开魔法书或虹彩试炼。';
}
gpu.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(!disposed&&!engine?.compatible){fallback();wakeFrame()}
});
const routeStatus=byId('route-status');
function flightMode(enabled){
  wakeFrame();
  flight=enabled;
  byId('flight').setAttribute('aria-pressed',String(enabled));byId('flight').textContent=enabled?'降落':'飞行';
}
function clearJourney(){
  journey=undefined;goal=null;routeStatus.hidden=true;
}
byId('route-cancel').onclick=clearJourney;
function routeTo(start,end){
  return walkingRoute(start,end,(a,b)=>floorAt(a,b,availableArea),passable);
}
function takeoffPath(point){
  const clear=([a,b])=>passable(a,b)&&[[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]].every(([dx,dz])=>clearAbove(a+dx,b+dz,floorAt(a,b,availableArea)??0,state.hallOpen));
  if(clear(point))return [];
  for(let r=1;r<=13;r++){
    for(let i=0;i<12;i++){
      const candidate=[point[0]+Math.cos(i*TAU/12)*r,point[1]+Math.sin(i*TAU/12)*r];
      if(!clear(candidate))continue;
      const path=routeTo(point,candidate);
      if(path)return path;
    }
  }
  return null;
}
function beginJourney(area,byAir){
  if(!engine){notify('场景正在加载，请稍后再试。');return}
  if(aboard){notify('先离开小船，再选择前往。');return}
  if(!byAir&&flight){notify('先降落，再选择步行。');return}
  const start=[x,z];
  const takeoff=byAir&&!flight?takeoffPath(start):[];
  const landingPath=byAir?takeoffPath(area.entry):[];
  if(!takeoff||!landingPath){notify('附近没有安全的起降点，可以选择步行。');return}
  const landing=landingPath.at(-1)??area.entry;
  const finalWalk=landingPath.length?[...landingPath.slice(0,-1).reverse(),area.entry]:[];
  const path=byAir?takeoff.length?takeoff:[landing]:routeTo(start,area.entry);
  if(!path){notify('这里没有连续的步行路线，可以选择飞过去。');return}
  close();
  const phase=byAir?takeoff.length?'takeoff':'air':'walk';
  flightMode(phase==='air');
  journey={area,phase,path,landing,finalWalk};
  routeStatus.hidden=false;
  byId('route-label').textContent=(phase==='takeoff'?'步行至空地，再飞往':byAir?'飞往':'步行前往')+' · '+area.name;
  chime();
}
const realmDestinations={palace:'imperial-gate',island:'forgotten'};
function travel(a){
  worldGuide.hide();
  const destination=Object.keys(realmDestinations).find(id=>realmDestinations[id]===a.id);
  if(destination){
    worldGuide.discover(destination);
    const main=document.querySelector('main');
    main.classList.remove('world-travel-glow');
    void main.offsetWidth;
    main.classList.add('world-travel-glow');
  }
  [x,z]=a.entry;clearJourney();aboard=false;flightMode(false);
  if(!state.visited.includes(a.id))state.visited.push(a.id);
  state.x=x;state.z=z;save();chime();
}
const pressed=new Set();
const movementKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
const joystick={x:0,z:0};
const stick=byId('stick');
function moveStick(event){
  const b=stick.getBoundingClientRect();
  joystick.x=clamp((event.clientX-b.left-b.width/2)/29,-1,1);
  joystick.z=clamp((event.clientY-b.top-b.height/2)/29,-1,1);
  stick.firstElementChild.style.transform=`translate(${joystick.x*22}px,${joystick.z*22}px)`;wakeFrame();
}
stick.onpointerdown=event=>{stick.setPointerCapture(event.pointerId);moveStick(event)};
stick.onpointermove=event=>{if(stick.hasPointerCapture(event.pointerId))moveStick(event)};
stick.onlostpointercapture=()=>{joystick.x=joystick.z=0;stick.firstElementChild.style.transform=''};
function toggleFlight(){
  if(flight&&(!passable(x,z)||!clearAbove(x,z,0,state.hallOpen))){notify('先飞到空旷的陆地上方，再降落。');return}
  if(!flight&&!clearAbove(x,z,height,state.hallOpen)){notify('先走出屋檐，再起飞。');return}
  clearJourney();flightMode(!flight);aboard=false;
  chime();
}
byId('flight').onclick=toggleFlight;
addEventListener('keydown',event=>{
  if(event.target.matches('input,select,button,textarea')||event.altKey||event.ctrlKey||event.metaKey)return;
  const k=event.key.toLowerCase();pressed.add(k);
  if(movementKeys.includes(k)||k===' '||k==='f')wakeFrame();
  if(k==='e'&&!event.repeat&&near)interact(near);
  if(k==='escape')close();
  if(k==='f'&&!event.repeat)toggleFlight();
  if(k===' '&&!event.repeat&&!flight&&!aboard){event.preventDefault();jump=performance.now()}

});
addEventListener('keyup',event=>pressed.delete(event.key.toLowerCase()));
addEventListener('blur',()=>pressed.clear());
let view;
const fingers=new Map();
let wasDragged=false;
function point(event){
  const b=canvas.getBoundingClientRect();
  return [(event.clientX-b.left)/b.width*2-1,1-(event.clientY-b.top)/b.height*2];
}
canvas.onpointerdown=event=>{
  if(event.button!==0)return;
  if(!fingers.size)wasDragged=false;
  fingers.set(event.pointerId,[event.clientX,event.clientY]);canvas.setPointerCapture(event.pointerId);
};
canvas.onpointermove=event=>{
  const p=fingers.get(event.pointerId);if(!p)return;
  const q=[event.clientX,event.clientY],dx=q[0]-p[0],dy=q[1]-p[1];
  if(fingers.size===2){
    const other=[...fingers.entries()].find(([id])=>id!==event.pointerId)[1];
    zoom=clamp(zoom+(.034*(Math.hypot(p[0]-other[0],p[1]-other[1])-Math.hypot(q[0]-other[0],q[1]-other[1]))),2.2,24);
    wasDragged=true;
  }else if(fingers.size===1){
    yaw-=dx*.009;pitch=clamp(pitch+dy*.006,.15,1.21);
    wasDragged ||= Math.abs(dx)+Math.abs(dy)>2;
  }
  fingers.set(event.pointerId,q);wakeFrame();
};
canvas.onpointerup=event=>{
  if(!wasDragged&&fingers.size===1&&view){
    clearJourney();
    const p=engine.floorPoint(view,...point(event));
    if(p){
      const target=worldObjects.find(o=>Math.hypot(o.x-p[0],o.z-p[1])<1.15&&canInteract(o));
      if(target&&Math.hypot(x-target.x,z-target.z)<4)interact(target);
      else if(Math.hypot(p[0]-29,p[1]+.7)<6.2&&Math.hypot(x-29,z+.7)<13){lakeRipple(p[0],p[1]);if(aboard)goal=p}
      else if(flight||passable(...p))goal=p;
    }
  }
  fingers.delete(event.pointerId);wakeFrame();
};
canvas.onpointercancel=canvas.onlostpointercapture=event=>fingers.delete(event.pointerId);
canvas.onwheel=event=>{event.preventDefault();zoom=clamp(zoom+event.deltaY*.015,2.2,24);wakeFrame()};

let near,lit=true,ripples=[],sparks=[],owlFollows=false,doorGlimmer;
byId('interact').onclick=()=>{if(near)interact(near)};
function lakeRipple(px,pz){ripples.push({x:px,z:pz,time:performance.now()});tone(392,.65,0,2,.1)}
function sparkle(px,pz){
  for(let i=0;i<30;i++)sparks.push({x:px,z:pz,a:i*2.39996,time:performance.now()});
  if(sparks.length>160)sparks.splice(0,sparks.length-160);
  chime();
}
function constellation(){
  open('星空天文塔');
  line('按住星点拖出自己的星座。');
  const pad=document.createElement('canvas');pad.id='stars-pad';pad.width=600;pad.height=220;content.append(pad);
  const ctx=pad.getContext('2d');
  const stars=state.starPath.length===5?state.starPath:[[.16,.65],[.32,.33],[.43,.54],[.61,.28],[.81,.64]];
  function draw(){
    ctx.clearRect(0,0,600,220);ctx.beginPath();
    for(const [i,[u,v]] of stars.entries()){if(i)ctx.lineTo(u*600,v*220);else ctx.moveTo(u*600,v*220)}
    ctx.strokeStyle='#b9a5ee';ctx.lineWidth=2;ctx.stroke();
    for(const [u,v] of stars){ctx.beginPath();ctx.arc(u*600,v*220,6,0,TAU);ctx.fillStyle='#ffe09a';ctx.fill()}
  }
  let held=-1;
  function coords(e){const b=pad.getBoundingClientRect();return [clamp((e.clientX-b.left)/b.width,.03,.97),clamp((e.clientY-b.top)/b.height,.06,.94)]}
  pad.onpointerdown=e=>{const [u,v]=coords(e);held=stars.findIndex(([a,b])=>Math.hypot(u-a,v-b)<.095);if(held>=0)pad.setPointerCapture(e.pointerId)};
  pad.onpointermove=e=>{if(held>=0){stars[held]=coords(e);draw()}};
  pad.onlostpointercapture=()=>{held=-1;state.starPath=stars;save()};
  draw();
  const controls=actions();
  button('听一段星空语言挑战',()=>study.next(),controls);
  button('点亮星图',()=>{const nearby=realmOf(x,z)==='eastern'?[246,-116]:[23,-31];sparkle(...nearby);close()},controls);
  button('去冬夜星河画流星雨',()=>{location.href='/christmas-tree?paint=1#winter'},controls);
}
const worldClues={
  'east-portal':'palace','west-portal':'return-academy',portal:'island',
  'hall-door':'academy-hall',vault:'vault','imperial-treasure':'imperial-treasure',
  'east-constellation':'east-constellation','eastern-lake':'lotus-lantern',
  'east-tea':'tea','garden-archive':'archive','garden-prism':'garden-prism',
  'forest-prism':'forest-prism','library-prism':'library-prism',book:'spellbook',chest:'treasure',
  forest:'forest',village:'cloud-chime',owl:'owl',boat:'boat',
};
function interact(o){
  worldGuide.hide();
  if(worldClues[o.id]&&o.id!=='portal'&&o.id!=='east-portal')worldGuide.complete(worldClues[o.id]);
  wakeFrame();
  enableSound();
  if(o.id==='learn-crystal'){study.next('listening');return}
  if(o.id==='learn-desk'){study.next('writing');return}
  if(o.id==='learn-window'||o.id==='learn-bridge'){study.next('architecture');return}
  if(o.id==='learn-scroll'){study.hub('宫阙卷轴 · 学习手记');return}
  if(o.id.endsWith('-prism')){
    if(!state.prisms.includes(o.id))state.prisms.push(o.id);
    if(state.prisms.length===3&&!state.items.includes('虹彩航标'))state.items.push('虹彩航标');
    save();sparkle(o.x,o.z);
    notify(state.prisms.length===3?'三枚棱镜已集齐 · 获得虹彩航标':'找到虹彩棱镜 · '+state.prisms.length+' / 3');
    return;
  }
  if(o.id==='garden-archive'){adventureLog();return}
  if(o.id==='hall-door'){
    if(state.hallOpen&&Math.abs(x)<1.85&&Math.abs(z+25.63)<.46){notify('先走出门廊，再关门。');return}
    state.hallOpen=!state.hallOpen;save();chime();notify(state.hallOpen?'大厅的门打开了。':'大厅的门关上了。');
  }
  if(o.id==='east-portal')travel(regionsById.get('imperial-gate'));
  if(o.id==='west-portal')travel(regionsById.get('library'));
  if(o.id==='east-tea'){open('长安茶摊');line('茶摊主人添了一盏春茶。坐片刻，再走也不迟。');tone(440,.72);tone(587,.84,.26);button('和茶摊主人练对话',()=>study.next('dialogue'),actions())}
  if(o.id==='east-constellation')constellation();
  if(o.id==='eastern-lake'){dayLantern={x:o.x,z:o.z,time:performance.now()};chime()}
  if(o.id==='vault'||o.id==='imperial-treasure'){
    const reward=o.id==='vault'?'月影徽章':'金纹瓦当';
    if(!state.items.includes(reward))state.items.push(reward);
    save();sparkle(o.x,o.z);notify('收进图鉴 · '+reward);
  }
  if(o.id==='flower'||o.id==='book'||o.id==='eastern-books'){
    wordPage();chime();
    button(o.id==='flower'?'植物词汇':'打开分级读本',()=>study.next(o.id==='flower'?'nature':'reading'),actions());
    if(o.id!=='flower')button('用魔法书练语法',()=>study.next('grammar'),actions());
  }
  if(o.id==='plant')garden();
  if(o.id==='tree'){sparkle(o.x,o.z);study.next('nature')}
  if(o.id==='owl'){
    const letters=['月光落在湖面时，去听听水在说什么。','花园记得你种下的每一颗种子。','有些门在你读过几页书后才会现身。'];
    owlFollows=true;open('猫头鹰来信');line(letters[new Date().getDate()%letters.length]);chime();button('朗读并练口语',()=>study.next('speech'),actions());
  }
  if(o.id==='candle'){lit=!lit;notify(lit?'大厅的烛火亮了。':'大厅的烛火熄了。');tone(440,.36)}
  if(o.id==='lake')lakeRipple(26,1);
  if(o.id==='boat'){aboard=!aboard;flight=false;byId('flight').setAttribute('aria-pressed','false');byId('flight').textContent='飞行';[x,z]=aboard?[26,3]:[24,5];goal=null;chime();notify(aboard?'小船已出发。点水面划过去。':'回到湖岸。')}
  if(o.id==='stars')constellation();
  if(o.id==='house'){
    open('私人小屋');line(state.decor?'桌上的星光花陪着你。':'你可以把种出的第一株植物放到桌上。');
    if(learnedIds().length)button(state.decor?'收起星光花':'放一株星光花',()=>{state.decor=!state.decor;save();interact(o)},actions());
  }
  if(o.id==='greenhouse'){
    open('魔法温室');
    line('温室保存着你在书页里发现的植物。浇水会留下水珠，到期复习会让它继续生长。');
    button('浇水',()=>{sparkle(o.x,o.z);notify('水珠沾在了叶片上。');close()},actions());
    if(learnedIds().length)button('查看我的植物',garden,actions());
    button('学习植物词汇',()=>study.next('nature'),actions());
  }
  if(o.id==='forest'){
    const day=new Date().getDate(),item=day%2?'月露蘑菇':'蓝蝶翅纹';
    open('秘密森林');line(day%2?'发光蘑菇旁留下了一串小小的足迹。':'一只蓝蝶落下，照亮了树根旁的印记。');
    if(!state.items.includes(item))button('收进图鉴',()=>{state.items.push(item);save();sparkle(o.x,o.z);close()},actions());
  }
  if(o.id==='village'){
    tone(196,2.5,0,2,.22,'triangle');tone(392,1.9,.25,2,.11);sparkle(o.x,o.z);
    notify('钟声传过云端，花瓣从屋顶飘下来。');
  }
  if(o.id==='portal'){
    if(learnedIds().length<2){sparkle(o.x,o.z);notify(worldGuide.translate('门上的星光还在等两段故事。','The doorway is still waiting for two stories.','ما زال الباب ينتظر حكايتين.'));return}
    travel(areas.find(a=>a.id==='forgotten'));
  }
  if(o.id==='chest'){
    const items=['月石书签','紫藤玻璃珠','星纹船票','旧银羽'];
    const item=items[(new Date().getDate()+learnedIds().length)%items.length];
    if(!state.items.includes(item))state.items.push(item);
    save();chime();notify('宝箱里有一件收藏品 · '+item);study.next();
  }
}
let last=0,lastSaved=0,height=0,walking=0;
const weatherOffset=new Date().getDate()*13;
let cameraDistance=9, dayLantern;
function npcLocation(region,time){
  const theta=time*.19+region.x*.12;
  const x=region.x+Math.sin(theta)*2.1,z=region.z+10+Math.cos(theta)*2.8;
  return passable(x,z)?[x,z]:[region.x+2.8,region.z+11];
}
function paint(now){
  const dt=Math.min(.12,last?(now-last)/1000:.016);last=now;
  pendingGeometry=false;
  handMove=hand.sample(now)??handMove;
  const moveX=(pressed.has('d')||pressed.has('arrowright')?1:0)-(pressed.has('a')||pressed.has('arrowleft')?1:0)+joystick.x+handMove[0];
  const moveZ=(pressed.has('s')||pressed.has('arrowdown')?1:0)-(pressed.has('w')||pressed.has('arrowup')?1:0)+joystick.z+handMove[1];
  let dx=moveX*Math.cos(yaw)+moveZ*Math.sin(yaw),dz=-moveX*Math.sin(yaw)+moveZ*Math.cos(yaw);
  if(dx||dz)clearJourney();
  else if(journey){
    const next=journey.path[0];
    const remaining=Math.hypot(next[0]-x,next[1]-z);
    if(remaining<.22){
      journey.path.shift();
      if(!journey.path.length){
        const {area,phase,landing,finalWalk}=journey;
        if(phase==='takeoff'){
          journey.phase='air';journey.path=[landing];flightMode(true);
          byId('route-label').textContent='飞往 · '+area.name;
        }else if(phase==='air'&&finalWalk.length&&passable(x,z)){
          flightMode(false);journey.phase='walk';journey.path=finalWalk;
          byId('route-label').textContent='已降落，步行前往 · '+area.name;
        }else{
          if(phase==='air'&&passable(x,z))flightMode(false);
          clearJourney();notify('已抵达 · '+area.name);chime();
        }
      }
    }else if(journey.phase!=='air'||height>=21.8){
      dx=next[0]-x;dz=next[1]-z;
    }
  }
  else if(goal){dx=goal[0]-x;dz=goal[1]-z;if(Math.hypot(dx,dz)<.16){goal=null;dx=dz=0}}
  const previousX=x,previousZ=z;
  let moved=false;
  const mag=Math.hypot(dx,dz);
  if(mag){
    const speed=flight?(journey?23:18):aboard?3.5:journey?8.3:6.1;
    const distance=journey?Math.min(dt*speed,mag):dt*speed;
    const steps=Math.max(1,Math.ceil(distance/.13));
    const step=distance/steps;
    const allowed=(a,b)=>{
      const east=realmOf(x,z)==='eastern';
      if(east?a<144||a>356||b<-155||b>114:a<-173||a>68||b<-105||b>82)return false;
      if(flight)return !blocked(a,b,height,.27,state.hallOpen);
      if(!passable(a,b))return false;
      const ground=floorAt(x,z,availableArea),next=floorAt(a,b,availableArea);
      return aboard||next===undefined||ground===undefined||next-ground<.45;
    };
    for(let i=0;i<steps;i++){
      const nextX=x+step*dx/mag,nextZ=z+step*dz/mag;
      if(dx&&allowed(nextX,z)){x=nextX;moved=true}
      if(dz&&allowed(x,nextZ)){z=nextZ;moved=true}
    }
    if(!moved){if(journey)notify('前方通行受阻，已停下。');clearJourney()}
  }
  const jumpTime=jump?Math.max(0,1-(now-jump)/690):0;
  if(!jumpTime)jump=0;
  const jumpHeight=Math.sin(jumpTime*Math.PI)*1.18;
  const ground=aboard?0:floorAt(x,z,availableArea)??0;
  height=flight?height+(24-height)*Math.min(1,dt*3):ground;
  walking=moved?walking+dt*11:0;
  const current=areas.find(a=>availableArea(a)&&Math.hypot(x-a.x,z-a.z)<a.r);
  if(current){
    if(currentArea!==current.id){currentArea=current.id;byId('location').textContent=current.name}
    document.querySelector('main').classList.toggle('eastern',current.realm==='eastern');
    if(!state.visited.includes(current.id))state.visited.push(current.id);
  }
  if(now-lastSaved>1400&&!aboard&&!flight&&(x!==state.x||z!==state.z)&&passable(x,z)){lastSaved=now;state.x=x;state.z=z;save()}
  const reach=flight?0:aboard?6:3.1;
  near=aboard?{id:'boat',name:'回到湖岸'}:nearbyObjects(x,z).filter(o=>canInteract(o)&&Math.hypot(o.x-x,o.z-z)<reach)
    .sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];
  if(moved){
    const bridge=!current&&!flight&&bridgeSections.find(section=>Math.hypot(section.x-x,section.z-z)<section.length*.45);
    const landmark=near&&!aboard?{
      id:near.id,label:near.name,
      topics:/door|portal|bridge|window/.test(near.id)?['architecture','writing']:
        /owl|fox|tea|npc/.test(near.id)?['dialogue','speech']:
        /tree|flower|lake/.test(near.id)?['nature','words']:['reading','culture'],
    }:undefined;
    const resident=current&&!flight?npcLocation(current,now*.001):undefined;
    const conversation=resident&&Math.hypot(resident[0]-x,resident[1]-z)<3.1?
      {id:'resident:'+current.id,label:'和旅人聊一聊',topics:['dialogue','speech']}:undefined;
    const event=discovery.step({now,dt,distance:Math.hypot(x-previousX,z-previousZ),region:current,
      object:landmark??conversation,bridge:bridge?{id:'bridge:'+bridge.x+':'+bridge.z,label:'桥上的翻译挑战',topics:['writing','architecture']}:undefined,mode:state.discoveryMode});
    if(event){chime();study.discover(event);return}
  }
  waypoint.hidden=!near||!panel.hidden;
  if(near&&byId('interact').textContent!==near.name)byId('interact').textContent=near.name;
  const desired=[x+Math.sin(yaw)*zoom*Math.cos(pitch),height+1.2+Math.sin(pitch)*zoom,z+Math.cos(yaw)*zoom*Math.cos(pitch)];
  const target=[x,height+.9,z];
  if(journey?.phase==='air'&&height>8)desired[1]+=2;
  const camera=cameraPosition(target,desired,cameraDistance,dt,state.hallOpen);
  cameraDistance=camera.distance;
  const time=now*.001,eastern=realmOf(x,z)==='eastern';
  view=engine.frame(camera.eye,target,time,effectiveQuality());
  engine.draw(distantModel,eastern?246:0,0,eastern?-18:0);
  const distanceLimit=engine.compatible?28:effectiveQuality()==='low'?41:effectiveQuality()==='high'?76:56;
  const visibleBridges=new Set();
  for(const {link,x:bx,z:bz,length} of bridgeSections){
    if(length<=0||Math.hypot(x-bx,z-bz)>distanceLimit+length*.55)continue;
    visibleBridges.add(link);
    if(!bridgeChunks.has(link))bridgeChunks.set(link,engine.upload(makeBridge(link)));
    engine.draw(bridgeChunks.get(link));
  }
  for(const [link,model] of bridgeChunks){
    if(!visibleBridges.has(link)&&bridgeChunks.size>10){engine.dispose?.(model);bridgeChunks.delete(link)}
  }
  const nearby=areas.filter(a=>availableArea(a)&&Math.hypot(x-a.x,z-a.z)<distanceLimit+a.r)
    .sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z));
  let loaded=0;
  for(const a of nearby){
    if(!chunks.has(a.id)){
      if(loaded>=1){pendingGeometry=true;continue;}
      chunks.set(a.id,engine.upload(makeArea(a)));loaded++;
    }
    engine.draw(chunks.get(a.id));
    if(a.kind&&Math.hypot(x-a.x,z-a.z)<32){
      const [nx,nz]=npcLocation(a,time);
      if(Math.hypot(x-nx,z-nz)>.66)engine.draw(eastern?props.scholar:props.avatar,nx,.033+Math.abs(Math.sin(time*4))*.032,nz);
    }
  }
  for(const [id,model] of chunks){
    if(!nearby.some(a=>a.id===id)&&chunks.size>8){engine.dispose?.(model);chunks.delete(id)}
  }
  for(const o of extraObjects){
    if(!o.id.endsWith('-prism')||!canInteract(o)||Math.hypot(x-o.x,z-o.z)>26)continue;
    const lift=.72+Math.sin(time*2.3)*.17;
    engine.draw(props.spark,o.x,lift,o.z);engine.draw(props.spark,o.x+.22,lift+.24,o.z+.16);
  }
  const windowDistance=Math.hypot(x+27.7,z+4.48);
  if(!eastern&&windowDistance<18){
    if(!windowSource&&!windowLoading)windowLoading=loadLibraryWindow().then(models=>{windowSource=models;wakeFrame()}).catch(console.error);
    if(windowSource){
      windowMeshes??=Object.fromEntries(Object.entries(windowSource).map(([level,model])=>[level,engine.upload(model)]));
      const highDetail=windowDistance<9&&effectiveQuality()!=='low';
      engine.draw(windowMeshes[highDetail?'near':'far'],-27.7,.085,-4.48);
    }
  }
  if(!state.hallOpen)engine.draw(props.door,0,0,-25.65);
  if(!eastern&&Math.hypot(x-1.5,z-7.5)<25)engine.draw(props.spark,1.5,.65+Math.sin(time*2)*.13,7.5);
  engine.draw(props.portal,-32,0,5.6);engine.draw(props.portal,249,0,21);
  if(doorGlimmer){
    const progress=(now-doorGlimmer.start)/1700;
    if(progress>=1)doorGlimmer=undefined;
    else engine.draw(props.spark,doorGlimmer.x,.9+progress*.55,doorGlimmer.z);
  }
  if(!flight&&!aboard)engine.draw(props.shadow,x,ground+.012,z);
  if(dayLantern){
    const age=(now-dayLantern.time)/1000;
    if(age<8)engine.draw(props.spark,dayLantern.x+age*.62,.14+age*.3,dayLantern.z-age*.42);
    else dayLantern=undefined;
  }
  if(aboard)engine.draw(props.boat,x,0,z);else engine.draw(props.boat,24,.035,5);
  engine.draw(eastern?props.scholar:props.avatar,x,height+jumpHeight+(aboard?.21:0)+Math.abs(Math.sin(walking))*.075,z);
  for(const i of [-1,1])engine.draw(props.boot,x+i*.14,height+jumpHeight,z+i*Math.sin(walking)*.13);
  engine.draw(props.floatBook,-27,1.43+.18*Math.sin(time*1.8),-1.6);
  const companion=owlFollows&&!blocked(x-.8,z+1.05,height+.62,.3,state.hallOpen);
  engine.draw(props.owl,companion?x-.8:4,companion?height+.62+Math.sin(time*3)*.12:1.08,companion?z+1.05:-3);
  if(lit)for(const a of [-1,1])engine.draw(props.spark,a*2.6,2.5+Math.sin(time+a)*.12,-30);
  for(const [i,id] of learnedIds().slice(0,12).entries()){
    const prop=state.entries[id].stage>=2?props.bloom:props.seedling;
    engine.draw(prop,-4+(i%5)*.54,0,-2.6-Math.floor(i/5)*.56);
  }
  if(state.decor)engine.draw(props.bloom,-24,1.28,-29);
  ripples=ripples.filter(p=>now-p.time<1250);
  for(const p of ripples)for(let i=0;i<3;i++)engine.draw(props.ripple,p.x,Math.max(0,(now-p.time-i*210)*.00018),p.z);
  sparks=sparks.filter(p=>now-p.time<1800);
  for(const p of sparks){
    const t=(now-p.time)/1800;
    engine.draw(props.spark,p.x+t*Math.sin(p.a)*3.2,1.5+Math.sin(Math.PI*t)*4,z+(p.z-z)+t*Math.cos(p.a)*3.2);
  }
  const weather=Math.floor((time+weatherOffset)/63)%4;
  if(!reducedMotion.matches&&weather!==0){
    const count=effectiveQuality()==='low'?12:28;
    for(let i=0;i<count;i++){
      const drift=(time*(weather===3?1.7:.42)+i*.81)%9;
      const px=x+Math.sin(i*2.39)*9+Math.cos(drift*.7+i)*.7;
      const pz=z+Math.cos(i*1.75)*8;
      engine.draw(props.spark,px,weather===3?2+drift:9-drift,pz);
    }
  }
  engine.finish?.();
  if(!rendered){
    if(engine.healthy&&!engine.healthy()){fallback();return}
    rendered=true;byId('loading-world').hidden=true;
  }
}
const stats=byId('performance');
const presets=['low','standard','high'];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
let automatic=mobile?0:1;
let frameRequest=0,frameTimer=0,lastDraw=0,disposed=false,invalidated=true,pendingGeometry=false;
let inputUntil=0,lastPaintCost=0,wasActive=false;
let sampleStart=0,frames=0,cpuTotal=0,lastAdjustment=0,idealDraw=0;
let measure={fps:0,ms:0,cpu:0};
function effectiveQuality(){return state.quality==='auto'?presets[automatic]:state.quality}
function resetSamples(){sampleStart=performance.now();frames=0;cpuTotal=0;last=0;idealDraw=0}
function cancelFrame(){
  cancelAnimationFrame(frameRequest);clearTimeout(frameTimer);
  frameRequest=0;frameTimer=0;
}
function activity(){
  const active=Boolean(journey||goal||jump||joystick.x||joystick.z||handMove[0]||handMove[1]||movementKeys.some(key=>pressed.has(key))||
    (flight&&height<23.95)||performance.now()<inputUntil);
  const effects=Boolean(sparks.length||ripples.length||dayLantern||doorGlimmer||hand.status()!=='关闭');
  return {active,effects};
}
function wakeFrame(){
  invalidated=true;
  inputUntil=performance.now()+220;
  if(frameTimer){clearTimeout(frameTimer);frameTimer=0;idealDraw=0}
  scheduleFrame();
}
function updateStats(){
  if(stats.hidden)return;
  const counters=engine?.metrics?.()??{draws:0,triangles:0,models:0};
  const resources=performance.getEntriesByType('resource');
  const bytes=resources.reduce((total,entry)=>total+entry.transferSize,0);
  stats.textContent=[
    measure.fps+' FPS · '+measure.ms+' ms/帧（含帧间等待）',
    '绘制 '+counters.draws+' · 三角面 '+counters.triangles,
    '模型 '+counters.models+' · 纹理 0 · 已传输 '+Math.round(bytes/1024)+' KiB',
    '区域 '+(currentArea??'入口')+' · 区块 '+chunks.size+' · 桥段 '+bridgeChunks.size,
    '画质 '+(state.quality==='auto'?'自动 / ':'')+({low:'省电',standard:'平衡',high:'极致'}[effectiveQuality()]??'平衡'),
    '渲染 '+(document.hidden||!panel.hidden?'暂停':engine?.compatible?'Canvas 兼容':'WebGL')+' · 手势 '+hand.status(),
    '调度 '+(document.hidden||!panel.hidden?'暂停':activity().active?'操作中':reducedMotion.matches&&!activity().effects?'按需':'静止低频')+' · 绘制 CPU '+measure.cpu+' ms/帧'
  ].join('\n');
}
function scheduleFrame(){
  if(!engine||disposed||document.hidden||!panel.hidden){
    cancelFrame();
    resetSamples();
    updateStats();
    return;
  }
  if(frameRequest||frameTimer)return;
  const {active,effects}=activity();
  const target=frameRate({quality:effectiveQuality(),compatible:engine.compatible,active,effects,reduced:reducedMotion.matches});
  if(!target&&!invalidated&&!pendingGeometry){resetSamples();updateStats();return;}
  if(active!==wasActive){resetSamples();wasActive=active;}
  const rate=target||30;

  // Use the preceding display tick, and avoid adding a full display interval at each frame.
  const interval=1000/rate;
  idealDraw=idealDraw?Math.max(idealDraw+interval,lastDraw+2):performance.now();
  // Slow software rasterization needs idle time between frames as well.
  const idleBudget=!active&&engine.compatible?lastDraw+lastPaintCost*2.25:0;
  const delay=Math.max(0,Math.max(idealDraw,idleBudget)-performance.now()-3);
  const request=()=>{frameTimer=0;frameRequest=requestAnimationFrame(renderFrame)};
  if(delay>1)frameTimer=setTimeout(request,delay);else request();
}
function renderFrame(now){
  frameRequest=0;
  if(disposed||document.hidden||!panel.hidden)return;
  const start=performance.now();
  invalidated=false;
  try{paint(now)}
  catch(error){
    if(engine&&!engine.compatible){fallback();scheduleFrame();return}
    console.error(error);
    byId('loading-world').hidden=false;
    byId('loading-world').textContent='场景暂时无法加载，仍可打开魔法书或虹彩试炼。';
    return;
  }
  lastDraw=now;
  if(!sampleStart)sampleStart=now;
  lastPaintCost=performance.now()-start;
  frames++;cpuTotal+=lastPaintCost;
  const elapsed=now-sampleStart;
  if(elapsed>=2500){
    const fps=1000*frames/elapsed, cost=cpuTotal/frames;
    if(frames>1)measure={fps:Math.round(fps),ms:(elapsed/frames).toFixed(1),cpu:cost.toFixed(1)};
    if(state.quality==='auto'&&activity().active&&!engine.compatible&&now-lastAdjustment>=10000){
      const slow=fps<[22,30,45][automatic]||cost>[25,17,14][automatic];
      const fast=fps>[25,37,55][automatic]&&cost<[8,7,6][automatic];
      const next=Math.min(mobile?1:2,Math.max(0,automatic+(slow?-1:fast?1:0)));
      if(next!==automatic){automatic=next;lastAdjustment=now}
    }
    sampleStart=now;frames=0;cpuTotal=0;
    updateStats();
  }
  scheduleFrame();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pressed.clear();joystick.x=joystick.z=0;scheduleFrame()}
  else wakeFrame();
});
addEventListener('resize',wakeFrame);
reducedMotion.addEventListener('change',wakeFrame);
addEventListener('pagehide',event=>{
  cancelFrame();resetSamples();
  if(event.persisted)return;
  disposed=true;engine?.destroy?.(true);chunks.clear();bridgeChunks.clear();
  engine=props=distantModel=windowMeshes=windowSource=models=distance=undefined;
});
addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  try{study.sync(JSON.parse(localStorage.getItem(key))??{})}catch{}
  wakeFrame();
});
worldGuide.mount(byId('world-exploration-stars'),id=>{
  if(id==='everglow'){
    travel(regionsById.get('garden'));
    wakeFrame();return true;
  }
  if(Object.hasOwn(realmDestinations,id)){
    travel(regionsById.get(realmDestinations[id]));
    wakeFrame();return true;
  }
  return false;
});
worldGuide.discover('everglow');
if(state.visited.includes('imperial-gate')||realmOf(x,z)==='eastern')worldGuide.discover('palace');
if(state.visited.includes('forgotten'))worldGuide.discover('island');
const revisit=new URLSearchParams(location.search).get('return');
if(Object.hasOwn(realmDestinations,revisit)&&worldGuide.seen(revisit))travel(regionsById.get(realmDestinations[revisit]));
worldGuide.schedule(()=>{
  const clue=near&&worldClues[near.id];
  if(clue)return [{id:clue,target:byId('interact'),container:byId('world-exploration-line'),mystery:true}];
  if(reducedMotion.matches||flight)return [];
  const door=nearbyObjects(x,z).find(o=>['east-portal','west-portal','portal','hall-door'].includes(o.id)&&
    Math.hypot(o.x-x,o.z-z)<12&&worldGuide.eligible(worldClues[o.id]));
  if(!door)return [];
  return [{id:worldClues[door.id],target:canvas,glow:false,container:byId('world-exploration-line'),mystery:true,onShow:()=>{
    doorGlimmer={x:door.x,z:door.z,start:performance.now()};
    wakeFrame();
  }}];
},()=>!panel.hidden||activity().active||hand.status()!=='关闭',8000);
scheduleFrame();

// Request entry music immediately; a trusted gesture retries if the browser blocks it.
enableSound();
