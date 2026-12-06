const levels={A1:'A1 · 入门',A2:'A2 · 基础',B1:'B1 · 中级',B2:'B2 · 中高级',C1:'C1 · 高级',C2:'C2 · 熟练'};
const typeNames={choice:'选择题',text:'输入作答',open:'开放练习 · 自评',match:'词义配对'};
const schedule=[0,1,3,7,14,30];
const languages={en:'英语',fr:'法语',es:'西班牙语',ar:'阿拉伯语',zh:'综合知识'};
const requests=new Map();
const cacheLimit=18;
function load(name){
 if(!requests.has(name))requests.set(name,fetch('/everglow/'+name).then(response=>{
   if(!response.ok)throw new Error('题库暂不可用');
   return response.json();
 }).catch(error=>{requests.delete(name);throw error}));
 const pending=requests.get(name);
 requests.delete(name);requests.set(name,pending);
 if(requests.size>cacheLimit)requests.delete(requests.keys().next().value);
 return pending;
}
export function normalizeAnswer(value,lang){
 let result=value.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'");
 if(lang==='ar')result=result.replace(/[\u064b-\u065f\u0670\u0640]/g,'');
 return result.replace(/[.,!?¿¡؟،؛;。！？，：:]/g,'').replace(/\s+/g,' ').trim();
}
export function evaluateAnswer(question,value){
 return question.answers.some(a=>normalizeAnswer(a,question.lang)===normalizeAnswer(value,question.lang));
}
export function recordStudy(result,id,value,correct,now=Date.now()){
 const previous=result[id]??{};
 const streak=correct===null?(previous.streak??0):correct?(previous.streak??0)+1:0;
 const days=schedule[Math.min(streak,schedule.length-1)];
 result[id]={attempts:(previous.attempts??0)+1,correct,streak,value,at:now,due:correct===null?null:now+(correct?days*86400000:600000)};
}
export function recordWord(entries,id,correct,now=Date.now()){
 const record=entries[id]??={};
 const existed=Boolean(record.due);
 const due=!existed||record.due<=now;
 if(!correct){record.stage=0;record.due=now+600000}
 else if(due){
   record.stage=existed?Math.min((record.stage??0)+1,4):0;
   record.due=now+schedule[record.stage+1]*86400000;
 }
 return {existed,due};
}
export function pickStudy(bank,records,recent=[],now=Date.now(),random=Math.random){
 const unseen=bank.filter(q=>!recent.includes(q.id));
 const pool=unseen.length?unseen:bank;
 const due=pool.filter(q=>records[q.id]?.due!=null&&records[q.id].due<=now);
 const fresh=pool.filter(q=>!records[q.id]);
 const options=fresh.length?fresh:due.length?due:pool;
 return options[Math.floor(random()*options.length)];
}

export function pickDiscovery(pool,seen,records,recent,themes,now=Date.now(),random=Math.random){
 const unshown=pool.filter(item=>!seen.has(item.id));
 const outsideRecent=pool.filter(item=>!recent.includes(item.id));
 const available=unshown.length?unshown:outsideRecent.length?outsideRecent:pool;
 const preferred=available.filter(item=>themes.includes(item.group.topic));
 const due=available.filter(item=>records[item.id]?.correct===false&&records[item.id].due<=now);
 const fresh=available.filter(item=>!records[item.id]);
 const themedFresh=preferred.filter(item=>!records[item.id]);
 const bucket=due.length&&random()<.18?due:themedFresh.length?themedFresh:fresh.length?fresh:due.length?due:preferred.length?preferred:available;
 return bucket[Math.floor(random()*bucket.length)];
}

