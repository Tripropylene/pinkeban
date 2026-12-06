export const TAU = Math.PI*2;
export const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const unit = v => {const d=Math.hypot(...v)||1;return v.map(n=>n/d)};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function mesh(){
  const data=[];
  function tri(a,b,c,color,glow=0,water=0){
    const n=unit(cross(sub(b,a),sub(c,a)));
    for(const p of [a,b,c])data.push(...p,...n,...color,glow,water);
  }
  function quad(a,b,c,d,color,g=0,w=0){tri(a,b,c,color,g,w);tri(a,c,d,color,g,w)}
  function box(x,y,z,w,h,d,c,g=0){
    const a=w/2,b=d/2;
    const v=[[x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b],[x-a,y+h,z-b],[x+a,y+h,z-b],[x+a,y+h,z+b],[x-a,y+h,z+b]];
    for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]])quad(...f.map(i=>v[i]),c,g);
  }
  function lathe(x,y,z,rings,c,g=0,n=16){
    const point=([ry,r],i)=>[x+Math.cos(i*TAU/n)*r,y+ry,z+Math.sin(i*TAU/n)*r];
    for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)quad(point(rings[j-1],i),point(rings[j-1],i+1),point(rings[j],i+1),point(rings[j],i),c,g);
  }
  function ball(x,y,z,r,c,g=0,stretch=1){
    lathe(x,y,z,Array.from({length:9},(_,i)=>{const a=i*Math.PI/8;return [-Math.cos(a)*r*stretch,Math.sin(a)*r]}),c,g,12);
  }
  function beam(a,b,r,c,g=0,n=7){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.93?[1,0,0]:[0,1,0])),v=cross(axis,u);
    const point=(p,i)=>p.map((e,k)=>e+r*(u[k]*Math.cos(i*TAU/n)+v[k]*Math.sin(i*TAU/n)));
    for(let i=0;i<n;i++)quad(point(a,i),point(a,i+1),point(b,i+1),point(b,i),c,g);
  }
  return {data,tri,quad,box,lathe,ball,beam};
}

function bounds(data){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<data.length;i+=11)for(let axis=0;axis<3;axis++){
    lo[axis]=Math.min(lo[axis],data[i+axis]);
    hi[axis]=Math.max(hi[axis],data[i+axis]);
  }
  return {center:lo.map((n,i)=>(n+hi[i])/2),radius:Math.hypot(...sub(hi,lo))/2+.1};
}
function visible(model,camera,x,y,z){
  const {center,radius}=model.bounds;
  const {eye,f,r,u,lens}=camera;
  const position=sub([center[0]+x,center[1]+y,center[2]+z],eye);
  const depth=dot(position,f);
  return depth+radius>0&&Math.abs(dot(position,r))*lens[0]<depth+radius*Math.hypot(1,lens[0])&&
    Math.abs(dot(position,u))*lens[1]<depth+radius*Math.hypot(1,lens[1]);
}

