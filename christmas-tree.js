const language = new URLSearchParams(location.search).get('lang');
const copy = {
  zh: ['星光圣诞树','返回拼课小班','散开星光','聚回圣诞树','转一转','开启手势','关闭手势','拖动转树 · 点挂件','正在准备手势识别…','张手靠近星光，握拳回到树前。','摄像头或手势识别暂不可用，仍可轻点和拖动。'],
  en: ['Starlight Christmas Tree','Back to classes','Scatter lights','Rebuild tree','Rotate','Enable gestures','Turn off gestures','Drag to turn the tree. Tap a charm to open it.','Getting gestures ready…','Open your palm to move closer. Make a fist to return.','Gestures are unavailable. You can still tap and drag.'],
  ar: ['شجرة عيد الميلاد المضيئة','العودة إلى الفصول','انثر النجوم','أعد تشكيل الشجرة','أدر الشجرة','فعّل التحكم بالإيماءات','أوقف التحكم بالإيماءات','اسحب لتدوير الشجرة، والمس زينة لفتحها.','جارٍ إعداد التحكم بالإيماءات…','افتح كفك للاقتراب من النجوم، وأغلق قبضتك للعودة.','التحكم بالإيماءات غير متاح. يمكنك اللمس والسحب.'],
};
const locale = Object.hasOwn(copy,language) ? language : 'zh';
const strings = copy[locale];
const [distanceHint, frameHand, moveBack, moveCloser, goodDistance] = {
  zh: ['手距镜头约 40–70 cm','整只手入镜','手太近了，往后退一点。','手太远了，靠近一点。',''],
  en: ['Hold your hand about 40–70 cm from the camera. Keep your wrist and fingertips in view.','Center your whole hand in the camera view. Move back a little if needed.','Your hand is too close. Move it back a little.','Your hand is too far away. Move it a little closer.',''],
  ar: ['أبقِ يدك على بُعد ٤٠–٧٠ سم تقريبًا من الكاميرا، وأظهر المعصم وأطراف الأصابع.','ضع يدك كاملة في وسط إطار الكاميرا، وأبعدها قليلًا عند الحاجة.','يدك قريبة جدًا من الكاميرا. أبعدها قليلًا.','يدك بعيدة جدًا عن الكاميرا. قرّبها قليلًا.',''],
}[locale];

const [title, back, scatter, gather, rotate, enable, disable, hint, loading, active, unavailable] = strings;
document.documentElement.lang = locale === 'zh' ? 'zh-CN' : locale;
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
document.title = title;
const byId = id => document.getElementById(id);
byId('back').textContent = back;
byId('back').href = locale === 'ar' ? '/?lang=ar' : locale === 'en' ? '/?lang=en' : '/';
byId('hint').textContent = hint;
const status = byId('status');
const gestureToggle = byId('gesture-toggle');
gestureToggle.textContent = enable;
const cameraBlocked = {
  zh: '摄像头打不开。微信里可以试试用浏览器打开，也可以直接轻点和拖动。',
  en: 'Could not open the camera. Try opening this link in your browser, or use tap and drag.',
  ar: 'تعذّر فتح الكاميرا. جرّب فتح الرابط في المتصفح، أو استخدم اللمس والسحب.',
}[locale];
byId('camera-distance').textContent = distanceHint;

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const random = (min, max) => min + Math.random() * (max - min);
const silverTree = Math.random() < .5;
document.body.dataset.treeTheme = silverTree ? 'silver' : 'color';
const colors = silverTree
  ? ['#f9fbff','#d3e5fb','#e7efff','#a6c2ec','#fafafe','#cfdef5']
  : ['#61bf91','#87d8a6','#40967b','#bde4aa','#f7cd76','#fff0bd','#f8a98f'];