export function createStudy({state,save,open,close,select,line,button,actions,say,content,duck,onWord}){
 const data=state.study??={version:1,levels:{},results:{},drafts:{},daily:{},recent:[],seconds:0};
 const day=()=>new Date().toLocaleDateString('en-CA');
 let activeSince=null,activeQuestion=null;
 const today=()=>data.daily[day()]??=0;
 function leave(){
   revision++;
   if(activeSince!==null)data.seconds+=Math.min(900,Math.max(0,Math.round((Date.now()-activeSince)/1000)));
   activeSince=null;activeQuestion=null;
   duck(false);save();
 }
 let topics={}, revision=0, questionType='';
 data.favorites??={};
 const seen=new Set();

 function language(){return data.language==='zh'?'zh':state.lang}
 function currentLevel(){return data.levels[language()]??({beginner:'A1',advanced:'A2'}[state.level]??state.level??'A1')}
 function display(title, callback){
   open(title);
   const ticket=++revision;
   const pending=line('正在打开学习手记…');
   load('question-index.json').then(async index=>{
     if(ticket!==revision)return;
     topics=index.topics;
     pending.remove();
     await callback(index.groups,()=>ticket===revision);
   }).catch(()=>{
     if(ticket!==revision)return;
     pending.remove();
     line('题库加载失败，请重试。');
     button('返回学习手记',()=>hub(),actions());
   });
 }
 function candidates(groups,topic,accept=item=>!questionType||item.type===questionType){
   const available=groups.filter(group=>group.lang===language()&&(!topic||group.topic===topic)&&group.items.some(accept));
   const rank=Object.keys(levels);
   const desired=rank.indexOf(currentLevel());
   const distance=Math.min(...available.map(group=>Math.abs(rank.indexOf(group.level)-desired)));
   return available.filter(group=>Math.abs(rank.indexOf(group.level)-desired)===distance);
 }
 function next(topic,newOnly=false){
   display('准备练习',async (groups,current)=>{
     const accept=item=>newOnly?Boolean(item.batch):!questionType||item.type===questionType;
     const items=candidates(groups,topic,accept).flatMap(group=>group.items.filter(accept).map(item=>({...item,group})));
     const selected=pickStudy(items,data.results,data.recent);
     if(!selected){line('这个分类暂无题目。');button('返回学习手记',()=>hub(),actions());return}
     const questions=await load(selected.group.name);
     if(current())render(questions.find(q=>q.id===selected.id),topic,newOnly);
   });
 }
 function discover(discovery){
   display('发现 · '+discovery.label,async (groups,current)=>{
     const all=groups.filter(group=>group.lang===language()&&group.level===currentLevel()).flatMap(group=>
       group.items.map(item=>({...item,group})));
     const chosenTopic=data.discoveryTopic;
     const pool=chosenTopic?all.filter(item=>item.group.topic===chosenTopic):all;
     const selected=pickDiscovery(pool,seen,data.results,data.recent,discovery.topics);
     if(!selected){line('当前语言和等级暂无可抽取的新题。');button('继续探索',close,actions());return}
     const questions=await load(selected.group.name);
     if(!current())return;
     seen.add(selected.id);
     render(questions.find(q=>q.id===selected.id),selected.group.topic,false,discovery);
   });
   button('跳过，继续探索',close,actions());
 }
 function statistics(){
   display('题库统计',groups=>{
     const rank=Object.keys(levels);
     const total=groups.reduce((count,group)=>count+group.items.length,0);
     line('当前共享题库共有 '+total+' 题。魔法学院、东方秘境和轻量学习均可在学习手记中使用。');
     const table=document.createElement('table');
     table.className='study-counts';
     function row(values,tag,isHeader=false){
       const tr=table.insertRow();
       for(const [i,value] of values.entries()){
         const cell=line(String(value),i===0||isHeader?'th':tag,tr);
         if(cell.tagName==='TH')cell.scope=isHeader?'col':'row';
       }
     }
     row(['分类',...rank,'合计','本批新增'],'th',true);
     for(const [lang,name] of Object.entries(languages)){
       const languageGroups=groups.filter(group=>group.lang===lang);
       const count=k=>languageGroups.filter(group=>!k||group.level===k).reduce((n,group)=>n+group.items.length,0);
       row([name,...rank.map(count),count(),languageGroups.flatMap(group=>group.items).filter(item=>item.batch).length],'td');
     }
     content.append(table);
     line('综合知识使用难度档位。直接点击场景物件时，会按该物件的主题出题。').className='muted';
     button('回到学习手记',()=>hub(),actions());
   });
 }
 function review(mode){
   display({wrong:'错题本',due:'间隔复习',favorites:'收藏'}[mode],async (groups,current)=>{
     const matches=id=>{
       const record=data.results[id];
       return mode==='wrong'?record?.correct===false:mode==='favorites'?data.favorites[id]:record?.due!=null&&record.due<=Date.now();
     };
     const found=groups.filter(group=>group.lang===language()).flatMap(group=>group.items.filter(item=>matches(item.id)).map(item=>({...item,group})));
     line(found.length?'有 '+found.length+' 道可以练习。':'当前语言没有待练题。');
     const entries=await Promise.all(found.slice(0,24).map(async item=>(await load(item.group.name)).find(q=>q.id===item.id)));
     if(!current())return;
     for(const q of entries)button(q.level+' · '+q.prompt,()=>render(q,q.topic),actions());
     button('回到学习手记',()=>hub(),actions());
   });
 }
 function hub(title='学习手记'){
   display(title,groups=>{
     select('语言',language(),languages,l=>{
       data.language=l;
       if(l!=='zh'){
         state.lang=l;
         if(l!=='en'&&['B2','C1','C2'].includes(state.level))state.level='advanced';
       }
       questionType='';save();hub(title);
     });
     const levelsInBank=Object.fromEntries(Object.entries(levels).filter(([l])=>groups.some(group=>group.lang===language()&&group.level===l)));
     if(!Object.hasOwn(levelsInBank,currentLevel()))data.levels[language()]=Object.keys(levelsInBank)[0];
     select('等级',currentLevel(),levelsInBank,l=>{data.levels[language()]=l;save();hub(title)});
     const discoveryTopics=Object.fromEntries(Object.entries(topics).filter(([id])=>groups.some(g=>g.lang===language()&&g.level===currentLevel()&&g.topic===id)));
     if(!Object.hasOwn(discoveryTopics,data.discoveryTopic))data.discoveryTopic='';
     select('探索领域',data.discoveryTopic,{'':'跟随场景',...discoveryTopics},value=>{data.discoveryTopic=value;save()});
     select('作答方式',questionType,{'':'全部',...typeNames},value=>{questionType=value;hub(title)});
     const count=Object.values(data.results).reduce((n,r)=>n+r.attempts,0);
     const mastered=Object.values(data.results).filter(r=>r.correct===true&&r.streak>=3).length;
     line('今日 '+today()+' / 5 题 · 累计 '+count+' 次 · 稳定掌握 '+mastered+' 项 · 学习 '+Math.floor(data.seconds/60)+' 分钟');
     if(count>=10)line('成就 · 十题探索者');
     const nav=actions();
     button('随机挑战',()=>next(),nav);
     button('练习本批新题',()=>next(undefined,true),nav);
     button('题库统计',statistics,nav);
     button('错题本',()=>review('wrong'),nav);
     button('到期复习',()=>review('due'),nav);
     button('收藏',()=>review('favorites'),nav);
     const resume=groups.find(group=>group.items.some(item=>item.id===data.resume));
     if(resume)button('继续上次练习',()=>display('继续练习',async (_groups,current)=>{
       const id=data.resume;
       const questions=await load(resume.name);
       if(current())render(questions.find(q=>q.id===id),resume.topic);
     }),nav);
     for(const [id,name] of Object.entries(topics))if(candidates(groups,id).length)button(name,()=>next(id),actions());
   });
 }
 function render(q,topic,newOnly=false,discovery){
   open((discovery?discovery.label:topics[q.topic])+' · '+q.level);
   activeSince=Date.now();activeQuestion=q.id;
   data.resume=q.id;save();
   if(q.audio||q.modelAudio||q.topic==='speech')duck(true);
   line([typeNames[q.type],q.batch?'本批新题':null].filter(Boolean).join(' · ')).className='muted';
   if(q.passage){const copy=line(q.passage,'blockquote');copy.dir='auto'}
   line(q.prompt).dir='auto';
   const audio=q.audio||q.modelAudio;
   if(audio)button(q.audio?'播放题目':'听示范发音',()=>say(audio,q.lang),actions());
   const favorites=actions();
   const favorite=button(data.favorites[q.id]?'取消收藏':'收藏此题',()=>{
     if(data.favorites[q.id])delete data.favorites[q.id];else data.favorites[q.id]=true;
     favorite.textContent=data.favorites[q.id]?'取消收藏':'收藏此题';save();
   },favorites);
   let answered=false,input;
   const options=actions();
   function submit(value){
     if(answered||!value.trim())return;
     answered=true;
     const correct=q.type==='open'?null:q.type==='match'?value===q.pairs.map((_,i)=>i).join(','):evaluateAnswer(q,value);
     recordStudy(data.results,q.id,value,correct);
     if(q.wordId&&correct!==null)onWord(q.wordId,correct);
     data.daily[day()]=today()+1;
     data.recent=[...data.recent.filter(id=>id!==q.id),q.id].slice(-18);
     delete data.drafts[q.id];delete data.resume;save();
     if(input)input.disabled=true;
     for(const field of options.querySelectorAll('select'))field.disabled=true;
     for(const b of options.querySelectorAll('button'))b.disabled=true;
     line(correct===null?'已保存 · 对照示范自评':correct?'答对了':'来看看为什么','h3');
     line((q.type==='open'?'示范：':'答案：')+q.answers.join(' / ')).dir='auto';
     line(q.explanation).className='study-explanation';
     if(q.source.startsWith('https://')){
       const source=document.createElement('a');source.href=q.source;source.target='_blank';source.rel='noopener noreferrer';source.className='word-source';source.textContent='查看词条来源';content.append(source);
     }else line(q.source).className='muted';
     const links=actions();
     if(discovery)button('继续探索',close,links);
     else {button('下一题',()=>next(topic,newOnly),links);button('回到学习手记',()=>hub(),links)}
   }
   if(q.type==='match'){
     const order=q.pairs.map((_,i)=>i);
     for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[j],order[i]]=[order[i],order[j]]}
     const fields=q.pairs.map(([word])=>{
       const label=line(word,'label',options),select=document.createElement('select');
       select.add(new Option('选择释义',''));
       for(const i of order)select.add(new Option(q.pairs[i][1],String(i)));
       label.append(select);
       return select;
     });
     const confirm=button('确认配对',()=>submit(fields.map(field=>field.value).join(',')),options);
     confirm.disabled=true;
     for(const field of fields)field.onchange=()=>{confirm.disabled=fields.some(item=>!item.value)};
   }else if(q.type==='choice'){
     const shuffled=[...q.options];
     for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[j],shuffled[i]]=[shuffled[i],shuffled[j]]}
     for(const value of shuffled)button(value,()=>submit(value),options).dir='auto';
   }else{
     input=document.createElement(q.type==='open'?'textarea':'input');
     input.className='study-answer';input.dir='auto';input.value=data.drafts[q.id]??'';
     input.setAttribute('aria-label','作答');input.autocomplete='off';
     input.oninput=()=>{data.drafts[q.id]=input.value.slice(0,1500);save()};
     input.maxLength=1500;
     content.append(input);
     button(q.type==='open'?'保存并看示范':'确认答案',()=>submit(input.value),options);
   }
   button(discovery?'跳过，继续探索':'稍后继续',()=>{if(activeQuestion===q.id)leave();close()},actions());
 }
 function sync(snapshot){
   if(snapshot.study)Object.assign(data,snapshot.study);
   if(snapshot.lang)state.lang=snapshot.lang;
   if(snapshot.level)state.level=snapshot.level;
   if(snapshot.entries)state.entries=snapshot.entries;
 }
 return {hub,next,discover,leave,sync};
}
