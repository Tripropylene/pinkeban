// Positions remain normalized so both the drawing and the shower survive a resize.
const paintedShowers = [];
let lastPaintedEffect = -1;

function releasePaintedStars(stroke, time) {
  if (!stroke || stroke.length < 2) return;
  const distance = stroke.slice(1).reduce((total, point, i) =>
    total + Math.hypot((point.x-stroke[i].x)*width,(point.y-stroke[i].y)*height),0);
  if (distance < 12) return;
  const speed = distance/Math.max(.14,(time-stroke[0].time)/1000);
  const count = reduced.matches ? 9 : Math.min(width<640 ? 38 : 58,Math.round(15+distance*.045+speed*.005));
  const effect = (lastPaintedEffect+1+Math.floor(Math.random()*4))%5;
  lastPaintedEffect = effect;
  const hue = [270,164,232,319,205][effect];
  const direction = Math.random()<.5 ? -1 : 1;
  const meteors = Array.from({length:count},(_,i)=>({
    x:Math.random()*1.32-.16,
    y:-.09+Math.random()*.57,
    delay:280+(i/count)*2650+Math.random()*420,
    life:930+Math.random()*1050,
    vx:direction*(.13+Math.random()*.35),
    vy:.24+Math.random()*.32,
    length:.065+Math.random()*.23,
    size:1.5+Math.random()*2.7,
    hue:i%3===0?42:i%3===1?208:hue,
  }));
  paintedShowers.push({time,effect,hue,meteors,stroke,stars:stroke.filter((_,i)=>i%Math.max(1,Math.ceil(stroke.length/38))===0)});
  if(paintedShowers.length>3)paintedShowers.shift();
  if(winterMusic!==undefined){
    tone(523.25,659.25,1.2,.04,'sine',.026);
    tone(880,1046.5,1.25,.24,'sine',.021);
    tone(1568,1760,1.1,.49,'sine',.014);
  }
}

function drawPaintedSkyEffect(shower, age) {
  const fade=Math.min(1,Math.max(0,(age-260)/850),Math.max(0,(4500-age)/1250));
  if(fade<=0)return;
  const {effect,hue,stars}=shower;
  ctx.globalAlpha=fade;
  if(effect===3){
    ctx.strokeStyle='#dec4ff78';
    ctx.lineWidth=1.2;
    ctx.beginPath();
    for(const [i,p] of stars.entries()){
      if(i)ctx.lineTo(p.x*width,p.y*height);
      else ctx.moveTo(p.x*width,p.y*height);
    }
    ctx.stroke();
  }else if(effect===1||effect===4){
    for(let j=0;j<5;j++){
      ctx.strokeStyle=`hsla(${hue+j*12},90%,73%,${.09+j*.017})`;
      ctx.lineWidth=6+j*6;
      ctx.beginPath();
      if(effect===1){
        ctx.moveTo(-20,height*(.24+j*.03));
        ctx.bezierCurveTo(width*.25,height*.02,width*.72,height*.61,width+20,height*(.12+j*.04));
      }else{
        const x=width*(.24+j*.13);
        ctx.moveTo(x,-12);ctx.quadraticCurveTo(x+width*.15,height*.29,x-width*.1,height*.78);
      }
      ctx.stroke();
    }
  }else{
    for(let i=0;i<(reduced.matches?16:74);i++){
      const theta=i*2.39996,spread=(i%17)/17;
      const x=width*(.5+Math.cos(theta)*spread*.5);
      const tail=effect===0?(x/width-.5)*.27:0;
      const y=height*(.31+tail+Math.sin(theta)*spread*(effect===0?.085:.245));
      ctx.fillStyle=`hsla(${hue+i%40},100%,80%,${.24+i%7*.073})`;
      ctx.beginPath();ctx.arc(x,y,.55+i%4*.5,0,tau);ctx.fill();
    }
  }
  ctx.globalAlpha=1;
}

function drawPaintedShowers(time){
  for(let i=paintedShowers.length-1;i>=0;i--)if(time-paintedShowers[i].time>5200)paintedShowers.splice(i,1);
  if(!paintedShowers.length)return;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.lineCap='round';
  for(const shower of paintedShowers){
    const age=time-shower.time;
    drawPaintedSkyEffect(shower,age);
    for(const [i,p] of shower.stars.entries()){
      const pulse=.65+.35*Math.cos(i*1.7+age*.017);
      ctx.globalAlpha=Math.min(1,Math.max(0,(3300-age)/1800))*pulse;
      sparkle(p.x*width,p.y*height,2+4*pulse,i%2?'#ffdf9c':'#dcf4ff');
    }
    for(const meteor of shower.meteors){
      const t=(age-meteor.delay)/meteor.life;
      if(t<=0||t>=1)continue;
      const x=(meteor.x+t*meteor.vx)*width,y=(meteor.y+t*meteor.vy)*height;
      const dx=meteor.vx*width,dy=meteor.vy*height;
      const length=meteor.length*Math.min(width,height)*Math.min(1,t*4);
      const scale=length/Math.hypot(dx,dy);
      const tailX=x-dx*scale,tailY=y-dy*scale;
      ctx.globalAlpha=Math.min(1,t*7,(1-t)*3.5);
      const trail=ctx.createLinearGradient(tailX,tailY,x,y);
      trail.addColorStop(0,`hsla(${meteor.hue},90%,70%,0)`);
      trail.addColorStop(.6,`hsla(${meteor.hue},95%,72%,.62)`);
      trail.addColorStop(1,'#fff9e5');
      ctx.strokeStyle=trail;ctx.lineWidth=meteor.size*.82;
      ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(x,y);ctx.stroke();
      ctx.fillStyle='#fffdf5';
      ctx.shadowColor=`hsl(${meteor.hue},95%,74%)`;ctx.shadowBlur=10;
      ctx.beginPath();ctx.arc(x,y,meteor.size*.65,0,tau);ctx.fill();
      ctx.shadowBlur=0;
    }
  }
  ctx.restore();
}
