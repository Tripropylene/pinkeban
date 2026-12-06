const wishToggle=byId('christmas-wish-toggle');
const wishForm=byId('christmas-wish');
const wishInput=byId('christmas-wish-text');
const wishSend=byId('christmas-wish-send');
const wishFeedback=byId('christmas-wish-feedback');
const [wishPrompt,wishSendLabel,wishSent]={
  zh:['写下你的圣诞愿望…','送出愿望','愿望飞到树梢啦 ✦'],
  en:['Make a Christmas wish…','Send your wish','Your wish reached the treetop ✦'],
  ar:['اكتب أمنيتك لعيد الميلاد…','أرسل أمنيتك','وصلت أمنيتك إلى قمة الشجرة ✦'],
}[locale];
wishToggle.textContent={zh:'许愿',en:'Wish',ar:'أمنية'}[locale];
function showWishForm(show){
  wishForm.hidden=!show;
  wishToggle.setAttribute('aria-expanded',String(show));
  if(show){wishFeedback.textContent='';wishInput.focus();}
}
wishToggle.addEventListener('click',()=>showWishForm(wishForm.hidden));
wishForm.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.stopPropagation();showWishForm(false);wishToggle.focus()}
});
document.addEventListener('pointerdown',event=>{
  if(!wishForm.hidden&&!wishForm.contains(event.target)&&!wishToggle.contains(event.target))showWishForm(false);
});
wishInput.placeholder=wishPrompt;
wishInput.setAttribute('aria-label',wishPrompt);
wishSend.setAttribute('aria-label',wishSendLabel);
wishSend.title=wishSendLabel;
let wishArrival=-Infinity,wishAnimation,wishSprite,feedbackTimer,wishRain;
const wishStoreKey='pinke-christmas-wishes';
const wishCharmTray=byId('wish-charms');
const wishRead=byId('wish-read');
const wishReadText=byId('wish-read-text');
const wishLabels={
  zh:['树上的愿望','打开愿望','长按树上的小挂件可删除','关闭','愿望已从树上取下','愿望已挂在树上 ✦','浏览器无法保存愿望，本次挂件仅在当前页面有效。'],
  en:['A wish on the tree','Open wish','Press and hold its ornament to delete','Close','Wish removed','Your wish is on the tree ✦','This browser could not save the wish. It is available on this page.'],
  ar:['أمنية على الشجرة','افتح الأمنية','اضغط مطولًا على الزينة لحذفها','إغلاق','حُذفت الأمنية','أمنيتك على الشجرة ✦','لم يحفظ المتصفح الأمنية. ستبقى على هذه الصفحة.'],
}[locale];
byId('wish-read-title').textContent=wishLabels[0];
byId('wish-read-help').textContent=wishLabels[2];
const wishReadClose=byId('wish-read-close');
wishReadClose.textContent=wishLabels[3];
wishReadClose.onclick=()=>wishRead.close();
let wishes=[],wishStorage=true,pendingWish,readingWish;
try{
  const saved=JSON.parse(localStorage.getItem(wishStoreKey));
  if(Array.isArray(saved))wishes=saved.filter(entry=>typeof entry?.id==='string'&&typeof entry.text==='string');
}catch{wishStorage=false}
const wishCharms=new Map();
function saveWishes(){
  try{localStorage.setItem(wishStoreKey,JSON.stringify(wishes));wishStorage=true}
  catch{wishStorage=false}
}
function wishStatus(message){
  wishFeedback.textContent=message;
  clearTimeout(feedbackTimer);
  feedbackTimer=setTimeout(()=>{wishFeedback.textContent=''},4500);
}
function removeWish(id){
  wishes=wishes.filter(entry=>entry.id!==id);
  saveWishes();
  if(readingWish===id&&wishRead.open)wishRead.close();
  wishCharms.get(id)?.remove();wishCharms.delete(id);
  wishToggle.focus({preventScroll:true});
  wishStatus(wishStorage?wishLabels[4]:wishLabels[6]);
}
function addWishCharm(entry,lit=false){
  if(wishCharms.has(entry.id))return;
  const button=document.createElement('button');
  button.type='button';button.className='wish-charm';
  button.setAttribute('aria-label',wishLabels[1]);
  const jewel=document.createElement('span');
  jewel.textContent=['✦','♡','☾','✧'][entry.slot%4];
  jewel.setAttribute('aria-hidden','true');button.append(jewel);
  if(lit){button.dataset.lit='';button.addEventListener('animationend',()=>button.removeAttribute('data-lit'),{once:true})}
  let hold,origin;
  const cancel=()=>{clearTimeout(hold);hold=undefined;origin=undefined};
  button.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary)return;
    origin={x:event.clientX,y:event.clientY};
    button.setPointerCapture(event.pointerId);
    hold=setTimeout(()=>{cancel();removeWish(entry.id)},720);
  });
  button.addEventListener('pointermove',event=>{
    if(origin&&Math.hypot(event.clientX-origin.x,event.clientY-origin.y)>9)cancel();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])button.addEventListener(type,cancel);
  button.addEventListener('contextmenu',event=>event.preventDefault());
  button.addEventListener('keydown',event=>{
    if(event.key==='Delete'){event.preventDefault();removeWish(entry.id)}
  });
  button.addEventListener('click',()=>{
    readingWish=entry.id;
    wishReadText.textContent=entry.text;
    wishRead.showModal();
  });
  wishCharmTray.append(button);wishCharms.set(entry.id,button);
}
wishRead.addEventListener('close',()=>{readingWish=undefined;wishReadText.textContent=''});
for(const wish of wishes)addWishCharm(wish);
function wishCharmPoint(slot){
  const band=slot%7,layer=.25+band*.094,theta=slot*2.399+angle;
  const scale=regularTreeScale(),radius=(.15+layer*.51)*scale;
  const x=width/2+Math.cos(theta)*radius;
  const y=height*.47+(-.71+1.48*layer)*scale+Math.sin(theta)*radius*.18;
  return {x,y};
}
function positionWishCharms(){
  for(const entry of wishes){
    const button=wishCharms.get(entry.id);
    if(!button)continue;
    button.hidden=blend>.54;
    if(button.hidden)continue;
    const {x,y}=wishCharmPoint(entry.slot);
    const transform='translate3d('+Math.round(x-22)+'px,'+Math.round(y-22)+'px,0)';
    if(button.style.transform!==transform)button.style.transform=transform;
  }
}
function finishWishCharm(){
  if(!pendingWish)return;
  addWishCharm(pendingWish,true);
  pendingWish=undefined;
  wishStatus(wishStorage?wishLabels[5]:wishLabels[6]);
}
function wishTextLayout(wish){
  const available=Math.min(440,width*.85);
  const font=Math.round(Math.max(16,Math.min(26,width*.055)));
  const scratch=document.createElement('canvas');
  scratch.width=Math.max(1,Math.ceil(available+14));
  const brush=scratch.getContext('2d');
  const fontStyle='600 '+font+'px Georgia, "Songti SC", serif';
  brush.font=fontStyle;
  const graphemes=typeof Intl.Segmenter==='function'?
    Array.from(new Intl.Segmenter(locale,{granularity:'grapheme'}).segment(wish),item=>item.segment):Array.from(wish);
  const rows=[];
  let row='';
  for(const part of graphemes){
    if(row&&brush.measureText(row+part).width>available){rows.push(row.trim());row=part.trimStart()}
    else row+=part;
  }
  if(row)rows.push(row.trim());
  const lineHeight=Math.ceil(font*1.26);
  scratch.height=lineHeight*rows.length+8;
  brush.font=fontStyle;brush.textAlign='center';brush.textBaseline='middle';brush.direction=locale==='ar'?'rtl':'ltr';
  brush.fillStyle='#fff0b6';
  for(const [index,line] of rows.entries())brush.fillText(line,scratch.width/2,4+(index+.5)*lineHeight);
  const pixels=brush.getImageData(0,0,scratch.width,scratch.height).data;
  const sparks=[];
  for(let y=2;y<scratch.height;y+=4)for(let x=2;x<scratch.width;x+=4){
    if(pixels[(y*scratch.width+x)*4+3]>125)sparks.push({x:x-scratch.width/2,y:y-scratch.height/2});
  }
  return {image:scratch,sparks};
}
function wishLanded(wish=''){
  wishArrival=performance.now();
  if(wish&&visibleWishScene()){
    const lettering=wishTextLayout(wish);
    const palette=['#ffe1a1','#fff3bd','#ffc971','#f8adc6','#ffdfc9'];
    const count=width<700?72:94;
    wishRain={
      start:wishArrival,lettering,
      particles:Array.from({length:count},(_,index)=>({
        origin:lettering.sparks[Math.floor(index*lettering.sparks.length/count)]??{x:0,y:0},
        angle:index*2.399+random(-.1,.1),speed:random(35,155),drop:random(38,100),
        spin:random(-1.9,1.9),size:random(2.7,6.3),phase:random(0,tau),
        heart:index%7===0,color:palette[index%7===0?3+index%2:index%3],
      })),
    };
  }
  if(!wish)finishWishCharm();
  else wishStatus(wishSent);
}
wishForm.addEventListener('submit',event=>{
  event.preventDefault();
  const wish=wishInput.value.trim();
  if(!wish||winterScene||playing||wishSprite||wishRain)return;
  const usedSlots=new Set(wishes.map(entry=>entry.slot));
  let slot=0;
  while(usedSlots.has(slot))slot++;
  pendingWish={id:crypto.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),text:wish,slot};
  wishes.push(pendingWish);saveWishes();
  wishInput.value='';
  showWishForm(false);
  wishToggle.focus({preventScroll:true});
  wishFeedback.textContent='';
  setScattered(false);
  if(reduced.matches||typeof wishSend.animate!=='function'){wishLanded();return}
  const stage=canvas.getBoundingClientRect();
  const x=stage.left+width*.5-30;
  const bottom=window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:innerHeight;
  const y=Math.max(bottom,stage.bottom+wishToggle.offsetHeight+35)-30;
  const endX=stage.left+width/2-30,endY=stage.top+height*.47-regularTreeScale()*.83-30;
  const star=document.createElement('span');
  star.className='wish-flight';star.textContent='★';star.setAttribute('aria-hidden','true');
  document.body.append(star);wishSprite=star;
  const at=(px,py,scale)=>'translate3d('+px+'px,'+py+'px,0) scale('+scale+')';
  wishAnimation=star.animate([
    {transform:at(x,y,.7),opacity:0},
    {transform:at(x,y,1),opacity:1,offset:.12},
    {transform:at(x+Math.min(width*.13,58),endY+(y-endY)*.64,1),opacity:1,offset:.44},
    {transform:at(endX,endY,1.04),opacity:1,offset:.92},
    {transform:at(endX,endY,1.44),opacity:.85},
  ],{duration:2600,easing:'ease-in-out',fill:'forwards'});
  wishAnimation.onfinish=()=>{clearWishFlight();if(visibleWishScene())wishLanded(wish)};
});
function clearWishFlight(){
  if(wishAnimation){wishAnimation.onfinish=null;wishAnimation.cancel()}
  wishSprite?.remove();wishAnimation=wishSprite=undefined;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearWishFlight();wishRain=undefined;finishWishCharm()}});
