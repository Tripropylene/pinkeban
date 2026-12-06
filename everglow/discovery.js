export const densities={roam:[12,24],immersive:[3,8],challenge:[2,4]};

const themes={
  cloud:['nature','writing'], sky:['culture','reading'], observatory:['culture','reading'],
  library:['reading','grammar'], archive:['reading','culture'], school:['grammar','reading'],
  market:['dialogue','words'], lake:['nature','culture'], peak:['nature','culture'],
  castle:['architecture','culture'], hall:['architecture','culture'], gate:['architecture','dialogue'],
  keep:['architecture','reading'], vault:['reading','culture'], crypt:['culture','reading'],
};
const clues={
  cloud:['金色云朵','虹桥来信','云间书页'], sky:['星座碎片','流星来信','月光诗页'],
  observatory:['星图卷轴','月光诗页','发光的星星'], library:['漂浮魔法书','会发光的卷轴','藏在书里的信'],
  hall:['宫阙古籍','文物谜题','屋檐下的卷轴'], market:['茶摊来客','街市来信','旅行明信片'],
};
const treasures=['星光书签','神秘信件','漂浮的书','知识碎片','旅行明信片','林间小动物','宝箱里的卷轴','特殊花朵'];

export function createDiscovery(random=Math.random){
  let area,walk=0,target=0,cooldown=0,spot;
  const roll=mode=>{
    const [min,max]=densities[mode]??densities.immersive;
    return min+random()*(max-min);
  };
  return {
    step({now,dt,distance,region,object,bridge,mode}){
      if(distance<=.015||now<cooldown)return;
      target||=roll(mode);
      walk+=dt;
      const entering=region&&region.id!==area;
      const landmark=object??bridge;
      const nearby=landmark&&landmark.id!==spot&&walk>=Math.min(target,2.5);
      if(!entering&&!nearby&&walk<target)return;
      if(entering)area=region.id;
      if(landmark)spot=landmark.id;
      walk=0;target=roll(mode);cooldown=now+(mode==='roam'?9000:mode==='challenge'?1200:2600);
      const kind=({village:'cloud',tower:'sky',academy:'library',forgotten:'vault',greenhouse:'garden'})[region?.id]??region?.kind??region?.id;
      const names=clues[kind]??treasures;
      return {
        label:nearby?landmark.label:names[Math.floor(random()*names.length)],
        topics:nearby?landmark.topics:themes[kind]??(region?.realm==='eastern'?['culture','architecture']:['nature','dialogue']),
      };
    },
  };
}

export function nearbyIndex(items,size=12){
  const cells=new Map();
  for(const item of items){
    const key=Math.floor(item.x/size)+':'+Math.floor(item.z/size);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(item);
  }
  return (x,z)=>{
    const a=Math.floor(x/size),b=Math.floor(z/size),results=[];
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)results.push(...(cells.get(i+':'+j)??[]));
    return results;
  };
}
