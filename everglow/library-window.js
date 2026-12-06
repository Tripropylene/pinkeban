import {mesh} from './render.js';

export async function loadLibraryWindow(){
 const {palette,windowLods}=await import('./window-data.js');
 return Object.fromEntries(Object.entries(windowLods).map(([level,encoded])=>{
   const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
   const view=new DataView(bytes.buffer);
   const model=mesh();
   for(let offset=0;offset<bytes.length;offset+=19){
     const points=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>view.getInt16(offset+i*6+j*2,true)*.46/2048));
     const [r,g,b,glow]=palette[bytes[offset+18]];
     model.tri(...points,[r,g,b],glow);
   }
   return [level,model];
 }));
}
