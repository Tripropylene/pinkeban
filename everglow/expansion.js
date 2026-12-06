import {TAU} from './render.js';

const area=(id,name,x,z,r,kind,realm)=>({id,name,x,z,r,kind,realm,entry:[x,z+Math.min(9,r-2)]});
export const newRegions=[
  area('ivory-keep','白石城堡',-83,0,31,'keep','everglow'),
  area('spellwood','咒语森林',-130,36,30,'woods','everglow'),
  area('mist-mountain','雾脊山',-84,-64,33,'peak','everglow'),
  area('hidden-vault','月影密室',-147,-60,26,'vault','everglow'),
  area('imperial-gate','千年宫阙 · 皇城',246,9,33,'gate','eastern'),
  area('imperial-hall','宫殿群',246,-57,32,'hall','eastern'),
  area('market','长安街市',306,9,29,'market','eastern'),
  area('archive','藏书阁',188,9,28,'archive','eastern'),
  area('royal-garden','御花园',243,72,28,'garden','eastern'),
  area('bamboo','竹林',179,67,29,'bamboo','eastern'),
  area('peach','桃花谷',306,70,30,'peach','eastern'),
  area('lotus','莲花湖',307,-52,28,'lake','eastern'),
  area('school','古代书院',184,-51,28,'school','eastern'),
  area('east-star','观星台',246,-122,30,'observatory','eastern'),
  area('temple','山间寺院',311,-117,32,'temple','eastern'),
  area('underpalace','月门地宫',181,-115,27,'crypt','eastern'),
];
const byId=new Map(newRegions.map(a=>[a.id,a]));
const link=(a,b)=>[a.x,a.z,b.x,b.z];
export const newBridges=[
  [-27,0,-83,0],[-83,0,-130,36],[-83,0,-84,-64],[-84,-64,-147,-60],
  ...[
    ['imperial-gate','imperial-hall'],['imperial-gate','market'],['imperial-gate','archive'],['imperial-gate','royal-garden'],
    ['archive','bamboo'],['archive','school'],['market','peach'],['market','lotus'],
    ['imperial-hall','east-star'],['lotus','temple'],['school','underpalace'],
  ].map(([a,b])=>link(byId.get(a),byId.get(b)))
];
const jade=[.26,.58,.52], gold=[.96,.68,.29], red=[.56,.16,.23], redLight=[.77,.29,.26], tile=[.17,.26,.39];
const ivory=[.78,.68,.57], dark=[.18,.14,.23], iris=[.38,.32,.62], rose=[.88,.48,.66], pink=[.92,.55,.75], green=[.27,.48,.4];
const easternHalls=new Set(['gate','hall','archive','school','temple','crypt']);
const westernHalls=new Set(['keep','vault']);
function halls(a){
  const {x,z,kind}=a;
  if(easternHalls.has(kind)){
    const main={x,z:z-7,w:kind==='hall'?18:12,d:kind==='hall'?11:8};
    if(kind==='hall'||kind==='gate')return [main,{x:x-15,z:z-12,w:9,d:7},{x:x+15,z:z-12,w:9,d:7}];
    return [main];
  }
  if(kind==='market')return [-1,1].flatMap(side=>[-12,-3,6,15].map(dz=>({x:x+side*9,z:z+dz,w:6,d:4.8})));
  if(westernHalls.has(kind))return [{x,z:z-9,w:13,d:9}];
  return [];
}
function trees(a){
  if(['lake','observatory','market'].includes(a.kind))return [];
  return Array.from({length:10},(_,i)=>{
    const angle=(i+.32)*TAU/10, radius=a.r*(i%2?.70:.78);
    return [a.x+Math.cos(angle)*radius,a.z+Math.sin(angle)*radius,3.6+(i%4)*.8];
  });
}
export function expansionSolids(a){
  const result=[];
  for(const {x,z,w,d} of halls(a)){
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2;
    result.push([l,b,r,b+.32,4.7],[l,b,l+.32,f,4.7],[r-.32,b,r,f,4.7],[l,f-.34,x-1.35,f,4.7],[x+1.35,f-.34,r,f,4.7],[l-.48,b-.55,r+.48,f+.55,a.realm==='eastern'?7.2:8.1,3.93]);
  }
  for(const [x,z,h] of trees(a))result.push([x-h*.09,z-h*.09,x+h*.09,z+h*.09,h*.75]);
  if(a.kind==='observatory'||a.kind==='peak')result.push([a.x-1.08,a.z-9.1,a.x+1.08,a.z-6.9,4.5]);
  return result;
}
function lantern(m,x,z,y=0,light=gold){
  m.beam([x,y,z],[x,y+2.8,z],.073,dark);
  m.beam([x,y+2.8,z],[x+.36,y+2.8,z],.055,gold);
  m.lathe(x+.36,y+2.28,z,[[0,0],[.07,.19],[.4,.24],[.58,.12],[.64,0]],light,.92,9);
}
function roof(m,x,y,z,w,d,tint,rise=2){
  const point=(side,step,u)=>{
    const t=step/8,width=w/2*(1-t*.39),depth=d/2*(1-t);
    return [x+u*width,y+rise*t*t+.28*Math.pow(Math.abs(u),8)*(1-t),z+side*depth];
  };
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      m.quad(point(side,i,-1),point(side,i,1),point(side,i+1,1),point(side,i+1,-1),tint);
      for(const u of [-1,1])m.beam(point(side,i,u),point(side,i+1,u),.068,gold);
    }
    for(let u=-.9;u<.92;u+=.12)for(let i=0;i<8;i+=2)
      m.beam(point(side,i,u),point(side,i+2,u),.032,[.32,.35,.49],0,4);
    for(let i=-1;i<.99;i+=.1)m.beam(point(side,0,i),point(side,0,i+.1),.062,gold,0,5);
  }
  m.beam(point(1,8,-1),point(1,8,1),.13,gold);
  for(const u of [-1,1]){
    const p=point(1,8,u);
    m.beam(p,[p[0]+u*.6,p[1]+.53,p[2]],.10,gold);
  }
}
function panelWall(m,x,z,w,d){
  m.box(x,0,z,w,3.9,d,red);
  for(let y=.31;y<3.9;y+=.7)m.box(x,y,z,w+.025,.05,d+.025,redLight);
}
function orientalHall(m,h,doubleRoof){
  const {x,z,w,d}=h;
  const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2;
  panelWall(m,x,b+.16,w,.32);
  for(const side of [-1,1]){
    panelWall(m,x+side*(w/2-.16),z,.32,d);
    const width=w/2-1.35;
    panelWall(m,x+side*(1.35+width/2),f-.16,width,.32);
    for(let i=0;i<3;i++){
      const sx=x+side*(2.05+i*(w/2-2.05)/3);
      m.box(sx,1.28,f+.02,.64,1.52,.045,[.97,.62,.25],.64);
      for(const dx of [-.23,0,.23])m.box(sx+dx,1.24,f+.068,.04,1.64,.04,dark);
      for(let y=1.47;y<2.8;y+=.34)m.box(sx,y,f+.075,.67,.04,.04,red);
    }
  }
  m.box(x,3.74,f-.17,2.74,.39,.34,red);
  m.box(x,.018,z,w,.09,d,ivory);
  roof(m,x,3.94,z,w+1.35,d+1.4,tile,1.8);
  if(doubleRoof){
    m.box(x,4.55,z,w*.68,.91,d*.63,red);
    roof(m,x,5.45,z,w*.76,d*.73,tile,1.46);
  }
  for(const side of [-1,1])lantern(m,x+side*2.04,f+1.0);
}
function court(m,a){
  const {x,z,r}=a;
  for(let i=-Math.floor(r*.72);i<Math.floor(r*.72);i++){
    m.box(x,.019,z+i,2.55,.032,.94,i%3===0?[.61,.63,.63]:[.58,.53,.55]);
  }
  for(const sign of [-1,1])for(let i=-1;i<2;i++)lantern(m,x+sign*3,z+i*11+4);
}
export function buildExpansion(m,a,helpers){
  const {x,z,kind,realm}=a;
  const {tree,window,stoneWall,gable,spire,water,flower,patch,books}=helpers;
  court(m,a);
  for(const [px,pz,h] of trees(a)){
    if(kind==='bamboo'){
      for(let j=0;j<5;j++){
        const bx=px+(j-2)*.31,top=h*(.7+j*.1);
        m.beam([bx,0,pz],[bx+.2,top,pz],.056,jade);
        for(let y=.5;y<top;y+=.58){
          m.lathe(bx+.2*y/top,y,pz,[[0,.075],[.06,.075]],gold,0,5);
          m.tri([bx,y,pz],[bx+.59,y+.37,pz+.41],[bx+.29,y+.18,pz-.25],green);
        }
      }
    }else tree(m,px,pz,h,kind==='peach'||kind==='garden'?pink:realm==='eastern'?green:iris);
  }
  for(const h of halls(a)){
    if(realm==='eastern')orientalHall(m,h,kind!=='market');
    else{
      const {x,z,w,d}=h;
      stoneWall(m,x,z-d/2,w,.35,4.7);
      for(const side of [-1,1]){
        stoneWall(m,x+side*w/2,z,.32,d,4.7);
        stoneWall(m,x+side*(w/4+.675),z+d/2,w/2-1.35,.34,4.7);
        spire(m,x+side*(w/2+1.65),z-1,1.18,8);
        window(m,x+side*3.45,1.1,z+d/2+.18,1.3,3.05);
      }
      gable(m,x,z,w+1,d+.5,4.7,3.3);
    }
  }
  if(kind==='archive'||kind==='school'){
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const sx=x+side*3.4,sz=z-9+i*.77;
      m.box(sx,.03,sz,.44,1.74,.68,dark);
      for(let y=.22;y<1.7;y+=.46)m.box(sx-.24,y,sz,.18,.25,.55,i%2?gold:redLight);
    }
  }
  if(kind==='lake'||kind==='garden'){
    patch(m,x+8,z-6,7.4,jade,.016);
    water(m,x+8,z-6,7);
    for(let i=0;i<22;i++){
      const t=i*TAU/22;
      flower(m,x+8+Math.cos(t)*6.1,z-6+Math.sin(t)*6.1,.58,i%2?rose:pink,.09);
    }
  }
  if(kind==='peak'||kind==='observatory'){
    for(let i=0;i<12;i++){
      const py=i*.23,pz=z+i*-.59;
      m.box(x,py,pz,3,.24,.62,ivory);
    }
    m.lathe(x,0,z-8,[[0,1.4],[.5,1.1],[3,1.1],[3.12,1.4]],ivory,0,20);
    m.lathe(x,3.51,z-8,[[-.34,0],[0,.35],[.34,0]],gold,.85,10);
    for(let i=0;i<6;i++){
      const px=x+Math.cos(i*TAU/6)*13,pz=z+Math.sin(i*TAU/6)*13;
      m.lathe(px,-1,pz,[[0,4.9],[2.2,4],[5.4,2.4],[7.2+(i%3)*2,0]],i%2?tile:iris,0,10);
    }
  }
  if(!['market','bamboo','lake'].includes(kind)){
    for(let i=0;i<55;i++){
      const ang=i*2.39996,r=7+(i%18)*.74;
      const px=x+Math.cos(ang)*r,pz=z+Math.sin(ang)*r;
      if(Math.abs(px-x)>3)flower(m,px,pz,.36+(i%6)*.07,i%3?natureColor(realm):pink);
    }
  }
}
function natureColor(realm){return realm==='eastern'?jade:iris}
