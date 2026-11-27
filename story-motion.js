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

function drawSeatStars(track, group) {
  if (!document.body.hasAttribute('data-holiday-theme') ||
      !Number.isInteger(group.capacity) || group.capacity < 1 || group.capacity > 20) return false;
  track.classList.add('seat-stars');
  track.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < group.capacity; index++) {
    const star = el('i', '✦', 'seat-star');
    if (index < group.occupied) star.classList.add('is-lit');
    else if (index === group.occupied) star.classList.add('is-next');
    track.append(star);
  }
  return true;
}

function lightUpdatedSeatTrails(previous, current) {
  if (adminPage || lookupPage || reducedMotion.matches || document.hidden ||
      !document.body.hasAttribute('data-holiday-theme') || !previous.length) return;
  const oldGroups = new Map(previous.map(group => [group.id, group]));
  for (const group of current) {
    const old = oldGroups.get(group.id);
    if (!old || old.occupied >= old.capacity) continue;
    const card = document.getElementById('g-' + group.id);
    if (!card) continue;
    const stars = [...card.querySelectorAll('.seat-star.is-lit')].slice(old.occupied);
    stars.forEach((star, index) => star.animate?.(
      [{ opacity: .24, transform: 'scale(.8)' },
       { opacity: 1, transform: 'scale(1.3)', offset: .55 },
       { opacity: 1, transform: 'scale(1)' }],
      { duration: 560, delay: index * 65, fill: 'backwards', easing: 'ease-out' }
    ));
    if (group.occupied >= group.capacity) storyEffect(card, 'full');
  }
}

const sceneEasterEggs = {
  '英语口语': [
    ['ghost', '逗逗小幽灵', 'حرّك الشبح', .24, .37],
    ['pumpkin', '点亮南瓜灯', 'أضئ اليقطينة', .16, .64],
  ],
  '法语': [
    ['glow', '点亮玻璃罩玫瑰', 'أضئ الوردة', .20, .61],
    ['glow', '唤醒城堡月光', 'أضئ ضوء القمر', .37, .13],
  ],
  '西班牙语': [
    ['glow', '点亮礼物灯', 'أضئ الهدايا', .21, .33],
    ['glow', '点亮橘色星球', 'أضئ الكوكب البرتقالي', .26, .67],
  ],
  '阿拉伯语': [
    ['glow', '点亮星月', 'أضئ الهلال', .13, .13],
    ['glow', '点亮星灯', 'أضئ الفانوس', .17, .60],
  ],
  '雅思': [
    ['glow', '唤醒魔法书', 'أضئ كتاب السحر', .20, .66],
    ['glow', '点亮星图', 'أضئ خريطة النجوم', .15, .30],
  ],
};

const sceneEffects = {
  sky: ['#ffe0af', '✦', '·'],
  prince: ['#ffe0b6', '✦', '✧'],
  fox: ['#ffc5c5', '♥', '✦'],
  pumpkin: ['#ffd096', '✦', '·'],
  sleigh: ['#fbe9bb', '✦', '·'],
  constellation: ['#c4ddff', '✧', '·'],
  tree: ['#e1fff6', '❄', '✦'],
  ghost: ['#eddbff', '✦', '·'],
  french: ['#f1a9c7', '·', '✧'],
  spanish: ['#ffce9c', '✦', '·'],
  arabic: ['#ffe2ad', '☾', '✧'],
  ielts: ['#f5dda9', '✦', '·'],
  finale: ['#efdcff', '✦', '❄'],
};

