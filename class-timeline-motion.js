const timelineCompanion = (() => {
  const sprite = timelineDialog.querySelector('.timeline-scroll-prince');
  const prince = sprite.querySelector('.timeline-prince-pose');
  const detail = sprite.querySelector('.timeline-prince-detail');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const accents = [
    null, 'drop', 'stars', 'flowers', 'boat', 'petals', 'bird', 'leaves', 'feather', 'drops',
  ];
  const holiday = document.body.hasAttribute('data-holiday-theme');
  const variantsCount = holiday ? holidayPrinceVariants.length : 9 * accents.length;
  let variant;
  let gesture;
  let current;
  let target;
  let frame;
  let fadeTimer;

  function reset() {
    clearTimeout(fadeTimer);
    cancelAnimationFrame(frame);
    frame = undefined;
    gesture = undefined;
    current = undefined;
    target = undefined;
    sprite.classList.remove('is-following');
  }

  function prepare() {
    reset();
    if (motionPreference.matches) return;
    let next = Math.floor(Math.random() * (variant === undefined ? variantsCount : variantsCount - 1));
    if (variant !== undefined && next >= variant) next++;
    variant = next;
    if (holiday) {
      prince.src = '/assets/holiday-prince-' + holidayPrinceVariants[variant] + '.webp';
      detail.hidden = true;
      return;
    }
    const pose = Math.floor(variant / accents.length) + 1;
    const accent = accents[variant % accents.length];
    prince.src = '/assets/timeline-pose-' + pose + '.webp';
    detail.hidden = !accent;
    if (accent) {
      detail.src = '/assets/timeline-' + (accent === 'drops' ? 'drops' : 'margin-' + accent) + '.webp';
    }
  }

  function paint() {
    frame = undefined;
    const dx = target.x - current.x;
    const dy = target.y - current.y;
    if (Math.hypot(dx, dy) > 0.6) {
      current.x += dx * 0.24;
      current.y += dy * 0.24;
      frame = requestAnimationFrame(paint);
    } else {
      current = { ...target };
    }
    sprite.style.transform = 'translate3d(' + current.x.toFixed(2) + 'px,' + current.y.toFixed(2) + 'px,0)';
  }

  function follow(x, y, anchor) {
    if (motionPreference.matches || !timelineDialog.open || !prince.getAttribute('src')) return;
    clearTimeout(fadeTimer);
    target = {
      x: Math.max(anchor.bounds.left + 4, Math.min(x + anchor.dx, anchor.bounds.right - 70)),
      y: Math.max(anchor.bounds.top + 54, Math.min(y + anchor.dy, anchor.bounds.bottom - 68)),
    };
    current ??= { ...target };
    if (frame === undefined) paint();
    sprite.classList.add('is-following');
  }

  function getAnchor(x, y) {
    const bounds = timelineDialog.getBoundingClientRect();
    return {
      bounds,
      dx: x < bounds.left + bounds.width / 2 ? 19 : -84,
      dy: y > bounds.top + 145 ? -73 : 24,
    };
  }

  function fade() {
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(() => {
      cancelAnimationFrame(frame);
      frame = undefined;
      current = undefined;
      sprite.classList.remove('is-following');
    }, 260);
  }

  timelineDialog.addEventListener('touchstart', event => {
    if (motionPreference.matches || event.touches.length !== 1) return;
    const {identifier, clientX, clientY} = event.touches[0];
    gesture = {identifier, startY: clientY, anchor: getAnchor(clientX, clientY), moved: false};
  }, {passive:true});
  timelineDialog.addEventListener('touchmove', event => {
    if (!gesture || event.touches.length !== 1) return;
    const {identifier, clientX, clientY} = event.touches[0];
    if (identifier !== gesture.identifier) return;
    gesture.moved ||= Math.abs(clientY - gesture.startY) > 9;
    if (gesture.moved) follow(clientX, clientY, gesture.anchor);
  }, {passive:true});
  for (const eventName of ['touchend', 'touchcancel']) {
    timelineDialog.addEventListener(eventName, () => {
      gesture = undefined;
      fade();
    }, {passive:true});
  }
  timelineDialog.addEventListener('wheel', event => {
    if (motionPreference.matches || !event.deltaY) return;
    follow(event.clientX, event.clientY, getAnchor(event.clientX, event.clientY));
    fade();
  }, {passive:true});
  timelineDialog.addEventListener('close', reset);
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) reset();
  });
  return { prepare };
})();


// Shared across interface languages on this browser.
function showTimelineOnFirstVisit() {
  const seenKey = 'pinke-class-timeline-seen';
  try {
    if (localStorage.getItem(seenKey) === '1') return;
  } catch {}
  timelineDialog.addEventListener('close', () => {
    try { localStorage.setItem(seenKey, '1'); } catch {}
  }, {once: true});
  byId('open-class-timeline').click();
}