const ribbonColor = silverTree ? '#eaf4ff' : '#ffdd8c';
const starColor = silverTree ? '#f4f8ff' : '#ffe3a0';
function point(x, y, z, color, size, ornament = '') {
  return {x,y,z,color,size,ornament, sx:random(-1.48,1.48),sy:random(-1.12,1.12),sz:random(-.85,.85),phase:random(0,tau)};
}
const points = Array.from({length:1250}, () => {
  const height = Math.pow(Math.random(), .76);
  const theta = random(0, tau);
  const radius = height * (.54 + .12 * ((height * 6) % 1)) * random(.55, 1.07);
  const color = colors[Math.floor(Math.random() * colors.length)];
  return point(radius*Math.cos(theta), 1.55*height-.73, radius*Math.sin(theta), color, random(.6,2.15));
});
for (let i = 0; i < 160; i++) {
  const height = i / 159;
  const theta = height * tau * 5.4;
  const radius = height * .67 + .026;
  points.push(point(radius*Math.cos(theta), 1.55*height-.73, radius*Math.sin(theta),ribbonColor,random(1,2.5)));
}
points.push(point(0,-.83,0,starColor,25,'✦'));
const snow = Array.from({length:100}, () => ({x:Math.random(),y:Math.random(),speed:random(.01,.045),size:random(.5,1.5)}));
let width = 0, height = 0, angle = 0, targetAngle = 0, tilt = 0, targetTilt = 0, blend = 0, scattered = false;
const uprightTiltLimit = Math.PI / 12;
const clampTreeTilt = value => Math.max(-uprightTiltLimit, Math.min(uprightTiltLimit,value));
let pointer;
let lastPaint = 0;
let gameBloom;
let framingMessage = '';
let framingSince = 0;

