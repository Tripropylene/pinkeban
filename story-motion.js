const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const shownCards = new Set();
const cardObserver = !adminPage && !lookupPage && 'IntersectionObserver' in window
  ? new IntersectionObserver((entries, observer) => {
    let rowDelay = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (!reducedMotion.matches && !shownCards.has(target.id)) {
        target.style.setProperty('--turn-delay', Math.min(rowDelay, 175) + 'ms');
        target.classList.add('page-turn');
        rowDelay += 55;
      }
      shownCards.add(target.id);
      observer.unobserve(target);
    }
  }, { threshold: .13 }) : null;

function setStoryStyle(node, values) {
  for (const [property, value] of Object.entries(values)) node.style.setProperty(property, value);
}

function storyEffect(target, kind, point) {
  if (!target || reducedMotion.matches) return;
  target.querySelector('.story-effect')?.remove();
  const effect = el('div', undefined, 'story-effect');
  effect.setAttribute('aria-hidden', 'true');
  if (point) setStoryStyle(effect, { left: point.x + 'px', top: point.y + 'px' });
  effect.append(el('span', undefined, 'story-ring'));
  for (let i = 0; i < 12; i++) {
    const spark = el('span', i % 3 === 0 ? '✧' : i % 3 === 1 ? '✦' : '·', 'story-spark');
    const angle = (i / 12) * Math.PI * 2;
    const distance = 33 + (i % 4) * 10;
    setStoryStyle(spark, {
      '--x': Math.round(distance * Math.cos(angle)) + 'px',
      '--y': Math.round(distance * .78 * Math.sin(angle)) + 'px',
      '--size': (i % 3 === 2 ? 18 : 15 + (i % 4) * 3) + 'px',
      '--spin': (i % 2 ? 24 : -24) + 'deg',
      '--delay': (i % 5) * .04 + 's',
    });
    effect.append(spark);
  }
  if (kind === 'create') {
    effect.append(el('span', undefined, 'story-planet'), el('span', '✿', 'story-rose'));
  }
  target.append(effect);
  setTimeout(() => effect.remove(), 1730);
}

function lightStorySky() {
  const sky = document.querySelector('.hero-sky');
  const hero = sky.closest('.hero');
  const stars = [[49,21,13],[55,65,8],[57,12,12],[66,17,8],[70,69,11],
    [73,34,9],[86,24,9],[94,41,11],[91,66,7]];
  for (const [index, [x, y, size]] of stars.entries()) {
    const star = el('i', undefined, 'sky-star');
    setStoryStyle(star, { '--x': x + '%', '--y': y + '%', '--size': size + 'px',
      '--delay': -(index * 1.13) + 's', '--tempo': (6.2 + (index % 4) * .8) + 's' });
    sky.append(star);
  }
  for (let index = 0; index < 14; index++) {
    const dust = el('i', undefined, 'sky-dust');
    setStoryStyle(dust, { '--x': (53 + (index * 17) % 43) + '%', '--y': (15 + (index * 19) % 64) + '%',
      '--size': (2 + index % 3) + 'px', '--delay': -(index * .79) + 's',
      '--tempo': (7 + (index % 4) * .85) + 's' });
    sky.append(dust);
  }
  for (const [right, y, delay] of [[23,32,-9.2], [9,50,-3.2]]) {
    const comet = el('i', undefined, 'sky-comet');
    setStoryStyle(comet, { '--right': right + '%', '--y': y + '%', '--delay': delay + 's' });
    sky.append(comet);
  }
  for (const [x, y, delay] of [[67,50,-1.3], [62,59,-2.5], [82,65,-.1]]) {
    const breeze = el('i', undefined, 'sky-breeze');
    setStoryStyle(breeze, { '--x': x + '%', '--y': y + '%', '--delay': delay + 's' });
    sky.append(breeze);
  }
  sky.hidden = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      sky.classList.toggle('offscreen', !entry.isIntersecting);
    }).observe(hero);
  }
  hero.addEventListener('click', event => {
    const bounds = hero.getBoundingClientRect();
    storyEffect(hero, 'join', { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
  });
}

function followTouchWithPrince() {
  const prince = el('img', undefined, 'touch-prince');
  prince.alt = '';
  prince.draggable = false;
  document.body.append(prince);
  const variants = ['run', 'ski', 'dive', 'parachute', 'cake',
    'surf', 'plane', 'cherries', 'fox'];
  const storageKey = 'last-touch-prince';
  let lastVariant;

  function choosePrince() {
    try { lastVariant = localStorage.getItem(storageKey) ?? lastVariant; } catch {}
    const choices = variants.filter(variant => variant !== lastVariant);
    lastVariant = choices[Math.floor(Math.random() * choices.length)];
    prince.src = '/assets/prince-play-' + lastVariant + '.webp';
    try { localStorage.setItem(storageKey, lastVariant); } catch {}
  }
  choosePrince();

  let gesture = null;
  let frame = 0;
  const passive = { passive: true };

  function paint(x, y) {
    prince.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }

  function followFrame() {
    frame = 0;
    const { point, target } = gesture;
    const dx = target.x - point.x;
    const dy = target.y - point.y;
    if (Math.hypot(dx, dy) <= 1) {
      point.x = target.x;
      point.y = target.y;
    } else {
      point.x += dx * .42;
      point.y += dy * .42;
      frame = requestAnimationFrame(followFrame);
    }
    paint(point.x, point.y);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    gesture = null;
    prince.classList.remove('following');
  }

  window.addEventListener('touchstart', event => {
    stop();
    if (reducedMotion.matches || event.touches.length !== 1 || event.target.closest?.('dialog')) return;
    const touch = event.touches[0];
    gesture = {
      id: touch.identifier, startX: touch.clientX, startY: touch.clientY,
      offsetX: touch.clientX < window.innerWidth / 2 ? 14 : -66,
      offsetY: touch.clientY >= 72 ? -66 : 14,
      point: null, target: null,
    };
  }, passive);
  window.addEventListener('touchmove', event => {
    if (!gesture || event.touches.length !== 1) return;
    const { identifier, clientX, clientY } = event.touches[0];
    if (identifier !== gesture.id) return;
    if (!gesture.point && Math.hypot(clientX - gesture.startX, clientY - gesture.startY) < 9) return;
    const x = Math.max(4, Math.min(clientX + gesture.offsetX, window.innerWidth - 56));
    const y = Math.max(4, Math.min(clientY + gesture.offsetY, window.innerHeight - 62));
    if (gesture.target && Math.hypot(x - gesture.target.x, y - gesture.target.y) < 2) return;
    gesture.target = { x, y };
    if (!gesture.point) {
      gesture.point = { x, y };
      paint(x, y);
      prince.classList.add('following');
    } else if (!frame) {
      frame = requestAnimationFrame(followFrame);
    }
  }, passive);
  window.addEventListener('touchend', stop, passive);
  window.addEventListener('touchcancel', stop, passive);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      stop();
      choosePrince();
    }
  });
  reducedMotion.addEventListener?.('change', stop);
}

