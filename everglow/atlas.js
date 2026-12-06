const WIDTH=620, HEIGHT=680;
export function mapProjection(areas){
  const minX=Math.min(...areas.map(a=>a.x)),maxX=Math.max(...areas.map(a=>a.x));
  const minZ=Math.min(...areas.map(a=>a.z)),maxZ=Math.max(...areas.map(a=>a.z));
  const scale=Math.min((WIDTH-130)/Math.max(1,maxX-minX),(HEIGHT-165)/Math.max(1,maxZ-minZ));
  return (x,z)=>[WIDTH/2+(x-(minX+maxX)/2)*scale,HEIGHT/2+(z-(minZ+maxZ)/2)*scale];
}
const palette=['#d3a1ed','#e5c98d','#9d9ff0','#78c8e9','#a0aff6','#dda797','#89d9ba','#a7bcea','#ead2a5','#c9a2fa'];

export function drawAtlas(canvas,areas,bridges,visited,position,mapPoint=mapProjection(areas)){
  canvas.width=WIDTH*2;canvas.height=HEIGHT*2;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.scale(2,2);
  const sky=ctx.createLinearGradient(0,0,WIDTH,HEIGHT);
  sky.addColorStop(0,'#100e2d');sky.addColorStop(.52,'#22214c');sky.addColorStop(1,'#110d27');
  ctx.fillStyle=sky;ctx.fillRect(0,0,WIDTH,HEIGHT);

  let seed=481;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<12;i++){
    const x=random()*WIDTH,y=random()*HEIGHT,r=45+random()*150;
    const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,i%2?'#8067c450':'#3d9eb139');cloud.addColorStop(1,'#483e8300');
    ctx.fillStyle=cloud;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<300;i++){
    const x=random()*WIDTH,y=random()*HEIGHT;
    ctx.globalAlpha=.18+random()*.63;
    ctx.fillStyle=i%3?'#e9dcff':'#fbe0a4';ctx.fillRect(x,y,i%11?.95:2,i%11?.95:2);
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle='#ba9bd940';ctx.lineWidth=1;
  ctx.strokeRect(13,13,WIDTH-26,HEIGHT-26);
  for(const r of [32,44]){
    ctx.beginPath();ctx.arc(84,92,r,0,Math.PI*2);ctx.stroke();
  }
  ctx.fillStyle='#e2c89c';ctx.beginPath();ctx.moveTo(84,63);ctx.lineTo(94,93);ctx.lineTo(84,88);ctx.lineTo(74,93);ctx.closePath();ctx.fill();
  ctx.font='13px Georgia';ctx.textAlign='center';ctx.fillText('N',84,55);

  const byCoordinate=(x,z)=>areas.find(a=>a.x===x&&a.z===z);
  for(const [x,z,tx,tz] of bridges){
    const a=byCoordinate(x,z),b=byCoordinate(tx,tz);
    if(!a||!b)continue;
    const [ax,ay]=mapPoint(x,z),[bx,by]=mapPoint(tx,tz);
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);
    ctx.strokeStyle='#110e30';ctx.lineWidth=8;ctx.stroke();
    ctx.strokeStyle=visited.includes(a.id)&&visited.includes(b.id)?'#efca91':'#ab96cf';
    ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.stroke();ctx.setLineDash([]);
  }

  for(const [i,a] of areas.entries()){
    const [x,y]=mapPoint(a.x,a.z),r=30+Math.min(26,a.r*1.3),color=palette[i%palette.length];
    const glow=ctx.createRadialGradient(x,y,2,x,y,r*1.55);
    glow.addColorStop(0,color+'50');glow.addColorStop(1,color+'00');
    ctx.fillStyle=glow;ctx.fillRect(x-r*1.55,y-r*1.55,r*3.1,r*3.1);
    ctx.fillStyle='#191535';ctx.strokeStyle=color;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x-r*.8,y-4);ctx.lineTo(x-r*.48,y+22);ctx.lineTo(x+2,y+35);ctx.lineTo(x+r*.61,y+16);ctx.lineTo(x+r*.82,y-4);ctx.closePath();ctx.fill();ctx.stroke();
    const land=ctx.createLinearGradient(x-r,y-20,x+r,y+15);
    land.addColorStop(0,'#34345e');land.addColorStop(1,color+'a8');
    ctx.fillStyle=land;ctx.beginPath();ctx.ellipse(x,y-6,r*.82,18,-.06,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=14;
    for(let n=0;n<3;n++){
      const center=x+(n-1)*11,top=y-22-(n===1?13:0);
      ctx.beginPath();ctx.moveTo(center,top);ctx.lineTo(center+5,top+11);ctx.lineTo(center+3,top+21);ctx.lineTo(center-3,top+21);ctx.lineTo(center-5,top+11);ctx.closePath();ctx.fill();
    }
    ctx.shadowBlur=0;
  }
  const [x,y]=mapPoint(position.x,position.z);
  if(x<0||x>WIDTH||y<0||y>HEIGHT)return;
  ctx.strokeStyle='#fff4cc';ctx.fillStyle='#ffedac';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
}