function sparkleScene(surface, control, event, effect, imagePoint) {
  if (!surface || !event.isTrusted || document.hidden) return;
  surface.querySelector('.scene-burst')?.remove();
  const burst = el('span', undefined, 'scene-burst');
  burst.dataset.effect = effect;
  burst.setAttribute('aria-hidden', 'true');
  const bounds = surface.getBoundingClientRect();
  const narrow = bounds.width < 500;
  const buttonBounds = event.detail && !imagePoint ? null : control.getBoundingClientRect();
  const x = imagePoint?.x ?? (event.detail ? event.clientX - bounds.left : buttonBounds.left + buttonBounds.width / 2 - bounds.left);
  const y = imagePoint?.y ?? (event.detail ? event.clientY - bounds.top : buttonBounds.top + buttonBounds.height / 2 - bounds.top);
  const [color, major, minor] = sceneEffects[effect];
  setStoryStyle(burst, { left: x + 'px', top: y + 'px', '--spark-color': color });
  if (effect === 'constellation' && imagePoint) burst.style.setProperty('--constellation-scale', imagePoint.scale);
  burst.append(el('span', undefined, 'scene-burst-ring'));
  if (!reducedMotion.matches) {
    if (['spanish', 'ielts', 'ghost', 'tree', 'prince', 'sleigh', 'constellation', 'finale'].includes(effect)) {
      const motif = el('span', undefined, 'scene-motif');
      const length = effect === 'constellation' ? 4 : 3;
      for (let index = 0; index < length; index++) {
        const part = el('i');
        part.style.setProperty('--step', index);
        motif.append(part);
      }
      burst.append(motif);
    }
    const count = effect === 'finale' ? 21 : 12;
    for (let index = 0; index < count; index++) {
      const spark = el('span', index % 3 === 0 ? major : minor, 'scene-burst-spark');
      const angle = index * 2.4;
      const radius = (narrow ? 52 : 75) + (index % 4) * 13;
      let dx = Math.cos(angle) * radius;
      let dy = Math.sin(angle) * radius * .70;
      if (effect === 'french' || effect === 'tree') dy = 24 + (index % 5) * 16;
      if (effect === 'sleigh') { dx = -28 - index * 8; dy = Math.sin(index * .8) * 14; }
      if (effect === 'prince') { dx *= .76; dy *= .63; }
      setStoryStyle(spark, {
        '--spark-x': Math.round(dx) + 'px',
        '--spark-y': Math.round(dy) + 'px',
        '--spark-delay': index * 26 + 'ms',
      });
      if (effect === 'pumpkin' && index % 4 === 0) spark.classList.add('scene-bat');
      burst.append(spark);
    }
  }
  surface.append(burst);
  setTimeout(() => burst.remove(), reducedMotion.matches ? 300 : 1950);
}

function heroArtworkPoint(width, height, compact, x, y) {
  const artWidth = compact ? Math.max(width, height * 16 / 9) : height * 16 / 9;
  const artHeight = artWidth * 9 / 16;
  return { x: width - artWidth + x * artWidth, y: (height - artHeight) / 2 + y * artHeight, scale: artWidth / 1536 };
}

