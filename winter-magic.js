const winterMagic = (() => {
  const palette=['#ffe6ac','#ffd0e8','#edeeff','#a8bdff','#d8afff'];
  const scenes=['meteor','butterfly','moon','jelly','fox','firework','petals'];
  const skyShows=['aurora','galaxy','meteor'];
  const limit=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  let effect,world=null,last='',heldSince=0,used='',lastCast=-Infinity;
  let previousHands,performanceBudget=1,lastFrame=0;
  const duration={heart:4200,burst:3200,planet:1600,planetBurst:3200,meteor:2900,butterfly:2900,moon:2800,jelly:2900,fox:2800,firework:1900,petals:3200,aurora:4100,galaxy:4100};
  const choose=items=>items[Math.floor(Math.random()*items.length)];
  const dot=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()};
  function cast(kind,x=.5,y=.44){
    if(!winterScene||starDialog.open||document.hidden)return;
    if(kind==='draw'){setWinterPainting(!winterPainting);return}
    const now=performance.now();
    if(effect?.kind==='heart'&&now-effect.start<effect.duration&&kind!=='heart')return;
    if(kind==='gift'){
      if(Math.random()<.5){cast(choose(['fox','moon','butterfly']),x,y);return}
      if(!cameraActive)startWinterMusic();
      revealPostcard(byId('winter-magic-toggle'));return;
    }
    if(kind==='peace')kind=choose(scenes);
    if(kind==='wide')kind=choose(skyShows);
    if(kind==='burst')setScattered(true);
    if(kind==='planet')setScattered(false);
    if(kind==='burst'&&world){x=world.x;y=world.y;world=null;kind='planetBurst'}
    if(kind==='planet'){world={x,y,at:now};}
    if(kind==='heart'){
      scattered=false;winterMotion=undefined;winterSpread=0;
      setConstellationVisible(false);
    }
    effect={kind,x,y,start:now,duration:reduced.matches?Math.min(duration[kind],kind==='heart'?4200:900):duration[kind]};
    if(winterMusic!==undefined){
      tone(784,1046,.35,0,'sine',.026);
      tone(1174,1568,.52,.14,'sine',.022);
    }
  }
  function pose(points){
    if(!points?.length)return null;
    const d=(i,j)=>Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y);
    const size=d(0,9);
    if(size<.065||size>.39||points.some(p=>p.x<-.025||p.x>1.025||p.y<-.025||p.y>1.025))return null;
    const fingers=[8,12,16,20].map(i=>d(i,0)>d(i-2,0)*1.13&&d(i,i-3)>size*.47);
    const thumb=d(4,9)>size*.72&&d(4,5)>size*.64;
    const [i,m,r,p]=fingers;
    const thumbsUp=thumb&&points[4].y<points[5].y-size*.36;
    const kind=i&&m&&r&&p?'burst':i&&m&&!r&&!p&&d(8,12)>size*.30?'peace':
      i&&!m&&!r&&!p?'draw':fingers.every(f=>!f)?thumbsUp?'gift':'planet':'';
    return {points,size,kind,x:limit(1-points[9].x),y:limit(points[9].y)};
  }
  function track(result,time){
    const hands=result.landmarks.map((points,index)=>{
      const confidence=result.handedness?.[index]?.[0]?.score??1;
      return confidence>=.63?pose(points):null;
    }).filter(Boolean);
    let hand=hands[0],kind=hand?.kind??'';
    if(hands.length===2){
      const [a,b]=hands;
      const distance=(i,j)=>Math.hypot(a.points[i].x-b.points[j].x,a.points[i].y-b.points[j].y);
      const size=(a.size+b.size)/2;
      const separation=Math.abs(a.x-b.x);
      const thumbsBelow=(a.points[4].y+a.points[8].y+b.points[4].y+b.points[8].y)/2-(a.points[8].y+b.points[8].y) > size*.24;
      if(distance(4,4)<size*.58&&distance(8,8)<size*.66&&thumbsBelow)kind='heart';
      else if(a.kind==='burst'&&b.kind==='burst'&&separation>.40&&
        ((previousHands&&separation-previousHands.distance>.095)||last==='wide'))kind='wide';
      else kind='';
      if(!previousHands||time-previousHands.time>560)previousHands={distance:separation,time};
    }else previousHands=undefined;
    if(pointer||starDialog.open)kind='';
    if(kind!==last){last=kind;heldSince=time;used='';}
    if(kind==='draw'&&time-heldSince>=115){
      const tip=hand.points[8];
      paintWinterPoint(limit(1-tip.x),limit(tip.y),'magic-air');
    }else if(winterPen==='magic-air')finishWinterStroke(false);
    if(!kind||kind==='draw'||used===kind||time-heldSince<(kind==='heart'?245:175)||(kind!=='burst'&&kind!=='planet'&&time-lastCast<850))return;
    used=kind;lastCast=time;
    cast(kind,hand.x,hand.y);
  }
  function rays(x,y,p,amount,spread=1){
    for(let i=0;i<amount;i++){
      const a=i*tau/amount+i*.197;
      const r=p*spread*(.45+.55*((i*31)%53)/52);
      const tail=Math.max(0,r-spread*.075);
      ctx.strokeStyle=palette[i%5];ctx.lineWidth=i%7===0?1.6:.7;
      ctx.beginPath();ctx.moveTo(x+Math.cos(a)*tail,y+Math.sin(a)*tail);
      ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.stroke();
    }
  }
  function draw(time,cx,cy,scale,beforeTree=false){
    if(!effect&&!world)return;
    const p=effect?limit((time-effect.start)/effect.duration):1;
    const kind=effect?.kind;
    if(beforeTree&&kind!=='heart')return;
    if(!beforeTree){
      if(lastFrame&&time-lastFrame<115)performanceBudget=limit(performanceBudget+(time-lastFrame>44?-.026:.012),.33,1);
      lastFrame=time;
    }
    if(!beforeTree&&p>=1&&effect)effect=undefined;
    if(!world&&!effect)return;
    const x=(effect?.x??world.x)*width,y=(effect?.y??world.y)*height;
    const size=Math.min(width,height),n=Math.round((width<700?66:110)*performanceBudget*(reduced.matches?.45:1));
    const opacity=Math.min(1,p*5)*(1-Math.pow(p,3));
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=opacity;
    if(kind==='heart'&&beforeTree){
      const base=cy+scale*.68;
      ctx.globalAlpha=.68*(1-p*.55);ctx.strokeStyle='#ffd68e';
      ctx.beginPath();ctx.ellipse(cx,base,scale*(.23+p*.31),scale*.105,0,0,tau);ctx.stroke();
      for(let i=0;i<n;i++){
        const t=(p*2.35+i/n)%1;
        const h=Math.min(1,p*1.28)*t,angle=i*2.399+t*14;
        const radius=scale*(.05+(1-h)*.57);
        ctx.globalAlpha=(1-t)*(.33+.55*Math.sin(Math.PI*p));
        ctx.fillStyle=palette[i%5];
        dot(cx+Math.cos(angle)*radius,base-h*scale*1.54+Math.sin(angle)*radius*.12,1+i%4*.36);
      }
    }
    if(!beforeTree&&kind==='heart'&&p>.83){
      ctx.globalAlpha=limit((p-.83)*15)*(1-p)*5;
      rays(cx,cy-scale*.88,(p-.83)*5.8,n,scale*.83);
    }
    if(!beforeTree&&world){
      const bx=world.x*width,by=world.y*height;
      const settled=limit((time-world.at)/1500);
      if(settled<1){ctx.globalAlpha=.75;rays(bx,by,1-settled,n,size*.36);}
      const radius=10+21*settled;
      const light=ctx.createRadialGradient(bx-radius*.22,by-radius*.24,1,bx,by,radius*1.95);
      light.addColorStop(0,'#fff5df');light.addColorStop(.27,'#a9caff');light.addColorStop(.52,'#af8bea70');light.addColorStop(1,'#ba89ee00');
      ctx.globalAlpha=.42+.58*settled;ctx.fillStyle=light;dot(bx,by,radius*1.95);
      ctx.strokeStyle='#f3d9ff';ctx.beginPath();ctx.ellipse(bx,by,radius*1.45,radius*.40,-.3,0,tau);ctx.stroke();
    }
    if(!beforeTree&&effect&&kind!=='heart'&&kind!=='planet'){
      ctx.globalAlpha=opacity;
      if(['burst','planetBurst','firework'].includes(kind)){
        const shock=limit(p/.28);
        ctx.globalAlpha=(1-shock)*.9;
        rays(x,y,1-Math.pow(1-shock,3),n,size*.63);
        if(kind!=='firework'){
          for(let i=0;i<n;i++){
            const heading=i*2.399, speed=.43+(i*31%59)/105;
            const launch=(1-Math.exp(-p*10))*speed*size*.43;
            const px=x+Math.cos(heading)*launch+Math.sin(p*5+i)*size*.028*p;
            const py=y+Math.sin(heading)*launch*.63-size*.09*Math.sin(Math.PI*p)+size*p*p*.40;
            ctx.globalAlpha=(1-p)*(.46+.28*Math.sin(i+p*13)**2);
            ctx.fillStyle=palette[i%5];
            dot(px,py,.8+i%5*.29);
          }
          ctx.globalAlpha=(1-shock)*.7;
        }
        if(kind!=='firework')for(let i=1;i<=3;i++){
          const r=size*(.018+shock*.46)*i/3;ctx.strokeStyle=palette[i];ctx.beginPath();ctx.ellipse(x,y,r,r*.62,0,0,tau);ctx.stroke();
        }
      }else if(kind==='meteor'||kind==='petals'||kind==='galaxy'){
        for(let i=0;i<n;i++){
          const t=(p*1.32+i*.103)%1,angle=i*2.399+p*2;
          const px=kind==='galaxy'?width*.5+Math.cos(angle)*size*t*.74:((i*.618+t*.28)%1)*width;
          const py=kind==='galaxy'?height*.41+Math.sin(angle)*size*t*.24:((i*.381+t*.63)%1)*height;
          ctx.globalAlpha=opacity*Math.sin(t*Math.PI);ctx.fillStyle=ctx.strokeStyle=palette[i%5];
          if(kind==='meteor'){
            ctx.beginPath();ctx.moveTo(px-34,py-19);ctx.lineTo(px,py);ctx.stroke();dot(px,py,1.8);
          }else if(kind==='petals'){
            ctx.beginPath();ctx.ellipse(px,py,3+i%5,1.8,angle,0,tau);ctx.fill();
          }else dot(px,py,1+i%4*.45);
        }
      }else if(kind==='aurora'){
        for(let i=0;i<16;i++){
          ctx.globalAlpha=opacity*.14;ctx.strokeStyle=palette[(i+2)%5];ctx.lineWidth=2.4;
          ctx.beginPath();
          for(let j=0;j<=28;j++){
            const xx=j/28*width,yy=height*.25+i*2.8+Math.sin(j*.25+p*2+i*.12)*size*.09;
            if(j===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
          }
          ctx.stroke();
        }
      }else{
        const motif={butterfly:'🦋',moon:'☾',jelly:'🪼',fox:'🦊'}[kind];
        const floatY=y-size*p*.14+Math.sin(p*7)*8;
        ctx.fillStyle='#fff1d2';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font=Math.round(size*(kind==='moon'?.19:.135))+'px system-ui';
        ctx.fillText(motif,x,floatY);
        if(kind==='fox'){
          ctx.font=Math.round(size*.08)+'px system-ui';ctx.fillText('🪐',x+size*.15,floatY-size*.07);
        }
        rays(x,floatY,.35+p*.4,Math.ceil(n*.52),size*.47);
      }
    }
    ctx.restore();
  }
  return {
    cast,track,draw,handPose:()=>last,active:()=>Boolean(effect||winterPen==='magic-air'),
    growth:time=>effect?.kind==='heart'?limit(((time-effect.start)/effect.duration-.08)/.77):1,
    clear(){effect=world=null;last=used='';previousHands=undefined;lastFrame=0},
  };
})();

