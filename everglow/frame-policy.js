const targets={low:30,standard:45,high:60};

export function frameRate({quality,compatible,active,effects,reduced}){
  if(active)return compatible?24:targets[quality];
  if(effects)return compatible?8:quality==='low'?10:targets[quality];
  if(reduced||quality==='low')return 0;
  return compatible?5:quality==='low'?8:quality==='standard'?20:30;
}
