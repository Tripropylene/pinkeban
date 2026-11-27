import {areas,bridges,bridgeSpan,walls,gardenTrees,villageHouses} from './landscape.js';
import {expansionSolids,newRegions} from './expansion.js';
const spans=bridges.map(bridgeSpan);
const round=(x,z,r,h)=>[x-r,z-r,x+r,z+r,h];
const originalSolids=[
  ...walls.map((box,i)=>[...box,i<5?4.7:4.4]),
  ...gardenTrees.map(([x,z,h])=>round(x,z,h*.09,h*.75)),
  ...[-8,-5.7,5.7,8].flatMap(x=>[-33.9,-27].map(z=>round(x,z,Math.abs(x)>7?1.25:1.05,Math.abs(x)>7?15:12))),
  ...villageHouses.map(([x,z])=>[26+x-1.63,-55+z-1.33,26+x+1.63,-55+z+1.33,4]),
  ...Array.from({length:8},(_,i)=>round(-24+Math.cos(i*Math.PI/4)*5.8,25+Math.sin(i*Math.PI/4)*5.8,.43,3.6)),
  round(-33,3.5,.42,4),round(25,6.4,.43,4),round(-21,-26,.4,3.9),
  round(23,-34,2.37,11.5),round(26,-56,1.24,8),
  round(2,1,.65,.56),round(-27,-1.6,.54,1.3),
  [-30.8,-2.65,-29.2,-1.77,1],[-24.8,-2.65,-23.2,-1.77,1],
  [-24.55,-30,-23.45,-28,1.4],
  [-6.38,-34.65,6.38,-25.74,9.8,4.65],
  [-33.24,-5.31,-20.75,1.27,6.9,4.38],
  [-29.9,-32,-22.1,-26.26,6.1,3.67],
  ...villageHouses.map(([x,z])=>[26+x-1.8,-55+z-1.51,26+x+1.8,-55+z+1.51,3.9,2.24]),
];
const colliders=[...originalSolids,...newRegions.flatMap(expansionSolids)];
const bins=new Map(),cellSize=12;
for(const box of colliders){
  const [x,z,right,back]=box;
  for(let a=Math.floor((x-.6)/cellSize);a<=Math.floor((right+.6)/cellSize);a++)
    for(let b=Math.floor((z-.6)/cellSize);b<=Math.floor((back+.6)/cellSize);b++){
      const k=a+','+b;
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(box);
    }
}
const door=[-1.57,-25.77,1.57,-25.5,4.49];
const near=(x,z,box,r)=>{
  const [a,b,c,d]=box;
  return Math.hypot(x-Math.max(a,Math.min(c,x)),z-Math.max(b,Math.min(d,z)))<r;
};
export function blocked(x,z,y=0,r=.25,doorOpen=true){
  const list=bins.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))??[];
  return list.some(box=>y<box[4]&&y>=(box[5]??-Infinity)-.13&&near(x,z,box,r))||(!doorOpen&&y<door[4]&&near(x,z,door,r));
}
export function clearAbove(x,z,ground,doorOpen){
  for(let y=ground+.35;y<=24;y+=.25)if(blocked(x,z,y,.3,doorOpen))return false;
  return true;
}
const water=[
  [29,-.7,5.95],[315,-58,6.88],[251,66,6.88]
];
export function floorAt(x,z,isAvailable){
  let ground;
  if(areas.some(a=>isAvailable(a)&&Math.hypot(x-a.x,z-a.z)<a.r-.22))ground=.017;
  for(const s of spans){
    const dx=x-s.x,dz=z-s.z,along=dx*s.ux+dz*s.uz,across=dz*s.ux-dx*s.uz;
    if(along>=s.start-.07&&along<=s.end+.07&&Math.abs(across)<1)ground=.081;
  }
  if(ground===undefined)return;
  for(let i=0;i<14;i++){
    const t=i*.31;
    if(Math.abs(x-(4.1+Math.cos(t)*.96))<.27&&Math.abs(z-(-32+Math.sin(t)*.96))<.27)ground=Math.max(ground,i*.2+.12);
  }
  for(const a of newRegions.filter(a=>a.kind==='peak'||a.kind==='observatory')){
    if(Math.abs(x-a.x)<1.47){
      const i=Math.round((a.z-z)/.59);
      if(i>=0&&i<12)ground=Math.max(ground,i*.23+.24);
    }
  }
  return ground;
}
export function walkable(x,z,isAvailable,doorOpen,aboard){
  if(aboard)return Math.hypot(x-29,z+.7)<6.05;
  const y=floorAt(x,z,isAvailable);
  return y!==undefined&&!water.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)&&!blocked(x,z,y,.27,doorOpen);
}
export function cameraPosition(target,desired,previous,dt,doorOpen){
  const delta=desired.map((v,i)=>v-target[i]);
  const length=Math.hypot(...delta);
  const steps=Math.max(1,Math.ceil(length/.12));
  let distance=length;
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    const [x,y,z]=target.map((v,j)=>v+delta[j]*t);
    if(blocked(x,z,y,.34,doorOpen)){
      distance=Math.max(.15,(i-2)/steps*length);
      break;
    }
  }
  const smooth=Math.min(distance,previous+(distance-previous)*Math.min(1,dt*6));
  return {distance:smooth,eye:target.map((v,i)=>v+delta[i]*smooth/Math.max(length,.001))};
}