function showFraming(message, time) {
  if (message !== framingMessage) {
    framingMessage = message;
    framingSince = time;
  }
  if (time - framingSince >= 320 && status.textContent !== message) status.textContent = message;
}
let video, stream, detector, cameraRun = 0, lastFrame = -1, lastDetection = 0, heldGesture = '', heldFrames = 0, lastHandX = null, lastHandY = null;
function setScattered(value) {
  if (value === scattered) return;
  scattered = value;
  if (winterScene) moveWinterStars(value,performance.now());
  else if (playing) gameBloom = {from:blend,to:value ? 1 : 0,start:performance.now(),duration:value ? 480 : 580};
  else trackInvitation(value);
}
canvas.onpointerdown = event => {
  if (pointer || event.button !== 0) return;
  pointer = {id:event.pointerId, start:event.clientX, startY:event.clientY, angle:targetAngle, tilt:targetTilt, panX:winterPanX, panY:winterPanY, winterTree:isWinterTreeDrag(event.clientX,event.clientY), dragged:false};
  canvas.setPointerCapture(event.pointerId);
  if (winterPainting) paintWinterPointer(event);
};
canvas.onpointermove = event => {
  if (pointer?.id !== event.pointerId) return;
  if (winterPainting) {
    paintWinterPointer(event);
    return;
  }
  const dx = event.clientX - pointer.start;
  const dy = event.clientY - pointer.startY;
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) pointer.dragged = true;
  if (pointer.dragged && winterScene) {
    if (!touchZoomStart && pointer.winterTree) {
      targetAngle = pointer.angle + dx*tau/Math.max(185,width*.65);
    } else if (!touchZoomStart) {
      moveWinterPan(pointer.panX-dx/Math.max(118,width*.44),pointer.panY-dy/Math.max(150,height*.51));
    }
  } else if (pointer.dragged && !playing) {
    targetAngle = pointer.angle + dx * tau / Math.max(260, width * .75);
    targetTilt = clampTreeTilt(pointer.tilt - dy * tau / Math.max(220,height*.80));
    angle = targetAngle;
    tilt = targetTilt;
  }
};
canvas.onpointerup = event => {
  if (pointer?.id !== event.pointerId) return;
  if (winterPainting) {
    paintWinterPointer(event);
    finishWinterStroke();
    pointer = undefined;
    return;
  }
  if (!pointer.dragged) {
    if (playing) {
      const bounds = canvas.getBoundingClientRect();
      shoot(event.clientX-bounds.left,event.clientY-bounds.top,performance.now());
    } else {
      if (winterScene) startWinterMusic();
      setScattered(!scattered);
    }
  }
  pointer = undefined;
};
canvas.onpointercancel = canvas.onlostpointercapture = () => {
  if (winterPen === 'pointer') finishWinterStroke(false);
  pointer = undefined;
};
new ResizeObserver(() => {
  const density = Math.min(devicePixelRatio,canvas.clientWidth < 640 ? 1.35 : 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  canvas.width = Math.round(width*density);
  canvas.height = Math.round(height*density);
  ctx.setTransform(density,0,0,density,0,0);
}).observe(canvas);

function trackHand(time) {
  const interval = !playing && !winterScene && width < 640 ? 48 : 28;
  if (!detector || (video?.readyState ?? 0) < 2 || time-lastDetection < interval || video.currentTime === lastFrame) return;
  lastFrame = video.currentTime;
  lastDetection = time;
  const hand = detector.detectForVideo(video,time);
  const landmarks = hand.landmarks[0];
  const palmSize = landmarks && Math.hypot(
    landmarks[0].x - landmarks[9].x,
    landmarks[0].y - landmarks[9].y
  );
  const tooClose = palmSize > .39;
  const tooFar = landmarks && palmSize < .075;
  const handClipped = landmarks?.some(({x, y}) => x < -.025 || y < -.025 || x > 1.025 || y > 1.025);
  showFraming(tooClose ? moveBack : !landmarks || handClipped ? frameHand : tooFar ? moveCloser : goodDistance, time);
  if (winterPainting) {
    paintWinterHand(tooClose || handClipped ? null : landmarks,palmSize);
    return;
  }
  if (!landmarks || tooClose || handClipped) {
    aimWithHand(null,0,false,time);
    lastHandX = lastHandY = null;
    heldGesture = '';
    heldFrames = 0;
    return;
  }
  const handX = 1 - landmarks[9].x;
  const handY = landmarks[9].y;
  if (lastHandX === null) {
    lastHandX = handX;
    lastHandY = handY;
  }
  const movementX = handX-lastHandX;
  const movementY = handY-lastHandY;
  if (Math.abs(movementX) >= .003 || Math.abs(movementY) >= .003) {
    if (!pointer && !playing && !starDialog.open) {
      if (winterScene) {
        moveWinterPan(winterPanX-movementX*2.6,winterPanY-movementY*1.8);
        if (!scattered) targetAngle += Math.max(-.12,Math.min(.12,movementX))*5;
      }
      else {
        targetAngle += Math.max(-.12,Math.min(.12,movementX))*12;
        targetTilt = clampTreeTilt(targetTilt-Math.max(-.12,Math.min(.12,movementY))*12);
      }
    }
    lastHandX = handX;
    lastHandY = handY;
  }
  const joints = hand.worldLandmarks?.[0] ?? landmarks;
  const wrist = joints[0];
  const distance = landmark => Math.hypot(landmark.x-wrist.x,landmark.y-wrist.y,landmark.z-wrist.z);
  const ratios = [8,12,16,20].map(index => distance(joints[index]) / Math.max(.0001, distance(joints[index-2])));
  const spread = ratios.filter(ratio => ratio > 1.10).length;
  const curled = ratios.filter(ratio => ratio <= 1.04).length;
  const indexExtended = ratios[0] > 1.025;
  aimWithHand(landmarks,palmSize,indexExtended,time);
  const gesture = spread >= 3 ? 'open' : curled >= 3 && !indexExtended ? 'closed' : '';
  heldFrames = gesture === heldGesture ? heldFrames+1 : 1;
  heldGesture = gesture;
  if (heldFrames === 2 && gesture && !pointer && !starDialog.open && !fireworksPause(time)) setScattered(gesture === 'open');
}
function stopCamera() {
  aimWithHand(null,0,false,0);
  cameraRun++;
  stream?.getTracks().forEach(track => track.stop());
  stream = undefined;
  if (video) {
    video.pause();
    video.srcObject = null;
    video = undefined;
  }
  detector?.close();
  detector = undefined;
  lastFrame = -1;
  lastDetection = 0;
  lastHandX = lastHandY = null;
  heldGesture = '';
  heldFrames = 0;
  cameraActive = false;
  gestureToggle.textContent = enable;
  status.textContent = '';
  framingMessage = '';
  framingSince = 0;
}
let resumeCamera = false;
let cameraActive = false;

gestureToggle.onclick = () => {
  if (cameraActive) {
    resumeCamera = false;
    stopCamera();
    return;
  }
  void startCamera();
};

async function startCamera() {
  if (cameraActive) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = cameraBlocked;
    return;
  }
  const run = ++cameraRun;
  cameraActive = true;
  gestureToggle.textContent = disable;
  status.textContent = loading;
  try {
    const localStream = await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360}}});
    if (run !== cameraRun) {
      localStream.getTracks().forEach(track => track.stop());
      return;
    }
    if (document.hidden) {
      localStream.getTracks().forEach(track => track.stop());
      resumeCamera = true;
      stopCamera();
      return;
    }
    stream = localStream;
    const sdk = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
    const {FilesetResolver,HandLandmarker} = await import(sdk + '/vision_bundle.mjs');
    if (run !== cameraRun) return;
    const files = await FilesetResolver.forVisionTasks(sdk + '/wasm');
    if (run !== cameraRun) return;
    const model = await HandLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
      runningMode:'VIDEO',
      numHands:1
    });
    if (run !== cameraRun) {
      model.close();
      return;
    }
    detector = model;
    video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    if (run === cameraRun) status.textContent = frameHand;
  } catch {
    if (run !== cameraRun) return;
    const hadStream = Boolean(stream);
    stopCamera();
    status.textContent = !hadStream ? cameraBlocked : unavailable;
  }
}
addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',() => {
  if (document.hidden && stream) {
    resumeCamera = true;
    stopCamera();
  } else if (!document.hidden && resumeCamera) {
    resumeCamera = false;
    void startCamera();
  }
});