function paintPrismSpiral(context, shape, age, width, height) {
  const duration = 1250;
  if (age >= duration) return;

  const time = age / duration;
  const opacity = Math.min(1, time * 10, (1 - time) * 4);
  const radius = Math.min(width * .43, height * .53, 280);
  const focusX = shape.x - radius * .24;
  const focusY = shape.y - radius * .14;
  for (let index = 0; index < 64; index++) {
    const angle = index * 2.39996 + time * .48;
    const reach = radius * (.43 + (index % 17) * .038);
    const distance = reach * (.55 + time * .45);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const x = focusX + dx * distance;
    const y = focusY + dy * distance;
    context.globalAlpha = opacity * (.18 + (index % 5) * .11);
    context.strokeStyle = '#e0eaff';
    context.lineWidth = index % 9 === 0 ? 1 : .5;
    context.beginPath();
    context.moveTo(x - dx * distance * time * .46, y - dy * distance * time * .46);
    context.lineTo(x, y);
    if (index % 9 === 0) {
      context.moveTo(x - 3, y);
      context.lineTo(x + 3, y);
      context.moveTo(x, y - 3);
      context.lineTo(x, y + 3);
    }
    context.stroke();
  }

  for (let index = 0; index < 43; index++) {
    const depth = (index + 1) / 43;
    const perspective = .075 + .925 * depth ** 2.8;
    const angle = index * .22 - time * 1.45 + .4;
    const outwardX = Math.cos(angle);
    const outwardY = Math.sin(angle);
    const x = focusX + radius * perspective * (.34 + outwardX * .38);
    const y = focusY + radius * perspective * (.26 + outwardY * .34);
    const length = radius * perspective * (.44 + time * .27);
    const thickness = Math.max(.7, radius * perspective * .076);

    context.save();
    context.translate(x, y);
    context.rotate(angle + .5);
    context.globalAlpha = opacity * (.42 + perspective * .58);
    const glass = context.createLinearGradient(0, -thickness, length, thickness);
    const hue = (index * 28 + time * 260) % 360;
    glass.addColorStop(0, 'rgba(199, 218, 255, .42)');
    glass.addColorStop(.25, '#fff9ff');
    glass.addColorStop(.47, 'hsl(' + hue + ' 91% 77%)');
    glass.addColorStop(.60, 'hsl(' + ((hue + 95) % 360) + ' 93% 87%)');
    glass.addColorStop(.78, '#fffaff');
    glass.addColorStop(1, 'rgba(204, 223, 255, .68)');
    context.fillStyle = glass;
    context.strokeStyle = 'rgba(255, 255, 255, .68)';
    context.lineWidth = .65;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(length * .95, -thickness * .58);
    context.lineTo(length, thickness * .22);
    context.lineTo(length * .96, thickness * .68);
    context.lineTo(thickness * .25, thickness * .46);
    context.closePath();
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(thickness * .25, thickness * .46);
    context.lineTo(length * .95, -thickness * .58);
    context.stroke();
    context.restore();
  }
  context.globalAlpha = 1;
}

