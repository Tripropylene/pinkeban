import {mesh,TAU} from './render.js';
import {newRegions,newBridges,buildExpansion} from './expansion.js';
const stone=[.58,.52,.69], ivory=[.82,.71,.78], gold=[.95,.66,.28], roof=[.21,.22,.47], glass=[.37,.26,.68], amber=[1,.69,.29];
const moss=[.21,.33,.29], bark=[.29,.16,.25], pink=[.94,.51,.77], violet=[.62,.43,.89], blue=[.49,.65,.94];
export const originalAreas=[
  {id:'garden',name:'星语花园',x:0,z:0,r:13,entry:[0,7]},
  {id:'academy',name:'中央魔法学院',x:0,z:-31,r:15,entry:[0,-22]},
  {id:'library',name:'永恒图书馆',x:-27,z:0,r:12,entry:[-22,1]},
  {id:'lake',name:'月光湖泊',x:27,z:0,r:12,entry:[22,2]},
  {id:'tower',name:'星空天文塔',x:23,z:-32,r:9,entry:[21,-27]},
  {id:'house',name:'私人小屋',x:-26,z:-28,r:9,entry:[-25,-24]},
  {id:'greenhouse',name:'魔法温室',x:26,z:25,r:9,entry:[25,21]},
  {id:'forest',name:'秘密森林',x:-24,z:25,r:9,entry:[-23,21]},
  {id:'village',name:'云端村落',x:26,z:-55,r:10,entry:[25,-49]},
  {id:'forgotten',name:'遗忘之岛',x:4,z:29,r:8,entry:[4,26]}
];
export const areas=[...originalAreas,...newRegions];
export const bridges=[[0,0,0,-31],[0,0,-27,0],[0,0,27,0],[0,-31,23,-32],[0,-31,-26,-28],[27,0,26,25],[-27,0,-24,25],[23,-32,26,-55],...newBridges];
export const walls=[
  [-6.3,-34.6,6.3,-34],[-6.3,-34.6,-5.7,-26],[5.7,-34.6,6.3,-26],[-6.3,-26.5,-1.6,-25.8],[1.6,-26.5,6.3,-25.8],
  [-33,-5,-32.4,1],[-22,-5,-21.4,-1],[-33,-5.3,-21.4,-4.7],
  [-30,-32,-29.4,-27],[-22.6,-32,-22,-27],[-30,-32,-22,-31.5]
];
let seed=57;
const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const choose=list=>list[Math.floor(rand()*list.length)];
export const gardenTrees=[[-6,4,5.8,pink],[6,-5,5.7,violet],[-7,-6,4.4,violet],[7,6,4.2,pink],[-5,8,3.2,blue]];
export const villageHouses=[[-4,-2],[4,-2],[-4,3],[4,3],[0,-6]];
function lamp(m,x,y,z){
  m.lathe(x,y,z,[[0,.31],[.15,.23],[.35,.095],[2.46,.095],[2.53,.26]],gold,0,8);
  m.lathe(x,y+2.51,z,[[0,.19],[.17,.32],[.62,.23],[.65,0]],amber,.85,8);
  m.lathe(x,y+3.15,z,[[0,.28],[.23,.11],[.34,0]],roof,0,8);
}
function arch(m,x,y,z,w,h,color=ivory){
  const pts=[[-1,0],[-1,.62],[-.8,.78],[-.51,.91],[0,1],[.51,.91],[.8,.78],[1,.62],[1,0]];
  for(let i=1;i<pts.length;i++)m.beam(...[pts[i-1],pts[i]].map(([a,b])=>[x+a*w/2,y+b*h,z]),.09,color);
}
function window(m,x,y,z,w,h){
  m.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h*.62,z],[x-w/2,y+h*.62,z],glass,.48);
  m.tri([x-w/2,y+h*.62,z],[x+w/2,y+h*.62,z],[x,y+h,z],amber,.7);
  arch(m,x,y,z+.04,w,h,gold);
  m.beam([x,y,z+.06],[x,y+h*.93,z+.06],.033,gold);
  m.beam([x-w/2,y+h*.48,z+.06],[x+w/2,y+h*.48,z+.06],.035,gold);
}
function spire(m,x,z,r,h){
  m.lathe(x,0,z,[[0,r*1.18],[.65,r*1.18],[.85,r],[h-.8,r],[h-.65,r*1.12],[h,r*1.12]],stone,0,12);
  m.lathe(x,h,z,[[0,r*1.22],[.22,r*1.12],[h*.34,r*.41],[h*.58,0]],roof,0,12);
  m.beam([x,h*1.57,z],[x,h*1.69,z],.045,gold,.4);
  for(const y of [h*.32,h*.66])window(m,x,y,z+r,.55,h*.17);
  for(let a=0;a<12;a++){
    const t=a*TAU/12;
    m.beam([x+Math.cos(t)*r*.99,.85,z+Math.sin(t)*r*.99],[x+Math.cos(t)*r*.99,h-.7,z+Math.sin(t)*r*.99],.075,ivory);
  }
}
function stoneWall(m,x,z,w,d,h){
  m.box(x,0,z,w,h,d,stone);
  for(let y=.43;y<h;y+=.53)m.box(x,y,z,w+.065,.034,d+.065,ivory);
}
function gable(m,x,z,w,d,h,rise){
  const a=[x-w/2,h,z-d/2],b=[x+w/2,h,z-d/2],c=[x+w/2,h,z+d/2],e=[x-w/2,h,z+d/2],f=[x,h+rise,z-d/2],g=[x,h+rise,z+d/2];
  m.quad(a,e,g,f,roof);m.quad(b,c,g,f,roof);m.tri(a,b,f,stone);m.tri(e,c,g,stone);
  m.beam(f,g,.11,gold);m.beam(e,g,.1,ivory);m.beam(c,g,.1,ivory);
  for(let step=1;step<8;step++){
    const t=step/8,y=h+t*rise,dx=(1-t)*w/2;
    for(const sign of [-1,1])m.beam([x+sign*dx,y,z-d/2],[x+sign*dx,y,z+d/2],.032,[.33,.32,.6]);
  }
}
function island(m,a,detail=true){
  const {x,z,r}=a;
  m.lathe(x,0,z,[[-r*.89,0],[-r*.66,r*.41],[-r*.35,r*.77],[-.35,r],[0,r*.98],[0,0]],[.29,.26,.44],0,detail?34:13);
  m.lathe(x,0,z,[[-.36,r*.99],[-.09,r],[.015,r*.98],[.015,0]],moss,0,detail?34:13);
  if(detail)for(let i=0;i<16;i++){
    const t=i*TAU/16,dx=Math.cos(t),dz=Math.sin(t);
    m.tri([x+dx*r,-.35,z+dz*r],[x+Math.cos(t+.15)*r*.95,-1.7,z+Math.sin(t+.15)*r*.95],[x+dx*r*.63,-r*.51,z+dz*r*.63],choose([stone,roof,bark]));
  }
}
function tree(m,x,z,h,c){
  const top=[x+.12,h*.68,z];
  m.beam([x,0,z],top,h*.074,bark);
  m.beam([x+.02,0,z+.07],[x+.19,h*.65,z+.1],h*.015,gold,.2);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,dx=Math.cos(a)*h*.32,dz=Math.sin(a)*h*.32;
    const tip=[x+dx,h*(.73+rand()*.21),z+dz];
    m.beam([x,h*.43,z],tip,h*.029,bark);
    for(let j=0;j<4;j++){
      const a=tip[0]+(rand()-.5)*h*.39,b=tip[1]+(rand()-.3)*h*.25,d=tip[2]+(rand()-.5)*h*.39;
      m.ball(a,b,d,h*(.11+rand()*.075),choose([c,c,c,violet]),.19,.62);
      for(let k=0;k<5;k++){
        const theta=rand()*TAU,r=h*(.1+rand()*.075);
        const px=a+Math.cos(theta)*r,pz=d+Math.sin(theta)*r,py=b+h*(rand()-.4)*.10;
        m.lathe(px,py,pz,[[-.05,0],[0,.13],[.09,0]],choose([c,pink,blue]),.46,6);
      }
    }
  }
}
function flower(m,x,z,h,c,y=0){
  m.beam([x,y,z],[x,y+h,z],h*.041,moss,0,4);
  for(let j=0;j<5;j++){
    const a=j*TAU/5,dx=Math.cos(a)*h*.21,dz=Math.sin(a)*h*.21;
    m.tri([x,y+h,z],[x+dx+dz*.4,y+h*1.19,z+dz-dx*.4],[x+dx-dz*.4,y+h*1.19,z+dz+dx*.4],c,.34);
    m.tri([x+dx+dz*.4,y+h*1.19,z+dz-dx*.4],[x+dx*1.55,y+h*1.27,z+dz*1.55],[x+dx-dz*.4,y+h*1.19,z+dz+dx*.4],c,.48);
  }
  m.lathe(x,y+h,z,[[0,0],[.02,h*.087],[.08,0]],gold,.85,6);
}
function books(m){
  for(let i=0;i<5;i++){
    if(i===2)continue; // Leave the library’s central bay open for the stained window.
    const x=-31.3+i*1.8;
    m.box(x,0,-4.38,1.66,3.8,.48,bark);
    for(let y=.24;y<3.5;y+=.67){
      m.box(x,y,-4.18,1.62,.085,.57,gold);
      for(let j=0;j<8;j++)m.box(x-.72+j*.184,y+.08,-4.05,.14,.26+rand()*.3,.27,choose([violet,rose,gold,roof,blue]));
    }
  }
}
const rose=[.75,.31,.55];
function book(m,x,y,z){
  m.box(x,y,z,1.13,.12,.72,roof);
  for(let side of [-1,1]){
    const a=[x,y+.12,z-.34],b=[x,y+.12,z+.34],c=[x+side*.54,y+.21,z+.34],d=[x+side*.54,y+.21,z-.34];
    m.quad(a,b,c,d,ivory,.36);
    for(let i=1;i<6;i++)m.beam([x+side*.11,y+.15+i*.006,z-.3+i*.096],[x+side*.46,y+.204+i*.006,z-.3+i*.096],.008,rose,0,4);
  }
}
function patch(m,x,z,r,c,y=.025){
  m.lathe(x,y,z,[[0,r],[0,0]],c,0,24);
}
function terrainPath(m,x,z,dx,dz){
  const d=Math.hypot(dx,dz),nx=-dz/d,nz=dx/d;
  for(let i=0;i<=d;i+=.66){
    const a=x+i*dx/d,b=z+i*dz/d;
    for(let side of [-1,1])m.box(a+nx*side*.49,.025,b+nz*side*.49,.88,.04,.58,choose([stone,ivory,[.68,.59,.65]]));
  }
}
export function bridgeSpan([x,z,toX,toZ]){
  const length=Math.hypot(toX-x,toZ-z);
  const a=areas.find(o=>o.x===x&&o.z===z),b=areas.find(o=>o.x===toX&&o.z===toZ);
  return {x,z,ux:(toX-x)/length,uz:(toZ-z)/length,start:a.r-2,end:length-b.r+2};
}