const magicToggle=byId('winter-magic-toggle');
const magicActions=byId('winter-magic-actions');
magicToggle.textContent='✧';
magicToggle.setAttribute('aria-label',{zh:'星光魔法',en:'Starlight magic',ar:'سحر النجوم'}[locale]);
magicToggle.onclick=()=>{
  magicActions.hidden=!magicActions.hidden;
  magicToggle.setAttribute('aria-expanded',String(!magicActions.hidden));
};
const magicButtons=[
  ['heart','♡','聚成圣诞树','Build the tree','شكّل الشجرة'],
  ['peace','✌','随机星光','Random spell','سحر عشوائي'],
  ['burst','✋','散开星光','Scatter starlight','انثر ضوء النجوم'],
  ['planet','✊','凝成星球','Gather a planet','شكّل كوكبًا'],
  ['gift','👍','召唤惊喜','Find a surprise','اكتشف مفاجأة'],
  ['draw','☝','绘制星光','Draw with stars','ارسم بالنجوم'],
  ['wide','✦','展开银河','Unfold the galaxy','افتح المجرة'],
];
for(const [kind,icon,zh,en,ar] of magicButtons){
  const button=document.createElement('button');
  button.type='button';button.textContent=icon;
  button.title={zh,en,ar}[locale];button.setAttribute('aria-label',button.title);
  button.onclick=()=>{magicToggle.click();startWinterMusic();winterMagic.cast(kind)};
  magicActions.append(button);
}