addEventListener('pagehide',()=>{clearWishFlight();clearTimeout(feedbackTimer)});
function visibleWishScene(){return !winterScene&&!playing&&!document.hidden}
function drawWishRain(time){
  if(!wishRain)return;
  const elapsed=Math.max(0,(time-wishRain.start)/1000);
  const x=width/2,y=height*.47-regularTreeScale()*.83;
  const image=wishRain.lettering.image;
  const textY=Math.max(y+25+image.height/2,Math.min(height*.30,height-image.height/2-12));
  if(elapsed<1.45){
    ctx.save();ctx.globalAlpha=Math.min(1,elapsed*5);ctx.shadowBlur=15;ctx.shadowColor='#ffbc52';
    ctx.drawImage(image,x-image.width/2,textY-image.height/2);
    ctx.restore();return;
  }
  const age=elapsed-1.45;
  if(pendingWish&&age<.66){
    const t=Math.max(0,age/.66);
    const target=wishCharmPoint(pendingWish.slot);
    const zip=t*t;
    ctx.save();ctx.globalAlpha=.9;ctx.shadowColor='#ffd878';ctx.shadowBlur=13;
    ctx.fillStyle='#fff3b9';
    ctx.beginPath();ctx.arc(x+(target.x-x)*zip,textY+(target.y-textY)*zip-26*Math.sin(t*Math.PI),5-t*2,0,tau);ctx.fill();
    ctx.restore();
  }else if(pendingWish)finishWishCharm();
  if(age>=3.6){wishRain=undefined;return}
  const outward=1-Math.exp(-age*5.7);
  ctx.save();
  if(age<.3){
    ctx.globalAlpha=(1-age/.3)*.7;
    ctx.drawImage(image,x-image.width/2,textY-image.height/2);
  }
  if(age<.48){
    const radius=5+age*153;
    ctx.globalAlpha=(1-age/.48)*.74;
    ctx.strokeStyle='#ffdc96';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,textY,radius,0,tau);ctx.stroke();
    sparkle(x,textY,Math.max(3,31-age*57),'#fff5cb');
  }
  for(const flake of wishRain.particles){
    const size=flake.size;
    const px=x+flake.origin.x+Math.cos(flake.angle)*flake.speed*outward+Math.sin(flake.phase+age*2.1)*age*9;
    const py=textY+flake.origin.y+Math.sin(flake.angle)*flake.speed*.55*outward+flake.drop*age**1.46;
    if(py>height+size)continue;
    ctx.save();ctx.translate(px,py);ctx.rotate(flake.spin*age+.25*Math.sin(age*3+flake.phase));
    ctx.globalAlpha=Math.min(1,(3.6-age)*.79)*(.71+.29*Math.cos(age*2+flake.phase)**2);
    ctx.fillStyle=flake.color;
    ctx.beginPath();
    if(flake.heart){
      ctx.moveTo(0,size*.62);
      ctx.bezierCurveTo(-size*1.9,-size*.45,-size*.68,-size*1.31,0,-size*.53);
      ctx.bezierCurveTo(size*.68,-size*1.31,size*1.9,-size*.45,0,size*.62);
    }else{
      ctx.moveTo(-size*.45,size*.75);
      ctx.quadraticCurveTo(-size*.91,-size*.48,size*.46,-size);
      ctx.quadraticCurveTo(size*.90,size*.19,-size*.45,size*.75);
    }
    ctx.fill();
    if(!flake.heart){
      ctx.strokeStyle='#fff8d3';ctx.lineWidth=.55;
      ctx.beginPath();ctx.moveTo(-size*.57,size*.9);ctx.quadraticCurveTo(0,size*.18,size*.37,-size*.72);ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
for(const target of [winterEnter,playButton])target.addEventListener('click',()=>{clearWishFlight();wishRain=undefined;finishWishCharm();showWishForm(false)});
const driftShapes=[
  ['✧','#ffe5a4'],['♡','#ffcadd'],['☾','#d8e5ff'],
  ['❀','#fbd0eb'],['❧','#d2f4de'],['✦','#e0d2ff'],
];
const driftSprites=driftShapes.map(([shape,color])=>{
  const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
  const brush=sprite.getContext('2d');
  const glow=brush.createRadialGradient(32,32,1,32,32,30);
  glow.addColorStop(0,color+'85');glow.addColorStop(.42,color+'32');glow.addColorStop(1,color+'00');
  brush.fillStyle=glow;brush.fillRect(0,0,64,64);
  brush.font='31px Georgia, serif';brush.textAlign='center';brush.textBaseline='middle';
  brush.fillStyle=color;brush.shadowColor=color;brush.shadowBlur=9;brush.fillText(shape,32,33);
  return sprite;
});
const wishDrifters=[1800,12500,22100].map((phase,index)=>({phase,index,cycle:-1,shape:-1}));
function drawDriftingWishStars(time){
  if(reduced.matches)return;
  ctx.save();
  for(const star of wishDrifters){
    const clock=time+star.phase,cycle=Math.floor(clock/31600),progress=(clock%31600)/10300;
    if(progress>=1)continue;
    if(cycle!==star.cycle){
      const options=driftSprites.map((_,index)=>index).filter(index=>index!==star.shape);
      star.shape=options[Math.floor(Math.random()*options.length)];
      star.cycle=cycle;star.y=random(.14,.68);star.direction=Math.random()<.5?-1:1;star.size=random(28,46);
    }
    const x=width*(star.direction===1?progress:1-progress);
    const y=height*(star.y+Math.sin(progress*Math.PI*1.6+star.index)*.035);
    const glow=Math.sin(progress*Math.PI);
    for(let i=3;i>=1;i--){
      ctx.globalAlpha=glow*(.21-i*.045);
      const size=star.size*(.52-i*.065);
      ctx.drawImage(driftSprites[star.shape],x-star.direction*i*8-size/2,y+i*2-size/2,size,size);
    }
    ctx.globalAlpha=glow*.84;
    ctx.drawImage(driftSprites[star.shape],x-star.size/2,y-star.size/2,star.size,star.size);
  }
  ctx.restore();
}