function bindHeroParticles(hero, control) {
  const canvas = el('canvas', undefined, 'hero-particles');
  const context = canvas.getContext('2d');
  const stencil = document.createElement('canvas').getContext('2d');
  if (!context || !stencil || typeof Path2D !== 'function') return;
  canvas.setAttribute('aria-hidden', 'true');
  hero.append(canvas);

  const ghost = new Path2D('M24 82V57C24 37 36 27 52 27S80 39 80 57V82Q73 93 66 83Q59 75 52 84Q45 93 38 83Q31 75 24 82Z');
  const hat = new Path2D('M31 37Q31 11 52 10Q66 8 83 23L76 29Q67 21 65 36Z');
  const trim = new Path2D('M30 35Q49 28 67 33L69 40Q49 36 30 43Z');
  const designs = [
    [[ghost, '#ffefd5'], [hat, '#f38d84'], [trim, '#fff6e8'],
      [new Path2D('M89 24A6 6 0 1 1 77 24A6 6 0 1 1 89 24Z'), '#fff6e8'],
      [new Path2D('M41 54H47V61H41ZM58 54H64V61H58ZM50 65H56V70H50Z'), null]],
    [[new Path2D('M53 10L62 39L87 40L67 57L73 85L53 69L32 85L39 57L20 40L45 39Z'), '#ffdc86']],
    [[new Path2D('M51 32Q46 18 55 13L62 17Q54 23 58 34Z'), '#cfeeaa'],
      [new Path2D('M53 32C28 20 17 43 23 64C28 86 68 92 80 73C96 49 77 24 53 32Z'), '#ffac62'],
      [new Path2D('M34 54L43 43L47 56ZM59 56L64 43L73 54ZM37 64L50 69L56 64L68 64Q53 83 37 64Z'), null]],
    [[new Path2D('M53 28C40 8 18 23 23 45C27 62 44 75 53 84C63 74 80 61 84 44C90 22 66 9 53 28Z'), '#ff9fac']],
    [[new Path2D('M65 14C30 8 12 44 27 69C39 91 74 93 86 69C53 80 36 40 65 14Z'), '#fff0ae']],
    [[new Path2D('M53 9L68 33H61L77 53H69L86 74H59V87H47V74H20L37 53H29L45 33H38Z'), '#a9f1cd'],
      [new Path2D('M47 74H59V87H47Z'), '#f6c69a']],
  ];
  const patterns = designs.map(layers => {
    const points = [];
    const topFirst = [...layers].reverse();
    for (let y = 8; y < 93; y += 2) {
      for (let x = 20; x < 90; x += 2) {
        const layer = topFirst.find(([path]) => stencil.isPointInPath(path, x, y));
        if (layer?.[1]) points.push({x, y, color: layer[1]});
      }
    }
    return points;
  });

  let sparks = [];
  let frame = 0;
  let shape = null;
  let lastPattern = -1;
  let lastSample = 0;
  let activeTouch = null;
  let startX = 0;
  let visible = true;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    sparks = [];
    shape = null;
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(hero.clientWidth * ratio);
    canvas.height = Math.round(hero.clientHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function paint(now) {
    frame = 0;
    context.clearRect(0, 0, hero.clientWidth, hero.clientHeight);
    sparks = sparks.filter(spark => now - spark.start < 650);
    for (const spark of sparks) {
      const age = Math.max(0, (now - spark.start) / 650);
      context.globalAlpha = (1 - age) * .8;
      context.fillStyle = spark.color;
      context.fillRect(spark.x + spark.dx * age, spark.y + spark.dy * age, spark.size, spark.size);
    }
    if (shape) {
      const age = now - shape.start;
      if (age >= (shape.points ? 1800 : 1250)) {
        shape = null;
      } else if (!shape.points) {
        paintPrismSpiral(context, shape, age, hero.clientWidth, hero.clientHeight);
      } else {
        const progress = 1 - (1 - Math.min(1, Math.max(0, age / 620))) ** 3;
        const fade = Math.min(1, (1800 - age) / 540);
        const spin = (1 - progress) * 2.4;
        const scale = hero.clientWidth < 480 ? .95 : 1.35;
        for (const [index, point] of shape.points.entries()) {
          const distance = (32 + index % 44) * (1 - progress);
          const angle = index * 2.39996 + spin;
          const x = shape.x + (point.x - 54) * scale + Math.cos(angle) * distance;
          const y = shape.y + (point.y - 50) * scale + Math.sin(angle) * distance;
          context.globalAlpha = fade * (.65 + .35 * Math.sin(index + now / 135) ** 2);
          context.fillStyle = point.color;
          const size = index % 11 === 0 ? 2.6 : 1.6;
          context.fillRect(x, y, size, size);
        }
      }
    }
    context.globalAlpha = 1;
    if (sparks.length || shape) frame = requestAnimationFrame(paint);
  }

  function localPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return {x: event.clientX - bounds.left, y: event.clientY - bounds.top};
  }

  function reveal(point) {
    const width = hero.clientWidth;
    const height = hero.clientHeight;
    const pick = Math.floor(Math.random() * (patterns.length + 1 - Number(lastPattern >= 0)));
    lastPattern = lastPattern >= 0 && pick >= lastPattern ? pick + 1 : pick;
    shape = {
      points: patterns[lastPattern] ?? null,
      x: Math.max(55, Math.min(width - 55, point.x)),
      y: Math.max(58, Math.min(height - 58, point.y)),
      start: performance.now(),
    };
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function enabled() {
    return visible && !document.hidden && !reducedMotion.matches;
  }

  hero.addEventListener('pointerdown', event => {
    if (!enabled() || event.pointerType !== 'touch' || !event.isPrimary) return;
    activeTouch = event.pointerId;
    startX = event.clientX;
  }, {passive:true});
  hero.addEventListener('pointermove', event => {
    if (!enabled() || !event.isPrimary) return;
    if (event.pointerType === 'touch' && activeTouch !== event.pointerId) return;
    const now = performance.now();
    if (now - lastSample < 24) return;
    lastSample = now;
    const point = localPoint(event);
    for (let index = 0; index < 5; index++) {
      sparks.push({
        ...point, start: now, size: 1 + Math.random() * 2,
        dx: (Math.random() - .5) * 90, dy: (Math.random() - .65) * 75,
        color: index === 0 ? '#ffd399' : '#edf6ff',
      });
    }
    if (event.pointerType === 'touch' && Math.abs(event.clientX - startX) > 32) {
      activeTouch = null;
      reveal(point);
    }
    if (!frame) frame = requestAnimationFrame(paint);
  }, {passive:true});
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
    hero.addEventListener(name, () => { activeTouch = null; }, {passive:true});
  }
  control.addEventListener('click', event => {
    if (!enabled()) return;
    reveal(event.detail ? localPoint(event) : {x: hero.clientWidth * .76, y: hero.clientHeight * .52});
  });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  else window.addEventListener('resize', resize, {passive:true});
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) stop();
  }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  reducedMotion.addEventListener?.('change', () => { if (reducedMotion.matches) stop(); });
  resize();
}