function drawSpaceWaves(time) {
  ctx.save();
  const drift = reduced.matches || playing ? 0 : time*.00018;
  const hue = silverTree ? '143,174,229' : '151,143,217';
  const wave = ctx.createLinearGradient(0,0,width,0);
  wave.addColorStop(0,'rgba('+hue+',0)');
  wave.addColorStop(.28,'rgba('+hue+',.13)');
  wave.addColorStop(.58,'rgba('+hue+',.21)');
  wave.addColorStop(1,'rgba('+hue+',0)');
  ctx.strokeStyle = wave;
  for (let row=0; row<6; row++) {
    ctx.globalAlpha = 1-row*.095;
    ctx.lineWidth = row===2 ? 1.3 : .65;
    ctx.beginPath();
    for (let step=0; step<=36; step++) {
      const x=width*step/36;
      const y=height*(.33+row*.074) + Math.sin(step*.19+row*.44+drift)*height*.047 + Math.sin(step*.091+1)*height*.088;
      if (step===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFirBranches(scale) {
  if (blend > .86) return;
  ctx.save();
  ctx.globalAlpha = (1-blend)*(silverTree ? .38 : .31);
  ctx.strokeStyle = silverTree ? '#becfe7' : '#588f71';
  ctx.lineCap = 'round';
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const tiltCos = Math.cos(tilt), tiltSin = Math.sin(tilt);
  const project = (x,y,z) => {
    const depth = z*cos-x*sin;
    const d = y*tiltSin+depth*tiltCos;
    const perspective = 3.8/(3.8-d);
    return [width/2+(x*cos+z*sin)*scale*perspective,height*.47+(y*tiltCos-depth*tiltSin+d*.085)*scale*perspective];
  };
  for (let tier=1;tier<=6;tier++) {
    const y = -.68+tier*.204;
    const branches = width < 640 ? 5 : 7;
    ctx.lineWidth = tier > 3 ? 1.08 : .8;
    ctx.beginPath();
    for (let branch=0;branch<branches;branch++) {
      const theta = branch*tau/branches+tier*.81;
      const radius = .07+tier*.078;
      const dx = Math.cos(theta)*radius, dz = Math.sin(theta)*radius;
      ctx.moveTo(...project(0,y-.085,0));
      ctx.quadraticCurveTo(...project(dx*.55,y+.012,dz*.55),...project(dx,y+.105,dz));
      for (let twig=1;twig<=2;twig++) {
        const s = .32+twig*.14;
        const leaf = .055*(1+radius);
        ctx.moveTo(...project(dx*s+dz*leaf,y-.022+twig*.021,dz*s-dx*leaf));
        ctx.lineTo(...project(dx*(s+.21),y-.014+twig*.023,dz*(s+.21)));
        ctx.lineTo(...project(dx*s-dz*leaf,y-.022+twig*.021,dz*s+dx*leaf));
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function regularTreeScale() {
  return Math.min(height*.55,width*.78)*(playing ? 1 : .9)*(1+.07*blend);
}

let sceneFrame=0,sceneTimer=0;
function scheduleScene(delay=0){
  if(document.hidden||starDialog.open||sceneFrame||sceneTimer)return;
  if(delay){
    sceneTimer=setTimeout(()=>{sceneTimer=0;scheduleScene()},delay);
  }else sceneFrame=requestAnimationFrame(draw);
}
function pauseScene(){
  cancelAnimationFrame(sceneFrame);clearTimeout(sceneTimer);sceneFrame=0;sceneTimer=0;
}
function draw(time) {
  sceneFrame=0;
  if(document.hidden||starDialog.open)return;
  const started=performance.now();
  try { trackHand(time); }
  catch { stopCamera(); status.textContent = unavailable; }
  const mobile=width<700||matchMedia('(pointer: coarse)').matches;
  const moving=Boolean(pointer||stream||playing||winterMotion||winterStroke||winterRockets.length||paintedShowers.length||
    Math.abs(angle-targetAngle)>.008||Math.abs(tilt-targetTilt)>.008);
  const next=()=>scheduleScene(mobile?Math.max(0,(moving?33:125)-(performance.now()-started)-4):0);
  const still = reduced.matches;
  const elapsed = Math.min(64, time - lastPaint || 16);
  lastPaint = time;
  if (playing && gameBloom && !still) {
    const p = Math.max(0,Math.min(1,(time-gameBloom.start)/gameBloom.duration));
    const eased = p*p*p*(p*(p*6-15)+10);
    blend = gameBloom.from+(gameBloom.to-gameBloom.from)*eased;
    if (p === 1) gameBloom = undefined;
  } else {
    gameBloom = undefined;
    blend += ((scattered ? 1 : 0)-blend) * (still ? 1 : 1-Math.exp(-elapsed/56));
  }
  angle += (targetAngle-angle) * (still ? 1 : 1-Math.exp(-elapsed/32));
  tilt += (targetTilt-tilt) * (still ? 1 : 1-Math.exp(-elapsed/32));
  if (winterScene) {
    drawWinterScene(time);
    next();
    return;
  }
  const spin = angle;
  const cos = Math.cos(spin), sin = Math.sin(spin);
  const tiltCos = Math.cos(tilt), tiltSin = Math.sin(tilt);
  const scale = regularTreeScale();
  ctx.clearRect(0,0,width,height);
  if (playing) drawGameSky(time);
  else drawSpaceWaves(time);
  ctx.fillStyle = '#e5f5ff';
  ctx.globalAlpha = .48;
  for (const flake of snow) {
    const y = still ? flake.y : (flake.y + time*.001*flake.speed) % 1;
    ctx.fillRect(flake.x*width,y*height,flake.size,flake.size);
  }
  drawFirBranches(scale);
  for (let i=0;i<points.length;i++) {
    const p = points[i];
    if (!playing && width < 640 && i < 1250 && i%3===2) continue;
    const x = p.x+(p.sx*.73-p.x)*blend;
    const z = p.z+(p.sz-p.z)*blend;
    const flatDepth = z*cos-x*sin;
    const y = p.y+(p.sy-p.y)*blend;
    const depth = y*tiltSin+flatDepth*tiltCos;
    const tiltedY = y*tiltCos-flatDepth*tiltSin;
    const perspective = 3.8/(3.8-depth);
    const screenX = width/2+(x*cos+z*sin)*scale*perspective;
    const screenY = height*.47+(tiltedY+depth*.085)*scale*perspective;
    const radius = p.size*perspective;
    const pulse = still ? .88 : .82+.18*Math.sin(time*.002+p.phase);
    ctx.globalAlpha = Math.min(1,pulse*(.86+depth*.22));
    ctx.fillStyle = p.color;
    if (p.ornament) {
      ctx.save();
      ctx.shadowColor = silverTree ? '#d1e9ff' : '#ffd883';
      ctx.shadowBlur = p.ornament === '✦' ? 18 : 6;
      ctx.font = Math.max(15,radius)+'px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.ornament,screenX,screenY);
      ctx.restore();
    } else if (radius < 1.35) {
      ctx.fillRect(screenX-radius,screenY-radius,radius*2,radius*2);
    } else {
      ctx.beginPath();
      ctx.arc(screenX,screenY,radius,0,tau);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  drawQuietStar(time);
  drawGame(time);
  next();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseScene();else scheduleScene()});
addEventListener('DOMContentLoaded',()=>{
  starDialog.addEventListener('close',()=>scheduleScene());
  scheduleScene();
});
addEventListener('pagehide',pauseScene);
addEventListener('pageshow',()=>scheduleScene());
canvas.addEventListener('pointerdown',()=>{pauseScene();scheduleScene()});
