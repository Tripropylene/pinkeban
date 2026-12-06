(() => {
  const runner=document.querySelector('.christmas-tree-link');
  const hero=document.querySelector('.hero');
  if(!runner||!hero||!document.body.hasAttribute('data-holiday-theme')||adminPage||lookupPage)return;
  runner.dataset.edge='';
  const guide=globalThis.explorationGuide;
  const invitations={
    zh:['嘘……','跟我来……','来抓我呀～','我知道一个秘密。','你发现我啦？','要去看看吗？','你不好奇吗？','你不跟我来吗？','偷偷告诉你……','今天有一点不一样。','我发现了一个神奇的地方。','那边好像有什么东西。','别告诉其他人哦……'],
    en:['Psst…','Follow me…','Catch me!','A little secret…','Curious?','Come with me…','Did you see that?','I found something magical.','There’s more to discover.','Shall we explore?','A little adventure awaits.','Just between us…'],
    ar:['هسّ…','اتبعني…','أمسكني إن استطعت!','أعرف سرًّا صغيرًا.','هل رأيتني؟','هل نستكشف معًا؟','بيننا فقط…'],
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const activities=['run','peek','ski','swim','skateboard','basketball'];
  const artwork={
    ski:'prince-follower-ski',swim:'prince-follower-swim',
    skateboard:'prince-play-run',basketball:'prince-play-run',
  };
  let next,whisper,departure,settle,passes=0,leaving=false,lastActivity;
  const appearanceInterval=30000;
  let prevY=Math.max(0,window.scrollY),downward=0,lastAppearance=-Infinity;
  const ready=()=>downward>=24&&performance.now()-lastAppearance>=appearanceInterval&&
    hero.getBoundingClientRect().bottom<innerHeight*.48;
  function stop(){
    clearTimeout(next);clearTimeout(whisper);clearTimeout(departure);clearTimeout(settle);
    if(!runner.hidden)guide.hide();
    runner.hidden=true;
    runner.removeAttribute('data-travelling');
    runner.removeAttribute('tabindex');
  }
  function queue(delay){
    clearTimeout(next);
    if(!document.hidden&&!leaving&&ready())next=setTimeout(appear,delay);
  }
  function edgeSlot(){
    const rtl=document.documentElement.dir==='rtl';
    const edge=rtl?innerWidth-1:0;
    const direction=rtl?-1:1;
    const occupied='button,a,input,select,textarea,summary,[role="button"],[role="dialog"]';
    for(const fraction of [.36,.52,.66]){
      const y=Math.round(innerHeight*fraction);
      const safetyPoints=[[9,0],[36,0],[56,0],[18,-28],[36,-28],[18,26],[36,26]];
      if(safetyPoints.every(([x,dy])=>!document.elementFromPoint(edge+x*direction,y+dy)?.closest(occupied)))return y;
    }
    return null;
  }
  function appear(){
    if(document.hidden||leaving||!ready())return;
    if(document.querySelector('dialog[open]')){queue(3500);return}
    const edge=edgeSlot();
    if(edge===null){queue(2500);return}
    const invite=guide.eligible('home-runner',2)&&(passes===0||Math.random()<.48);
    const choices=activities.filter(activity=>activity!==lastActivity);
    const activity=invite&&passes===0?'peek':choices[Math.floor(Math.random()*choices.length)];
    const outfits=['classic','cap','holiday'];
    const outfit=outfits[Math.floor(Math.random()*outfits.length)];
    lastActivity=activity;
    runner.dataset.behavior=activity;
    runner.dataset.outfit=outfit;
    runner.dataset.running=String((activity==='run'||activity==='peek')&&outfit!=='holiday');
    const image=artwork[activity]??(outfit==='holiday'?'holiday-prince-skate':'prince-play-run');
    runner.style.setProperty('--runner-art','url("/assets/'+image+'.webp")');
    runner.style.setProperty('--runner-edge-top',edge+'px');
    runner.hidden=false;
    lastAppearance=performance.now();
    passes++;
    const travelling=activity!=='peek'&&!reduced.matches;
    if(travelling){
      runner.dataset.travelling='';
      runner.tabIndex=-1;
    }
    settle=setTimeout(()=>{
      runner.removeAttribute('data-travelling');runner.removeAttribute('tabindex');
      if(invite){
        const lang=document.documentElement.lang.split('-')[0];
        whisper=setTimeout(()=>{
          if(!runner.hidden)guide.show({id:'home-runner',max:2,target:runner,
            container:runner,copy:invitations[lang]??invitations.zh,seconds:3.1,requireIdle:false,glow:false});
        },220);
      }
    },travelling?2700:420);
    departure=setTimeout(()=>{stop();downward=0},travelling?7400:6500);
  }
  addEventListener('scroll',()=>{
    const y=Math.max(0,window.scrollY);
    downward=y>prevY?downward+y-prevY:y<prevY?0:downward;
    prevY=y;
    if(hero.getBoundingClientRect().bottom>=innerHeight*.48&&!runner.hidden&&!leaving)stop();
    if(runner.hidden&&ready())queue(250);
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();downward=0}});
  addEventListener('pagehide',()=>{stop();downward=0;runner.removeAttribute('data-entering');leaving=false});
  const homeClueId=control=>control.classList.contains('filter-star')?'home-filter-star':
    control.classList.contains('rules-bell')?'home-rules-bell':'home-illustration-'+
      [...control.classList].find(name=>name.startsWith('scene-spot-'));
  document.addEventListener('click',event=>{
    const spot=event.target.closest('.ambient-egg,.scene-spot');
    if(spot)guide.complete(homeClueId(spot));
  },{capture:true});
  guide.schedule(()=>[...document.querySelectorAll('.ambient-egg,.scene-spot')].slice(0,36)
    .map(target=>({id:homeClueId(target),target})),()=>!runner.hidden||leaving,12500);
  runner.addEventListener('click',event=>{
    guide.complete('home-runner');
    if(event.button||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||reduced.matches)return;
    event.preventDefault();
    if(leaving||runner.hasAttribute('data-travelling'))return;
    leaving=true;clearTimeout(departure);runner.dataset.entering='';
    setTimeout(()=>location.assign(runner.href),280);
  });
})();