function bindHeroInteractions() {
  const background = document.querySelector('.hero-touch');
  if (!background || document.body.dataset.page !== 'home' ||
      !document.body.hasAttribute('data-holiday-theme')) return;
  const hero = background.closest('.hero');
  const compact = matchMedia('(max-width: 630px)');
  background.hidden = false;
  bindHeroParticles(hero, background);

  const spots = [
    ['prince', '点亮小王子', .775, .342],
    ['fox', '逗逗小狐狸', .637, .545],
    ['pumpkin', '点亮南瓜灯', .845, .704],
    ['constellation', '点亮射手座', .644, .127],
    ['tree', '点亮圣诞树', .945, .219],
  ].map(([effect, label, x, y]) => {
    const control = el('button', undefined, 'hero-hotspot');
    control.type = 'button';
    control.setAttribute('aria-label', label);
    control.addEventListener('click', event => {
      const point = heroArtworkPoint(hero.clientWidth, hero.clientHeight, compact.matches, x, y);
      sparkleScene(hero, control, event, effect, point);
    });
    hero.append(control);
    return { control, x, y };
  });

  const positionSpots = () => {
    for (const {control,x,y} of spots) {
      const point = heroArtworkPoint(hero.clientWidth, hero.clientHeight, compact.matches, x, y);
      control.hidden = point.x < 12 || point.x > hero.clientWidth - 12 || point.y < 12 || point.y > hero.clientHeight - 12;
      setStoryStyle(control, {left: point.x + 'px', top: point.y + 'px'});
    }
  };
  positionSpots();
  if ('ResizeObserver' in window) new ResizeObserver(positionSpots).observe(hero);
  else window.addEventListener('resize', positionSpots, {passive:true});

  const sleigh = hero.querySelector('.hero-sleigh');
  if (sleigh) {
    sleigh.removeAttribute('aria-hidden');
    const control = el('button', undefined, 'hero-hotspot sleigh-hotspot');
    control.type = 'button';
    control.setAttribute('aria-label', '点亮圣诞雪橇');
    control.addEventListener('click', event => sparkleScene(hero, control, event, 'sleigh'));
    sleigh.append(control);
  }

  const mark = document.querySelector('.brand .mark');
  const brand = mark?.parentElement;
  if (mark && brand) {
    const logo = el('button', undefined, 'mark logo-egg');
    logo.type = 'button';
    logo.textContent = mark.textContent;
    logo.setAttribute('aria-label', '语言小班星标');
    mark.replaceWith(logo);
    let taps = 0;
    let reset;
    logo.addEventListener('click', event => {
      clearTimeout(reset);
      if (++taps === 5) {
        taps = 0;
        sparkleScene(hero, logo, event, 'finale', {x: hero.clientWidth * .30, y: hero.clientHeight * .48});
      } else {
        reset = setTimeout(() => { taps = 0; }, 1800);
      }
    });
  }
}