export function renderer(canvas){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!gl)throw new Error('WebGL unavailable');
  const program=gl.createProgram();
  const shaders=[
    [gl.VERTEX_SHADER,`attribute vec3 p,n,c;attribute vec2 fx;uniform vec3 eye,right,up,forward,offset;uniform vec2 lens;uniform float time;varying vec3 color,normal,position;varying vec2 effect;varying float depth;
      void main(){vec3 v=p+offset;v.y+=sin(v.x*1.2+v.z*.7+time*2.)*.073*fx.y;vec3 d=v-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,z*1.0004-.13,z);color=c;normal=n;position=v;effect=fx;depth=z;}`],
    [gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 color,normal,position;varying vec2 effect;varying float depth;uniform float time,dusk;uniform vec3 atmosphere,eye;void main(){
      vec3 n=normalize(normal);vec3 viewDir=normalize(eye-position);
      float sunDiff=.56+.44*abs(dot(n,normalize(vec3(-.58,.82,.42))));
      float hemi=.5+.5*n.y;
      vec3 ambientTint=mix(vec3(.96,.85,.82),vec3(.88,.94,1.06),hemi);
      float rim=pow(1.-max(0.,abs(dot(n,viewDir))),2.6)*(1.-effect.y*.6);
      float grain=fract(sin(dot(floor(position*24.),vec3(12.37,63.5,31.7)))*2348.5);
      float surface=(1.-effect.x*.6)*(.065*sin(position.x*8.2+position.z*6.7)*sin(position.y*9.+position.z*3.5));
      vec3 col=color*(sunDiff+.09*grain+surface)*ambientTint*mix(vec3(1.02,.99,1.04),vec3(1.14,.94,.89),dusk)+color*effect.x*.72+rim*mix(vec3(.24,.28,.38),vec3(.38,.27,.22),dusk)*.34;
      if(effect.y>.1){float w=pow(.5+.5*sin(position.x*2.6+position.z*3.0+sin(position.z*1.4-time)+time*1.85),8.);float shimmer=pow(.5+.5*cos(position.x*4.1-position.z*2.3+time*1.3),12.);col+=w*vec3(.32,.46,.58)+shimmer*vec3(.52,.40,.24); }
      float fog=1.-exp(-max(0.,depth-10.)*.0098);gl_FragColor=vec4(mix(col,atmosphere,fog*.85),1.);}`]
  ];
  for(const [type,source] of shaders){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const attr=Object.fromEntries(['p','n','c','fx'].map(k=>[k,gl.getAttribLocation(program,k)]));
  for(const i of Object.values(attr))gl.enableVertexAttribArray(i);
  const uniforms=Object.fromEntries(['eye','right','up','forward','offset','lens','time','dusk','atmosphere'].map(k=>[k,gl.getUniformLocation(program,k)]));
  const buffers=new Set();
  let camera,draws=0,triangles=0;
  function upload(model){
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(model.data),gl.STATIC_DRAW);
    buffers.add(buffer);
    return {buffer,count:model.data.length/11,bounds:bounds(model.data)};
  }
  function dispose(model){gl.deleteBuffer(model.buffer);buffers.delete(model.buffer)}
  function destroy(release=false){
    for(const buffer of buffers)gl.deleteBuffer(buffer);
    buffers.clear();gl.deleteProgram(program);
    if(release)gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function frame(eye,target,time,quality){
    draws=0;triangles=0;
    const density=Math.min(devicePixelRatio,quality==='high'?1.65:quality==='low'?.85:1.15);
    const w=Math.round(canvas.clientWidth*density),h=Math.round(canvas.clientHeight*density);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
    const f=unit(sub(target,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);
    const lens=[1.35/Math.max(.55,w/h),1.35],dusk=.5+.5*Math.sin(time/110);
    const sky=[.078+dusk*.048,.098+dusk*.034,.186+dusk*.048];
    gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const [k,value] of Object.entries({eye,right:r,up:u,forward:f,atmosphere:sky}))gl.uniform3fv(uniforms[k],value);
    gl.uniform2fv(uniforms.lens,lens);gl.uniform1f(uniforms.time,time);gl.uniform1f(uniforms.dusk,dusk);
    return camera={eye,f,r,u,lens};
  }
  function draw(model,x=0,y=0,z=0){
    if(!model?.count||!visible(model,camera,x,y,z))return;
    draws++;triangles+=model.count/3;
    gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);
    for(const [k,count,shift] of [['p',3,0],['n',3,12],['c',3,24],['fx',2,36]])gl.vertexAttribPointer(attr[k],count,gl.FLOAT,false,44,shift);
    gl.uniform3f(uniforms.offset,x,y,z);gl.drawArrays(gl.TRIANGLES,0,model.count);
  }
  function floorPoint(frame,x,y){
    const {eye,f,r,u,lens}=frame;
    const ray=f.map((n,i)=>n+x*r[i]/lens[0]+y*u[i]/lens[1]);
    const t=-eye[1]/ray[1];
    return t>0?[eye[0]+ray[0]*t,eye[2]+ray[2]*t]:null;
  }
  function healthy(){
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)return false;
    const pixel=new Uint8Array(4);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    return pixel[3]!==0&&pixel.some((v,i)=>i<3&&v>0);
  }
  return {upload,frame,draw,floorPoint,healthy,dispose,destroy,metrics:()=>({draws,triangles,models:buffers.size})};
}

export function compatibleRenderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas unavailable');
  let camera,w,h,quality,queue=[];
  let sky,draws=0,modelCount=0;
  function frame(eye,target,time,mode){
    quality=mode;draws=0;
    const density=Math.min(devicePixelRatio,mode==='low'?.85:1);
    w=Math.max(1,Math.round(canvas.clientWidth*density));h=Math.max(1,Math.round(canvas.clientHeight*density));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const f=unit(sub(target,eye)),r=unit(cross(f,[0,1,0])),u=cross(r,f);
    const dusk=.5+.5*Math.sin(time/110);
    sky=[.1+dusk*.06,.09+dusk*.04,.24+dusk*.08];
    camera={eye,f,r,u,lens:[1.35/Math.max(.55,w/h),1.35],time};
    const bg=ctx.createLinearGradient(0,0,0,h);
    const eastern=target[0]>145;
    bg.addColorStop(0,eastern?'#181c2f':'#0c1428');
    bg.addColorStop(.58,eastern?'#3b3146':'#1f2f4d');
    bg.addColorStop(1,eastern?'#8c6266':'#5b5369');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const horizon=ctx.createRadialGradient(w*.56,h*.49,0,w*.56,h*.49,Math.max(w,h)*.7);
    horizon.addColorStop(0,eastern?'#f3bc8934':'#f0c98d2b');
    horizon.addColorStop(.49,eastern?'#b87c7e38':'#8ca6cf2c');
    horizon.addColorStop(1,'#18223800');
    ctx.fillStyle=horizon;ctx.fillRect(0,0,w,h);
    queue=[];
    return camera;
  }
  const sun=unit([-.6,.82,.4]);
  function upload(model){
    const data=model.data,triangles=[];
    for(let i=0;i<data.length;i+=33){
      const normal=data.slice(i+3,i+6),g=data[i+9];
      const triangle={points:[data.slice(i,i+3),data.slice(i+11,i+14),data.slice(i+22,i+25)],
        color:data.slice(i+6,i+9).map(c=>c*(.63+.46*Math.abs(dot(normal,sun))+.5*g)),water:data[i+10]};
      const p=triangle.points;
      const area=Math.hypot(...cross(sub(p[1],p[0]),sub(p[2],p[0])));
      if(area>.00004)triangles.push(triangle);
    }
    modelCount++;
    return {triangles,bounds:bounds(data)};
  }
  function draw(model,x=0,y=0,z=0){
    if(!model?.triangles.length||!visible(model,camera,x,y,z))return;
    draws++;
    const {eye,f,r,u,lens,time}=camera;
    const offset=[x-eye[0],y-eye[1],z-eye[2]];
    for(const t of model.triangles){
      const projected=[];
      for(const p of t.points){
        const v=[p[0]+offset[0],p[1]+offset[1],p[2]+offset[2]];
        if(t.water)v[1]+=Math.sin(p[0]*1.2+p[2]*.7+time*2)*.058;
        projected.push([dot(v,r),dot(v,u),dot(v,f)]);
      }
      const near=.2,clipped=[];
      for(let i=0;i<3;i++){
        const a=projected[i],b=projected[(i+1)%3];
        if(a[2]>=near)clipped.push(a);
        if((a[2]>=near)!==(b[2]>=near)){
          const d=(near-a[2])/(b[2]-a[2]);
          clipped.push([a[0]+(b[0]-a[0])*d,a[1]+(b[1]-a[1])*d,near]);
        }
      }
      if(clipped.length<3)continue;
      const depth=clipped.reduce((sum,p)=>sum+p[2],0)/clipped.length;
      const points=clipped.map(([a,b,d])=>[(1+a/d*lens[0])*w*.5,(1-b/d*lens[1])*h*.5]);
      if(points.every(p=>p[0]<0)||points.every(p=>p[0]>w)||points.every(p=>p[1]<0)||points.every(p=>p[1]>h))continue;
      const [a,b,c]=points,area=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
      if(area<(quality==='low'?1.55:.8))continue;
      queue.push({depth,points,color:t.color,water:t.water});
    }
  }
  function finish(){
    queue.sort((a,b)=>b.depth-a.depth);
    for(const {depth,points,color,water} of queue){
      const fog=(1-Math.exp(-Math.max(0,depth-11)*.009))*.84;
      const shimmer=water?.09*(1+Math.sin(camera.time*2+points[0][0]*.19)):0;
      const c=color.map((v,i)=>Math.round(clamp(v*(1-fog)+sky[i]*fog+shimmer*(i===0?.25:1),0,1)*255));
      ctx.fillStyle=`rgb(${c.join(',')})`;ctx.beginPath();
      ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);
      ctx.closePath();ctx.fill();
    }
  }
  function floorPoint(frame,x,y){
    const {eye,f,r,u,lens}=frame;
    const ray=f.map((n,i)=>n+x*r[i]/lens[0]+y*u[i]/lens[1]);
    const t=-eye[1]/ray[1];
    return t>0?[eye[0]+ray[0]*t,eye[2]+ray[2]*t]:null;
  }
  return {upload,frame,draw,finish,floorPoint,compatible:true,dispose:()=>{modelCount--},destroy:()=>{queue=[];modelCount=0},metrics:()=>({draws,triangles:queue.length,models:modelCount})};
}
