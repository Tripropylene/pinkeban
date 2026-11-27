export function handControls(onStatus){
  let stream,video,detector,run=0,pending=false,lastFrame=-1,lastTime=0;
  function stop(){
    run++;pending=false;
    stream?.getTracks().forEach(track=>track.stop());stream=undefined;
    if(video){video.pause();video.srcObject=null;video=undefined}
    detector?.close();detector=undefined;
    lastFrame=-1;
  }
  async function toggle(){
    if(pending||stream){stop();onStatus('手势已关闭。');return}
    if(!navigator.mediaDevices?.getUserMedia){onStatus('这里无法开启摄像头，可以继续用触控或键盘探索。');return}
    const current=++run;pending=true;onStatus('正在准备手势。');
    try{
      const capture=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:320},height:{ideal:240}}});
      if(current!==run){capture.getTracks().forEach(track=>track.stop());return}
      stream=capture;
      const sdk='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
      const {FilesetResolver,HandLandmarker}=await import(sdk+'/vision_bundle.mjs');
      if(current!==run)return;
      const files=await FilesetResolver.forVisionTasks(sdk+'/wasm');
      if(current!==run)return;
      const model=await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
        runningMode:'VIDEO',numHands:1
      });
      if(current!==run){model.close();return}
      detector=model;
      video=document.createElement('video');video.srcObject=stream;video.muted=true;video.playsInline=true;
      await video.play();
      if(current===run){pending=false;onStatus('手势已开启。捏住拇指和食指，再向想走的方向移动。')}
    }catch{
      if(current===run){stop();onStatus('摄像头或手势识别暂不可用。仍可用触控或键盘探索。')}
    }
  }
  function sample(now){
    if(!detector||video?.readyState<2||now-lastTime<75||video?.currentTime===lastFrame)return;
    if(!video)return;
    lastFrame=video.currentTime;lastTime=now;
    try{
      const p=detector.detectForVideo(video,now).landmarks[0];
      if(!p)return [0,0];
      const d=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y);
      if(d(4,8)>d(0,9)*.4)return [0,0];
      const axis=value=>Math.abs(value)<.07?0:Math.max(-1,Math.min(1,value*3.2));
      return [axis(.5-p[8].x),axis(p[8].y-.5)];
    }catch{stop();onStatus('手势识别已停用。');return [0,0]}
  }
  return {toggle,stop,sample,status:()=>pending?'准备中':detector?'开启':'关闭'};
}