if (document.body.hasAttribute('data-holiday-theme')) {
  const pauseDecorations = () => document.body.toggleAttribute('data-motion-paused', document.hidden);
  pauseDecorations();
  document.addEventListener('visibilitychange', pauseDecorations);
}

function startHolidayArtwork() {
  if (document.body.dataset.page !== 'home' ||
      !document.body.hasAttribute('data-holiday-theme')) return;
  const body = document.body;
  body.dataset.artReady = '';
  const syncMotion = () => {
    body.toggleAttribute('data-hero-motion', !document.hidden && !reducedMotion.matches && !navigator.connection?.saveData);
  };
  syncMotion();
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener?.('change', syncMotion);
  bindHeroInteractions();
}

const characterByLanguage = {
  '法语': [4, 'french'],
  '西班牙语': [0, 'pumpkin'],
  '阿拉伯语': [3, 'arabic'],
  '雅思': [15, 'ielts'],
  '日语': [5, 'spanish'],
};

function smallClassIllustration(group, interactive = true) {
  const englishCharacters = [[10, 'ghost'], [2, 'fox'], [0, 'pumpkin']];
  const number = Number(group.number) || 1;
  const [slot, effect] = group.language === '英语口语'
    ? englishCharacters[(number - 1) % englishCharacters.length]
    : characterByLanguage[group.language] ?? [2, 'fox'];
  const art = el(interactive ? 'button' : 'span', undefined, 'class-illustration class-character');
  setStoryStyle(art, { '--art-x': (slot % 4) * 100 / 3 + '%', '--art-y': Math.floor(slot / 4) * 100 / 3 + '%' });
  if (interactive) {
    art.type = 'button';
    art.setAttribute('aria-label', '触碰插画');
    art.addEventListener('click', event => sparkleScene(art.closest('.card'), art, event, effect));
  } else {
    art.setAttribute('aria-hidden', 'true');
  }
  return art;
}

function addSceneEasterEggs(heading, illustration, language) {
  const arabic = document.documentElement.lang === 'ar';
  let effectTimeout;
  const controls = [
    ['scene', '触碰插画', 'استكشف الرسم', .24, .46],
    ...(sceneEasterEggs[language] ?? []),
  ];
  for (const [effect, label, arabicLabel, right, top] of controls) {
    const control = el('button', undefined, 'scene-spot scene-spot-' + effect);
    control.type = 'button';
    control.setAttribute('aria-label', arabic ? arabicLabel : label);
    if (effect !== 'scene') {
      control.style.insetInlineEnd = 'calc(var(--scene-height) * ' + right + ')';
      control.style.top = 'calc(var(--scene-height) * ' + top + ')';
    }
    control.addEventListener('click', event => {
      const languageEffect = {'法语':'french','西班牙语':'spanish','阿拉伯语':'arabic','雅思':'ielts'}[language];
      sparkleScene(illustration.closest('.card'), control, event, languageEffect ?? (effect === 'scene' ? 'sky' : effect));
      clearTimeout(effectTimeout);
      const className = effect === 'ghost' ? 'scene-ghost-active' : 'scene-pumpkin-active';
      illustration.classList.remove('scene-ghost-active', 'scene-pumpkin-active');
      illustration.style.setProperty('--glow-right', 'calc(var(--scene-height) * ' + right + ' + 14px)');
      illustration.style.setProperty('--glow-top', top * 100 + '%');
      void illustration.offsetWidth;
      illustration.classList.add(className);
      effectTimeout = setTimeout(() => illustration.classList.remove(className), 1150);
    });
    heading.append(control);
  }
}

