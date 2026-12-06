(() => {
  const key='pinke-exploration';
  const sceneList=[
    ['tree','星光圣诞树','Starlight tree','شجرة النجوم','/christmas-tree'],
    ['game','星光对战','Starlight game','لعبة النجوم','/christmas-tree?play=1'],
    ['winter','冬夜星河','Winter starlight','ليلة شتوية','#winter'],
    ['panoramas','远方的天空','Distant skies','السماوات البعيدة','/christmas-tree?sky=1#winter'],
    ['everglow','秘境魔法学院','Everglow Academy','أكاديمية إيفرغلو','/everglow'],
    ['palace','千年宫阙','Imperial realm','عالم القصر','/everglow?return=palace'],
    ['island','遗忘之岛','Forgotten island','الجزيرة المنسية','/everglow?return=island'],
  ];
  const lines={
    zh:['故事还没有结束。','星光的尽头，似乎还有另一个世界。','刚刚是不是有什么东西动了一下？','小狐狸似乎知道些什么……','那扇门后面，会是什么呢？','有些秘密，只属于好奇的人。','嘘，今晚的星星藏着一个秘密。','仔细看看，也许有什么不一样。','夜空比你想象的更加广阔。','有些故事，需要自己去寻找。','你听见了吗？','也许，奇迹就藏在某个角落。'],
    en:['The story doesn’t end here.','Perhaps there’s more to discover.','Not all magic is visible at first.','The stars know a little secret.','Follow your curiosity.','What lies beyond the stars?','Look a little closer.','Did something just move?','Some secrets are waiting to be found.','The night holds more than you know.','Some adventures begin with a single touch.'],
    ar:['لم تنتهِ الحكاية بعد.','ربما هناك شيء آخر ينتظر اكتشافك.','النجوم تخبئ سرًّا صغيرًا.','هل تحرّك شيء للتو؟','انظر عن قرب.','ماذا يوجد خلف النجوم؟'],
  };
  const language=()=>document.documentElement.lang.split('-')[0];
  const translate=(zh,en,ar)=>({zh,en,ar}[language()]??zh);
  const empty=()=>({counts:{},done:{},seen:{},line:{}});
  let state=empty(),storage=true,timer,active,cooldown=0,lastInput=-Infinity;
  function read(){
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(saved)state={...empty(),...saved};
    }catch{storage=false}
    return state;
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{storage=false}}
  function eligible(id,max=3){read();return storage&&!state.done[id]&&(state.counts[id]??0)<max}
  function complete(id){
    read();
    state.done[id]=true;save();
    if(active?.id===id)hide();
  }
  function discover(id){
    read();
    const first=!state.seen[id];
    state.seen[id]=true;state.done[id]=true;save();
    if(active?.id===id)hide();
    document.dispatchEvent(new CustomEvent('exploration-discovered',{detail:{id,first}}));
  }
  function visible(element){
    if(!element?.isConnected||!element.getClientRects().length||
      element.checkVisibility?.({visibilityProperty:true})===false)return false;
    const rect=element.getBoundingClientRect();
    return rect.right>0&&rect.left<innerWidth&&rect.bottom>0&&rect.top<innerHeight;
  }
  function hide(){
    if(!active)return;
    active.target?.removeAttribute('data-exploration-glow');
    active.label?.remove();
    active=null;
    clearTimeout(timer);timer=undefined;
  }
  function randomLine(list,group){
    const previous=state.line[group];
    const choices=list.filter(line=>line!==previous);
    const line=choices[Math.floor(Math.random()*choices.length)]??list[0];
    state.line[group]=line;save();
    return line;
  }
  function show({id,target,container,copy,max=3,mystery=false,seconds=3,requireIdle=true,glow=true,onShow}){
    if(document.hidden||active||Date.now()<cooldown||!visible(target)||!eligible(id,max)||
      document.querySelector('dialog[open]')||(requireIdle&&performance.now()-lastInput<1800))return false;
    const count=state.counts[id]??0;
    state.counts[id]=count+1;save();
    if(glow)target.setAttribute('data-exploration-glow',count===0?'soft':'bright');
    let label;
    const list=copy??(mystery&&count===max-1?(lines[language()]??lines.zh):null);
    if(list&&container){
      label=document.createElement('span');label.className='exploration-whisper';
      label.textContent=randomLine(list,id);label.dir=language()==='ar'?'rtl':'ltr';
      container.append(label);
    }
    active={id,target,label};cooldown=Date.now()+12000;
    timer=setTimeout(hide,seconds*1000);
    onShow?.();
    return true;
  }
  function schedule(candidates,blocked=()=>false,initial=7500){
    let next,disposed=false,position=0;
    const stop=()=>{clearTimeout(next);next=undefined;hide()};
    function tick(){
      if(disposed||document.hidden)return;
      if(blocked())hide();
      else{
        const list=candidates(),total=list.length;
        for(let i=0;i<total;i++){
          const index=(position+i)%total;
          if(show(list[index])){position=index+1;break}
        }
      }
      next=setTimeout(tick,4200);
    }
    const resume=()=>{stop();if(!disposed&&!document.hidden)next=setTimeout(tick,initial)};
    document.addEventListener('visibilitychange',resume);
    addEventListener('pagehide',stop);
    addEventListener('pageshow',resume);
    resume();
    return ()=>{disposed=true;stop();document.removeEventListener('visibilitychange',resume);
      removeEventListener('pagehide',stop);removeEventListener('pageshow',resume)};
  }
  function route(path){
    const url=new URL(path==='#winter'?'/christmas-tree#winter':path,location.origin);
    if(language()==='ar'||language()==='en')url.searchParams.set('lang',language());
    return url.pathname+url.search+url.hash;
  }
  function mount(container,go){
    if(!container)return;
    const name=translate('星光印记','Starlight traces','آثار النجوم');
    container.setAttribute('aria-label',name);
    function render(event){
      read();
      container.replaceChildren();
      for(const [id,zh,en,ar,path] of sceneList){
        const found=Boolean(state.seen[id]);
        const node=document.createElement(found?'a':'span');
        node.textContent=found?'✦':'·';
        node.className='exploration-node';
        if(found){
          node.href=route(path);
          node.title=translate(zh,en,ar);
          node.setAttribute('aria-label',node.title);
          if(go)node.addEventListener('click',e=>{
            if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
            if(go(id)){e.preventDefault()}
          });
        }else{node.title=translate('还有星光未点亮','A quiet, unlit star','نجمة لم تُضَأ بعد');node.setAttribute('aria-hidden','true')}
        if(event?.detail?.first&&event.detail.id===id)node.setAttribute('data-new','');
        container.append(node);
      }
    }
    render();document.addEventListener('exploration-discovered',render);
    addEventListener('pageshow',()=>render());
  }
  document.addEventListener('pointerdown',event=>{lastInput=performance.now();if(active&&!active.target.contains(event.target)&&!active.label?.contains(event.target))hide()},{capture:true,passive:true});
  document.addEventListener('keydown',()=>{lastInput=performance.now();hide()},{capture:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
  globalThis.explorationGuide={eligible,complete,discover,show,hide,schedule,mount,route,translate,
    seen:id=>Boolean(read().seen[id])};
})();
