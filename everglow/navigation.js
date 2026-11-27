const directions=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
const spacing=.65;
function push(heap,node){
  let i=heap.length;heap.push(node);
  while(i){
    const p=(i-1)>>1;
    if(heap[p].score<=node.score)break;
    heap[i]=heap[p];i=p;
  }
  heap[i]=node;
}
function pop(heap){
  const top=heap[0],tail=heap.pop();
  if(!heap.length)return top;
  let i=0;
  while(i*2+1<heap.length){
    let c=i*2+1;
    if(c+1<heap.length&&heap[c+1].score<heap[c].score)c++;
    if(tail.score<=heap[c].score)break;
    heap[i]=heap[c];i=c;
  }
  heap[i]=tail;
  return top;
}
export function walkingRoute(start,end,floor,passable){
  const clear=(a,b)=>{
    const d=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.max(1,Math.ceil(d/.22));
    let height=floor(...a);
    for(let i=1;i<=count;i++){
      const x=a[0]+(b[0]-a[0])*i/count,z=a[1]+(b[1]-a[1])*i/count,y=floor(x,z);
      if(y===undefined||!passable(x,z)||(height!==undefined&&y-height>=.44))return false;
      height=y;
    }
    return true;
  };
  if(clear(start,end))return [end];
  const point=(i,j)=>[start[0]+i*spacing,start[1]+j*spacing];
  const root={i:0,j:0,p:start,g:0,score:0};
  const queue=[root],best=new Map([['0,0',0]]);
  for(let attempts=0;queue.length&&attempts<100000;attempts++){
    const parent=pop(queue),{i,j,p,g}=parent;
    if(g!==best.get(i+','+j))continue;
    if(Math.hypot(p[0]-end[0],p[1]-end[1])<1.35&&clear(p,end)){
      const path=[end];
      for(let node=parent;node.parent;node=node.parent)path.push(node.p);
      path.reverse();
      const simplified=[];
      let cursor=start;
      for(let k=0;k<path.length;k++){
        while(k+1<path.length&&Math.hypot(path[k+1][0]-cursor[0],path[k+1][1]-cursor[1])<10&&clear(cursor,path[k+1]))k++;
        cursor=path[k];simplified.push(cursor);
      }
      return simplified;
    }
    for(const [di,dj] of directions){
      const ni=i+di,nj=j+dj,q=point(ni,nj),cost=g+Math.hypot(di,dj)*spacing;
      const k=ni+','+nj;
      if(cost>=(best.get(k)??Infinity)||!clear(p,q))continue;
      best.set(k,cost);
      push(queue,{i:ni,j:nj,p:q,g:cost,score:cost+Math.hypot(end[0]-q[0],end[1]-q[1])*1.16,parent});
    }
  }
  return null;
}