if (document.body.hasAttribute('data-holiday-theme')) {
  for (const control of document.querySelectorAll('.ambient-egg')) {
    let timeout;
    control.hidden = false;
    control.addEventListener('click', () => {
      clearTimeout(timeout);
      control.classList.remove('is-awake');
      void control.offsetWidth;
      control.classList.add('is-awake');
      timeout = setTimeout(() => control.classList.remove('is-awake'), 850);
    });
  }
}

function lightStorySky() {
  const sky = document.querySelector('.hero-sky');
  const hero = sky.closest('.hero');
  if (document.body.hasAttribute('data-holiday-theme')) {
    if (!reducedMotion.matches) {
      const meteor = el('i', undefined, 'sky-comet magic-meteor');
      meteor.style.setProperty('--delay', 8 + Math.random() * 9 + 's');
      sky.append(meteor);
      sky.hidden = false;
      if (document.body.dataset.page === 'home') {
        setTimeout(() => {
          if (document.hidden || reducedMotion.matches || document.querySelector('dialog[open]') ||
              document.querySelector('.scene-burst')) return;
          const edge = document.querySelector('.browse-controls');
          const edgeBounds = edge?.getBoundingClientRect();
          if (edgeBounds && edgeBounds.bottom > 22 && edgeBounds.bottom < innerHeight - 30 && Math.random() < .65) {
            const kind = ['ghost', 'bell', 'pumpkin'][Math.floor(Math.random() * 3)];
            const surprise = el('i', undefined, 'edge-visitor edge-visitor-' + kind);
            surprise.setAttribute('aria-hidden', 'true');
            edge.append(surprise);
            setTimeout(() => surprise.remove(), 3050);
            return;
          }
          const inView = [...document.querySelectorAll('.scene-spot-pumpkin, .scene-spot-glow')].filter(control => {
            const bounds = control.getBoundingClientRect();
            return bounds.top > 0 && bounds.bottom <= window.innerHeight;
          });
          inView[Math.floor(Math.random() * inView.length)]?.click();
        }, 29000 + Math.random() * 20000);
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          sky.classList.toggle('offscreen', !entry.isIntersecting);
        }).observe(hero);
      }
    }
    return;
  }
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

const holidayPrinceVariants = ['sled', 'skate'];

function followTouchWithPrince() {
  const prince = el('img', undefined, 'touch-prince');
  prince.alt = '';
  prince.draggable = false;
  document.body.append(prince);
  const holiday = document.body.hasAttribute('data-holiday-theme');
  const variants = holiday
    ? holidayPrinceVariants
    : ['run', 'ski', 'dive', 'parachute', 'cake', 'surf', 'plane', 'cherries', 'fox'];
  const assetPrefix = holiday ? '/assets/holiday-prince-' : '/assets/prince-play-';
  const storageKey = 'last-touch-prince';
  let lastVariant;

  function choosePrince() {
    try { lastVariant = localStorage.getItem(storageKey) ?? lastVariant; } catch {}
    const choices = variants.filter(variant => variant !== lastVariant);
    lastVariant = choices[Math.floor(Math.random() * choices.length)];
    prince.src = assetPrefix + lastVariant + '.webp';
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
  if (document.body.hasAttribute('data-holiday-theme')) return;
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
    if (time - lastPaint < 48) return;
    lastPaint = time;
    const sx = image.naturalWidth * crop.x;
    const sy = image.naturalHeight * crop.y;
    const sourceWidth = image.naturalWidth * crop.width;
    const sourceHeight = image.naturalHeight * crop.height;
    const phase = time / 790;
    const gust = 8 + 13 * (.5 + .5 * Math.sin(time / 1740)) ** 2;
    for (let x = 0; x < canvas.width; x += 4) {
      const position = x / canvas.width;
      const offset = gust * (1 - position) * Math.sin(phase - 5 * position);
      ctx.drawImage(image, sx + sourceWidth * position, sy - offset,
        sourceWidth * 4 / canvas.width, sourceHeight, x, 0, 4, canvas.height);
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
