import {createStudy,recordWord} from './study.js';

const key='everglow-world-v1';
function read(){
  try{return JSON.parse(localStorage.getItem(key))??{}}
  catch{return {}}
}
const state={lang:'en',level:'beginner',entries:{},...read()};
function save(){
  try{localStorage.setItem(key,JSON.stringify({...read(),study:state.study,entries:state.entries,lang:state.lang,level:state.level}))}
  catch{}
}
const content=document.querySelector('#content');
function line(text,tag='p',container=content){
  const node=document.createElement(tag);
  node.textContent=text;
  container.append(node);
  return node;
}
function button(label,action,container=content){
  const node=line(label,'button',container);
  node.type='button';
  node.onclick=action;
  return node;
}
function actions(){
  const node=line('','div');
  node.className='actions';
  return node;
}
function select(label,value,options,change){
  const field=document.createElement('select');
  line(label,'label').append(field);
  for(const [id,name] of Object.entries(options))field.add(new Option(name,id));
  field.value=value;
  field.onchange=()=>change(field.value);
}
function say(text,language){
  if(!window.speechSynthesis){
    line('当前浏览器无法朗读，可用其他题型继续练习。');return;
  }
  speechSynthesis.cancel();
  const voice=new SpeechSynthesisUtterance(text);
  voice.lang={en:'en-GB',fr:'fr-FR',es:'es-ES',ar:'ar-SA',zh:'zh-CN'}[language];
  voice.rate=.88;
  voice.onerror=event=>{
    if(event.error!=='interrupted'&&event.error!=='canceled')line('当前设备没有可用的朗读语音。');
  };
  speechSynthesis.speak(voice);
}
const study=createStudy({state,save,content,line,button,actions,select,say,duck:()=>{},onWord:(id,correct)=>recordWord(state.entries,id,correct),
  open(title){study.leave();window.speechSynthesis?.cancel();content.replaceChildren();line(title,'h2')},
  close(){study.hub()}
});
addEventListener('pagehide',()=>{study.leave();window.speechSynthesis?.cancel()});
addEventListener('pageshow',event=>{if(event.persisted){study.sync(read());study.hub()}});
study.hub();
