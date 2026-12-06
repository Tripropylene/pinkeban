const storyGuide=globalThis.explorationGuide;
const storyLine=byId('exploration-line');
const academyDoor=byId('everglow-door');
const storyHelp=byId('exploration-help');
storyHelp.querySelector('summary').setAttribute('aria-label',storyGuide.translate('操作帮助','Controls help','مساعدة التحكم'));
storyHelp.querySelector('p').textContent=storyGuide.translate('拖动浏览，轻点发光处。也可以开启手势，或者用触屏施法。','Drag to look around and tap points of light. You can enable gestures or cast with touch.','اسحب لاستكشاف المشهد والمس نقاط الضوء. يمكنك أيضًا تفعيل الإيماءات أو استخدام اللمس.');
storyHelp.addEventListener('toggle',()=>{if(storyHelp.open)storyGuide.hide()});
academyDoor.href=storyGuide.route('/everglow');
const hintCopy={
  gestures:[storyGuide.translate('试试你的双手……','Magic is in your hands…','السحر بين يديك…'),
    storyGuide.translate('伸出手，看看会发生什么。','A little magic at your fingertips.','قليل من السحر عند أطراف أصابعك.')],
  music:[storyGuide.translate('试着听听这个世界。','Listen to the stars…','استمع إلى النجوم…'),
    storyGuide.translate('星星也有自己的旋律。','Every world has its own melody.','لكل عالم لحنه الخاص.')],
};
const exploreHint=(id,target,mystery=true)=>({id,target,container:storyLine,mystery});
storyGuide.mount(byId('exploration-stars'),id=>{
  if(id==='winter'&&!winterScene){winterEnter.click();return true}
  if(id==='tree'&&winterScene){winterExit.click();return true}
  if(id==='tree'&&playing){returnButton.click();return true}
  if(id==='game'&&!playing&&!winterScene){playButton.click();return true}
  if(id==='panoramas'&&winterScene){winterSky.click();return true}
  return (id==='tree'&&!winterScene&&!playing)||(id==='winter'&&winterScene)||(id==='game'&&playing);
});
storyGuide.discover(winterScene?'winter':'tree');
const storyLaunch=new URLSearchParams(location.search);
if(storyLaunch.get('play')==='1'&&storyGuide.seen('game')&&!winterScene)startPlaying();
if(storyLaunch.get('sky')==='1'&&storyGuide.seen('panoramas')&&winterScene){
  skyIndex=1;setWinterSky();
}
for(const [id,key] of [['winter-moon','moon'],['winter-meteor','meteor'],['winter-lantern','lantern'],
  ['winter-santa','santa'],['winter-paint','paint'],['winter-magic-toggle','spells'],['everglow-door','everglow']]){
  byId(id).addEventListener('click',()=>storyGuide.complete(key));
}
for(const star of constellationButtons)star.addEventListener('click',()=>storyGuide.complete('winter-stars'));
for(const charm of charms)charm.button.addEventListener('click',()=>storyGuide.complete('tree-charm'));
storyGuide.schedule(()=>{
  if(playing)return [];
  const gesture={...exploreHint('gestures',gestureToggle),copy:hintCopy.gestures};
  if(winterScene)return [
    exploreHint('everglow',academyDoor),exploreHint('panoramas',winterSky),gesture,
    exploreHint('winter-stars',constellationButtons.find(star=>!star.hidden)),exploreHint('moon',winterMoon),
    exploreHint('lantern',winterLantern),exploreHint('meteor',winterMeteor,false),exploreHint('santa',winterSanta,false),
    exploreHint('paint',winterPaintButton),exploreHint('spells',magicToggle),
  ];
  return [exploreHint('winter',winterEnter),gesture,{...exploreHint('music',treeMusicButton),copy:hintCopy.music},
    {...exploreHint('game',playButton,false),max:2},exploreHint('tree-charm',charms[0]?.button,false)];
},()=>Boolean(starDialog.open||storyHelp.open||pointer||cameraActive||winterPainting||winterMagic.active()||
  winterMotion||winterRockets.length||paintedShowers.length||playing),6900);