function buildBridge(m,link){
  const {x,z,ux,uz,start,end}=bridgeSpan(link);
  if(end<=start)return;
  const point=(i,side,y)=>[x+i*ux-uz*side,y,z+i*uz+ux*side];
  m.quad(point(start,-1.25,.08),point(end,-1.25,.08),point(end,1.25,.08),point(start,1.25,.08),ivory);
  for(const s of [-1.25,1.25]){
    m.beam(point(start,s,.82),point(end,s,.82),.075,gold);
    for(let i=start;i<end;i+=.69)m.beam(point(i,s,-.09),point(i,s,.82),.047,stone);
    for(let i=start;i<end;i+=1.2){
      const p=point(i,s,-.24),q=point(Math.min(i+1.2,end),s,-.24);
      m.beam(p,q,.23,stone);
      const y=-.6-Math.sin((i-start)/Math.max(end-start,.1)*Math.PI)*2.4;
      m.beam([p[0],y,p[2]],[q[0],y,q[2]],.23,stone);
    }
  }
}
function water(m,x,z,r){
  for(let ring=0;ring<12;ring++)for(let i=0;i<36;i++){
    const p=(j,k)=>[x+Math.cos(k*TAU/36)*r*j/12,.06,z+Math.sin(k*TAU/36)*r*j/12];
    m.quad(p(ring,i),p(ring,i+1),p(ring+1,i+1),p(ring+1,i),[.12,.47+ring*.008,.62],.44,1);
  }
}
function fall(m,x,z,depth){
  for(let i=0;i<9;i++){
    const v=x+i*.14;
    m.quad([v,.03,z],[v+.125,.03,z],[v+.156,-depth,z+.27],[v-.047,-depth,z+.24],choose([blue,[.35,.72,.95],[.67,.83,.94]]),.47,1);
  }
}
export const objects=[
  {id:'flower',name:'聆听星语花',x:2,z:1},{id:'plant',name:'照料自己的花园',x:-3,z:-2},{id:'tree',name:'唤醒樱花树',x:-6,z:4},
  {id:'owl',name:'听猫头鹰读信',x:4,z:-3},{id:'book',name:'打开漂浮魔法书',x:-27,z:-1.6},
  {id:'candle',name:'点亮大厅烛火',x:0,z:-30},{id:'lake',name:'触碰湖面',x:23,z:2},
  {id:'boat',name:'乘坐许愿小船',x:24,z:5},{id:'stars',name:'绘制星座',x:23,z:-31},
  {id:'house',name:'布置私人小屋',x:-26,z:-29},{id:'chest',name:'打开古老宝箱',x:4,z:29},
  {id:'greenhouse',name:'浇灌温室幼苗',x:26,z:24},{id:'forest',name:'查看森林里的足迹',x:-24,z:25},
  {id:'village',name:'敲响村落钟楼',x:26,z:-56},
  {id:'portal',name:'穿过星尘门',x:3.5,z:10}
];
export function makeArea(a){
  seed=57+Math.abs(a.x*177+a.z*59);
  const m=mesh();
  island(m,a);
  if(a.kind){
    buildExpansion(m,a,{tree,window,stoneWall,gable,spire,water,flower,patch,books});
    return m;
  }
  if(a.id==='garden'){
    terrainPath(m,0,-12,0,23);terrainPath(m,-12,0,24,0);
    for(const p of gardenTrees)tree(m,...p);
    for(const [x,z,r] of [[-7,4,3.2],[7,5,3],[-7,-6,2.9],[7,-5,2.8],[-3,-3,1.5]])patch(m,x,z,r,[.31,.29,.46],.021);
    for(let i=0;i<560;i++){
      const x=(rand()-.5)*24,z=(rand()-.5)*24;
      if(Math.hypot(x,z)<12.5&&Math.abs(x)>1&&Math.abs(z)>1)flower(m,x,z,.25+rand()*.48,choose([pink,violet,blue]));
    }
    for(const x of [-2,2]) for(const z of [-10,-5,5,10])lamp(m,x,0,z);
    for(let i=0;i<3;i++)m.lathe(2,0,1,[[i*.19,.68-i*.15],[(i+1)*.19,.68-i*.15],[(i+1)*.19,0]],ivory,0,20);
    flower(m,2,1,1.35,pink,.48);
    for(let i=0;i<5;i++)patch(m,-4+i*.54,-2.6,.25,gold);
    arch(m,3.5,0,10,2.1,3.6,gold);
    lamp(m,5,0,9);
    m.box(4,0,-3,.42,1.05,.42,bark);
  }else if(a.id==='academy'){
    terrainPath(m,0,-25,0,8);
    for(const [x1,z1,x2,z2] of walls.slice(0,5))stoneWall(m,(x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,4.65);
    m.box(0,4.5,-26.18,12.5,.8,.55,stone);
    gable(m,0,-30.2,12.6,8.8,5.29,4.4);
    for(const x of [-8,-5.7,5.7,8])for(const z of [-33.9,-27])spire(m,x,z,Math.abs(x)>7?1.24:1.03,Math.abs(x)>7?9.9:7.8);
    for(const x of [-4.7,-3.13,3.13,4.7])window(m,x,1.4,-25.78,.76,2.9);
    for(const x of [-4.7,-2.8,0,2.8,4.7])window(m,x,1.05,-33.94,.82,3.2);
    arch(m,0,0,-25.74,3.2,4.5,gold);
    window(m,0,5.25,-25.77,1.54,3);
    for(const x of [-4,4])for(const z of [-30,-23])lamp(m,x,0,z);
    for(let i=0;i<14;i++){
      const t=i*.31;
      m.box(4.1+Math.cos(t)*.96,i*.20,-32+Math.sin(t)*.96,.56,.12,.55,ivory);
    }
  }else if(a.id==='library'){
    books(m);
    for(let x=-33;x<=-21;x+=2.4){
      m.lathe(x,0,1,[[0,.35],[.24,.31],[.36,.19],[4.05,.19],[4.16,.33],[4.42,.33]],ivory);
      arch(m,x+1.2,2.25,1,2.4,2.2,gold);
    }
    gable(m,-27,-2,12.4,6.5,4.4,2.5);
    for(const x of [-32,-22.5])lamp(m,x,0,2.3);
    m.lathe(-27,0,-1.6,[[0,.64],[.23,.62],[.34,.22],[1.15,.21],[1.28,.62]],gold);
    for(const x of [-30,-24]){
      m.box(x,.84,-2.2,1.6,.16,.83,bark);
      for(const s of [-1,1])m.box(x+s*.63,0,-2.2,.13,.85,.56,gold);
      book(m,x,.99,-2.2);
    }
    tree(m,-33,3.5,4.3,blue);
  }else if(a.id==='lake'){
    water(m,29,-.7,6.1);
    fall(m,37.5,2.3,7.8);
    for(let i=0;i<39;i++){
      const t=i*TAU/39;
      flower(m,29+Math.cos(t)*6.3,-.7+Math.sin(t)*6.3,.43,choose([pink,blue,violet]));
    }
    for(const p of [[29,1],[31,3],[26,-3],[32,-2]])flower(m,p[0],p[1],.36,pink,.04);
    for(const p of [[23,4],[29,6],[25,-5]])lamp(m,p[0],0,p[1]);
    tree(m,25,6.4,4.2,pink);
  }else if(a.id==='tower'){
    spire(m,a.x,a.z-2,2.4,7.4);
    for(let j=0;j<4;j++){
      const x=a.x+Math.cos(j*TAU/4)*1.4,z=a.z+Math.sin(j*TAU/4)*1.4;
      m.beam([x,0,z],[a.x,1.88,a.z],.1,gold);
    }
    m.beam([a.x-.72,1.7,a.z+.52],[a.x+1.2,2.7,a.z-.88],.29,glass,.2);
    m.beam([a.x+.92,2.58,a.z-.71],[a.x+1.22,2.72,a.z-.92],.36,gold);
    lamp(m,20.5,0,-28);
  }else if(a.id==='house'){
    const {x,z}=a;
    stoneWall(m,x-3.7,z-1.2,.55,5.2,3.7);stoneWall(m,x+3.7,z-1.2,.55,5.2,3.7);stoneWall(m,x,z-3.8,7.5,.55,3.7);
    gable(m,x,z-1.2,7.6,5.6,3.7,2.4);
    m.box(x+2.5,3.5,z-1.3,.64,2.4,.7,stone);
    arch(m,x,0,z+1.63,2.8,3.4,gold);
    m.box(x+2,0,z-1,1.1,1.1,1.9,bark);m.box(x+2,1.1,z-1,1.05,.18,1.8,violet);
    lamp(m,x-2,0,z+2.8);tree(m,x+5,z+2,3.9,pink);
  }else if(a.id==='greenhouse'){
    const {x,z}=a;
    patch(m,x,z,4.3,ivory);
    for(let n=0;n<12;n++){
      const t=n*TAU/12,nx=x+Math.cos(t)*4.1,nz=z+Math.sin(t)*4.1;
      m.beam([nx,0,nz],[nx,3,nz],.075,gold);
      for(let j=0;j<8;j++){
        const p=k=>[x+Math.cos(t)*Math.cos(k*.196)*4.1,3+Math.sin(k*.196)*2.5,z+Math.sin(t)*Math.cos(k*.196)*4.1];
        m.beam(p(j),p(j+1),.045,gold);
      }
    }
    for(const y of [3,3.85,4.7]){
      const rad=4.1*Math.sqrt(Math.max(0,1-((y-3)/2.5)**2));
      m.lathe(x,y,z,[[0,rad],[.055,rad]],gold,0,32);
    }
    lamp(m,x-3,0,z+4.6);lamp(m,x+3,0,z+4.6);
    for(let i=0;i<32;i++){
      const t=i*TAU/16,r=i<16?3.1:1.9;
      flower(m,x+Math.cos(t)*r,z+Math.sin(t)*r,.62+rand()*.5,choose([blue,pink,violet]));
    }
    m.lathe(x,0,z,[[0,.66],[.23,.75],[.63,.85],[.65,.9],[.71,.9]],ivory);
  }else if(a.id==='forest'){
    const {x,z}=a;
    for(let i=0;i<8;i++){
      const t=i*TAU/8;
      tree(m,x+Math.cos(t)*5.8,z+Math.sin(t)*5.8,3.2+rand()*1.7,choose([blue,violet]));
    }
    for(let i=0;i<36;i++){
      const t=rand()*TAU,r=1.1+rand()*5.5,px=x+Math.cos(t)*r,pz=z+Math.sin(t)*r;
      const h=.35+rand()*.47;
      m.lathe(px,0,pz,[[0,.055],[h,.072],[h,.3],[h+.18,.21],[h+.23,0]],choose([pink,violet,blue]),.48,9);
    }
    arch(m,x,0,z-3.4,2.4,2.9,stone);
  }else if(a.id==='village'){
    const {x,z}=a;
    terrainPath(m,x,z+8,0,-15);
    for(const [dx,dz] of villageHouses){
      stoneWall(m,x+dx,z+dz,3.25,2.65,2.26);
      gable(m,x+dx,z+dz,3.6,2.95,2.26,1.64);
      for(const wx of [-.85,.85])window(m,x+dx+wx,.62,z+dz+1.342,.54,1.1);
    }
    spire(m,x,z-1,1.35,5.9);
    m.lathe(x,3.7,z+.37,[[0,.05],[.12,.28],[.58,.36],[.64,.18]],gold,.29);
    for(const a of [-1.7,1.7])lamp(m,x+a,0,z+3);
  }else{
    for(let i=0;i<15;i++){const t=i*TAU/15; flower(m,a.x+Math.cos(t)*3,a.z+Math.sin(t)*3,.74,blue);}
    arch(m,4,0,30,3.2,3.6,gold);
    m.box(4,.18,29,1.3,.7,.74,roof);m.box(4,.88,29,1.35,.14,.78,gold);
  }
  return m;
}

export function makeBridge(link){
  const m=mesh();
  buildBridge(m,link);
  return m;
}
export function makeDistance(){
  seed=1943;
  const distant=mesh();
  for(let i=0;i<28;i++){
    const t=i*TAU/28,r=47+rand()*47,x=Math.sin(t)*r,z=Math.cos(t)*r-13,size=2+rand()*5;
    if(areas.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+size+3))continue;
    island(distant,{x,z,r:size},false);
    for(let j=0;j<3;j++)spire(distant,x+(j-1)*size*.48,z,.34+rand()*.53,1+rand()*size*1.06);
    if(i%3===0)fall(distant,x,z+size*.9,size*1.2);
  }
  for(let i=0;i<650;i++){
    const x=(rand()-.5)*270,z=(rand()-.5)*270,y=14+rand()*103,s=.04+rand()*.13;
    distant.tri([x-s,y,z],[x+s,y,z],[x,y+s*2,z],choose([ivory,blue,pink,gold]),.7);
  }
  for(let i=0;i<100;i++){
    const x=(rand()-.5)*175,z=(rand()-.5)*170,y=-15-rand()*10;
    distant.ball(x,y,z,2+rand()*6,choose([[.45,.42,.66],[.58,.49,.7],[.37,.37,.6]]),.11,.32);
  }
  distant.ball(-34,36,-71,5.1,[.92,.85,.94],.65);
  return distant;
}
export function makeProps(){
  const avatar=mesh(),body=[.36,.22,.57], skin=[.94,.72,.62];
  avatar.lathe(0,.16,0,[[0,.41],[.22,.34],[.65,.24],[.82,.15]],body,0,14);
  avatar.ball(0,1,0,.23,skin);
  avatar.lathe(0,1.17,0,[[0,0],[0,.37],[.07,.38],[.09,.23],[.33,.16],[.49,0]],roof,0,14);
  avatar.box(0,1.26,.2,.12,.075,.04,gold,.22);
  avatar.ball(0,.79,.19,.075,gold,.4);
  const boot=mesh();boot.ball(0,.08,0,.115,roof,0,.69);
  const floatBook=mesh();book(floatBook,0,0,0);
  const seedling=mesh();flower(seedling,0,0,.53,blue);
  const bloom=mesh();flower(bloom,0,0,.97,pink);
  const spark=mesh();spark.lathe(0,0,0,[[-.09,0],[0,.075],[.09,0]],gold,.8,5);
  const boat=mesh();boat.lathe(0,0,0,[[0,.4],[.15,.67],[.27,.72]],roof,0,14);
  boat.lathe(0,.22,0,[[0,.715],[.06,.725],[.09,.67]],gold,0,14);
  boat.box(0,.19,0,.98,.07,.33,bark);
  const owl=mesh();owl.ball(0,.25,0,.24,violet,0,1.26);
  owl.ball(0,.55,0,.22,ivory);
  for(const i of [-1,1]){owl.ball(i*.09,.57,.18,.067,roof);owl.ball(i*.19,.25,0,.115,blue,0,1.6);}
  owl.ball(0,.49,.21,.057,gold,.4);
  const ripple=mesh();
  ripple.lathe(0,.1,0,[[0,.91],[.018,.96],[0,1.02]],blue,.7,36);
  const shadow=mesh();patch(shadow,0,0,.49,[.104,.091,.15],.002);
  const door=mesh();
  door.box(0,0,0,3.14,4.49,.22,bark);
  for(const x of [-1.44,-.77,0,.77,1.44])door.box(x,.12,.124,.04,4.24,.046,gold);
  for(const x of [-.18,.18])door.ball(x,1.62,.16,.085,gold);
  const portal=mesh();arch(portal,0,0,0,2.6,3.7,gold);
  portal.lathe(0,.035,0,[[0,1.42],[.12,1.42],[.12,0]],glass,.66,20);
  const scholar=mesh();
  scholar.lathe(0,.13,0,[[0,.38],[.45,.31],[.78,.24],[.87,.1]],rose,0,14);
  scholar.ball(0,1.02,0,.23,skin);
  scholar.lathe(0,1.17,0,[[0,.22],[.15,.2],[.29,.11],[.32,0]],bark,0,14);
  scholar.box(0,.46,.24,.52,.09,.06,gold);
  return {avatar,boot,floatBook,seedling,bloom,spark,boat,owl,ripple,shadow,door,portal,scholar};
}