function startScarfWind(mirrored = false) {
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero-wind');
  const image = new Image();
  const ctx = canvas.getContext('2d');
  if (!ctx || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;

  // This crop covers the trailing scarf in the original illustration.
  const crop = { x: .59, y: .35, width: .198, height: .31 };
  canvas.width = 260;
  canvas.height = 136;
  let inView = false;
  let frame = 0;
  let lastPaint = 0;
  let decoded = false;
  function alignScarf() {
    const imageScale = Number.parseFloat(getComputedStyle(hero).getPropertyValue('--hero-art-scale')) || 1;
    const height = hero.clientHeight * imageScale;
    const width = height * image.naturalWidth / image.naturalHeight;
    canvas.style.left = (mirrored ? (1 - crop.x - crop.width) * width : hero.clientWidth - (1 - crop.x) * width) + 'px';
    canvas.style.top = (hero.clientHeight - height + crop.y * height) + 'px';
    canvas.style.width = crop.width * width + 'px';
    canvas.style.height = crop.height * height + 'px';
  }
  function paint(time) {
    frame = requestAnimationFrame(paint);
    if (time - lastPaint < 32) return;
    lastPaint = time;
    const sx = image.naturalWidth * crop.x;
    const sy = image.naturalHeight * crop.y;
    const sourceWidth = image.naturalWidth * crop.width;
    const sourceHeight = image.naturalHeight * crop.height;
    const phase = time / 790;
    const gust = 8 + 13 * (.5 + .5 * Math.sin(time / 1740)) ** 2;
    for (let x = 0; x < canvas.width; x += 2) {
      const position = x / canvas.width;
      const offset = gust * (1 - position) * Math.sin(phase - 5 * position);
      ctx.drawImage(image, sx + sourceWidth * position, sy - offset,
        sourceWidth * 2 / canvas.width, sourceHeight, x, 0, 2, canvas.height);
    }
  }
  function syncWind() {
    const play = decoded && inView && !reducedMotion.matches && !document.hidden;
    canvas.hidden = !play;
    if (!play && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (play && !frame) frame = requestAnimationFrame(paint);
  }
  image.onload = () => {
    decoded = true;
    alignScarf();
    new ResizeObserver(alignScarf).observe(hero);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncWind();
    }).observe(hero);
    reducedMotion.addEventListener?.('change', syncWind);
    document.addEventListener('visibilitychange', syncWind);
  };
  image.src = '/assets/storybook-hero.webp';
}



// Full classes still cooling off precede locked classes, then lock time ascends.
function compareLockSchedule(a, b) {
  const now = Date.now();
  const first = a.lockAt ?? Infinity;
  const second = b.lockAt ?? Infinity;
  const firstLocked = first <= now;
  const secondLocked = second <= now;
  return Number(firstLocked) - Number(secondLocked) ||
    first - second ||
    String(a.id).localeCompare(String(b.id));
}
