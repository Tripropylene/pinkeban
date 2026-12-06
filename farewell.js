(() => {
  'use strict';

  const copy = window.FAREWELL_COPY || {};
  const reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const isLowEndDevice = () => {
    const cores = Number(navigator.hardwareConcurrency || 4);
    const mem = Number(navigator.deviceMemory || 4);
    return cores <= 2 || mem <= 2;
  };
  const shouldReduceMotion = () => Boolean(reducedMotionQuery.matches || isLowEndDevice());

  const byId = id => document.getElementById(id);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const classSummaryByCode = new Map();
  const classDetailCache = new Map();

  function formatScheduleSlots(schedule) {
    if (!Array.isArray(schedule) || !schedule.length) return [];
    return schedule.map(slot => {
      const dayLabel = WEEKDAYS[(Number(slot.day) || 1) - 1] || '';
      return `${dayLabel} ${slot.start}–${slot.end}`.trim();
    });
  }

  function lookupBatch2Time(code) {
    const days = copy.batch2?.days || [];
    for (const day of days) {
      for (const item of day.classes || []) {
        if (item.code.toUpperCase() === String(code || '').toUpperCase()) {
          return `${day.date} ${item.time}`;
        }
      }
    }
    return '';
  }

  function sealClassForStatus(status, locked) {
    if (locked || status === '已锁班') return 'wax-seal';
    if (String(status || '').includes('待锁')) return 'wax-seal is-pending';
    return 'wax-seal is-open';
  }

  async function copyTextSafe(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      area.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  // ===================== 1. Hydrate Text from copy.js & Mount Preserved Menu =====================
  function hydrateStaticCopy() {
    if (copy.pageTitle) document.title = copy.pageTitle;
    if (copy.brand) byId('brand-name').textContent = copy.brand;
    if (copy.menu?.label) byId('menu-label').textContent = copy.menu.label;
    if (copy.introOverlay?.skip) byId('intro-skip').textContent = copy.introOverlay.skip;
    if (copy.introOverlay?.hint) byId('intro-hint').textContent = copy.introOverlay.hint;
    if (copy.hero?.playLabel) byId('hero-play-text').textContent = copy.hero.playLabel;

    byId('lookup-heading').textContent = copy.lookup?.heading || '查一下我的班';
    byId('lookup-input').placeholder = copy.lookup?.placeholder || '输入微信昵称、英文名或班号';
    byId('lookup-submit').textContent = copy.lookup?.button || '查班';

    byId('notice-title').textContent = copy.notice?.title || '';
    const noticeBody = byId('notice-body');
    noticeBody.replaceChildren();
    for (const p of copy.notice?.paragraphs || []) {
      noticeBody.append(el('p', '', p));
    }

    byId('batch2-title').textContent = copy.batch2?.title || '第二批预计首课';
    byId('batch2-sub').textContent = copy.batch2?.subtitle || '';
    byId('batch2-note').textContent = copy.batch2?.note || '';

    byId('batch3-title').textContent = copy.batch3?.title || '第三批班级';
    byId('batch3-sub').textContent = copy.batch3?.subtitle || '';

    byId('footer-lamp-caption').textContent = copy.footer?.lampHint || '点亮这盏小灯';
    byId('footer-blessing').textContent = copy.footer?.blessing || '';
    byId('ticket-modal-hint').textContent = copy.lookup?.saveTicketHint || '长按下方图片保存';
    byId('ticket-modal-close').textContent = copy.lookup?.closeModal || '关闭';
  }

  function setupMenu() {
    const menu = byId('home-menu');
    const trigger = menu.querySelector('summary');
    const actions = byId('home-menu-actions');
    actions.replaceChildren();

    const closeMenu = (restoreFocus = false) => {
      menu.open = false;
      if (restoreFocus) trigger.focus();
    };

    const lookupBtn = el('button', '', '');
    lookupBtn.type = 'button';
    lookupBtn.append(el('span', '', copy.menu?.lookup || '查班 / 找同学'));
    lookupBtn.addEventListener('click', () => {
      closeMenu();
      const target = byId('lookup-section');
      target.scrollIntoView({ behavior: shouldReduceMotion() ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => byId('lookup-input').focus(), 220);
    });
    actions.append(lookupBtn);

    const timelineDialog = byId('class-timeline-modal');
    if (timelineDialog) {
      const timelineBtn = el('button', 'menu-timeline', '');
      timelineBtn.type = 'button';
      timelineBtn.id = 'open-class-timeline';
      timelineBtn.setAttribute('aria-haspopup', 'dialog');
      timelineBtn.append(el('span', '', copy.menu?.timeline || '查看送班时间表'), el('span', 'menu-tag', '✿'));
      timelineBtn.addEventListener('click', () => {
        closeMenu();
        const template = byId('class-timeline-zh');
        if (template) {
          byId('class-timeline-content').replaceChildren(template.content.cloneNode(true));
        }
        const closeBtn = byId('close-class-timeline');
        if (closeBtn) closeBtn.textContent = '关闭';
        if (typeof timelineCompanion !== 'undefined' && timelineCompanion.prepare) {
          timelineCompanion.prepare();
        }
        timelineDialog.showModal();
        timelineDialog.scrollTop = 0;
      });
      actions.append(timelineBtn);
    }

    actions.append(el('div', 'menu-divider'));

    const links = [
      { href: '/christmas-tree', label: copy.menu?.christmasTree || '星光圣诞树', tag: '✦' },
      { href: '/everglow', label: copy.menu?.everglow || '秘境魔法学院（3D）', tag: '3D' },
      { href: '/everglow/study.html', label: copy.menu?.lightStudy || '轻量学习', tag: '✧' },
    ];
    for (const item of links) {
      const a = el('a', '', '');
      a.href = item.href;
      a.append(el('span', '', item.label), el('span', 'menu-tag', item.tag));
      actions.append(a);
    }

    actions.addEventListener('click', event => {
      if (event.target.closest('a, button:not(:disabled)')) closeMenu();
    }, { capture: true });

    document.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) closeMenu();
    });

    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        closeMenu(true);
      }
    });
  }

  // ===================== 2. Hero Video Controller =====================
  const HERO_VIDEOS = [
    { src: './hero.mp4', poster: './hero-poster.jpg', position: 'center 56%', orientation: 'portrait', fadeAtLoopBoundary: true },
    { src: '/media/hero-aurora.mp4', poster: './hero-aurora-poster.jpg', position: 'center center', orientation: 'landscape' },
  ];

  function pickNextHeroVideo() {
    const key = 'pinke_next_hero_index';
    for (const storageName of ['localStorage', 'sessionStorage']) {
      try {
        const storage = window[storageName];
        const storedIndex = Number(storage.getItem(key));
        const index = Number.isInteger(storedIndex) && HERO_VIDEOS[storedIndex] ? storedIndex : 0;
        storage.setItem(key, String((index + 1) % HERO_VIDEOS.length));
        return HERO_VIDEOS[index];
      } catch (_) {}
    }
    return HERO_VIDEOS[0];
  }

  function setupHeroVideo() {
    const video = byId('hero-video');
    const ambientBg = document.querySelector('.hero-ambient-bg');
    const ambientCanvas = byId('hero-ambient-canvas');
    const ambientCtx = ambientCanvas ? ambientCanvas.getContext('2d') : null;
    const playOverlay = byId('hero-play-overlay');
    const playBtn = byId('hero-toggle-play');
    const muteBtn = byId('hero-toggle-mute');
    const playIcon = byId('hero-play-icon');
    const muteIcon = byId('hero-mute-icon');
    const soundPreferenceKey = 'pinke_hero_sound';
    let soundEnabled = true;
    try {
      soundEnabled = localStorage.getItem(soundPreferenceKey) !== 'off';
    } catch (_) {}
    let playAttempt = 0;
    let userPaused = false;
    let mediaFailed = false;

    const chosen = pickNextHeroVideo();
    const heroStage = video.closest('.hero-stage');
    if (heroStage) heroStage.dataset.orientation = chosen.orientation || 'landscape';
    video.poster = chosen.poster;
    video.style.objectPosition = chosen.position;
    video.volume = 0.42;
    if (ambientBg) ambientBg.src = chosen.poster;

    // Live color-matched starry extension canvas behind portrait video (~12fps, ultra lightweight)
    let ambientTimer = 0;
    const paintAmbient = () => {
      if (!ambientCtx || chosen.orientation !== 'portrait' || shouldReduceMotion()) return;
      if (video.paused || document.hidden || video.readyState < 2) return;
      try {
        ambientCtx.drawImage(video, 0, 0, ambientCanvas.width, ambientCanvas.height);
        ambientCanvas.classList.add('is-live');
      } catch (_) {}
    };
    const startAmbientLoop = () => {
      if (ambientTimer || chosen.orientation !== 'portrait' || shouldReduceMotion()) return;
      paintAmbient();
      ambientTimer = setInterval(paintAmbient, 85);
    };
    const stopAmbientLoop = () => {
      if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = 0; }
    };
    video.addEventListener('play', startAmbientLoop);
    video.addEventListener('pause', stopAmbientLoop);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAmbientLoop();
      else if (!video.paused) startAmbientLoop();
    });

    const updatePlayIcon = () => {
      const paused = video.paused;
      playBtn.setAttribute('aria-label', paused ? (copy.hero?.playLabel || '播放短片') : (copy.hero?.pauseLabel || '暂停短片'));
      playIcon.innerHTML = paused
        ? '<polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="none"></polygon>'
        : '<line x1="9" y1="6" x2="9" y2="18"></line><line x1="15" y1="6" x2="15" y2="18"></line>';
    };

    const updateMuteIcon = () => {
      muteBtn.setAttribute('aria-label', soundEnabled ? (copy.hero?.muteLabel || '静音') : (copy.hero?.unmuteLabel || '开启声音'));
      muteIcon.innerHTML = !soundEnabled
        ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line>'
        : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.8 5.8a9 9 0 0 1 0 12.4"></path>';
    };

    const playVideo = async (withSound = soundEnabled) => {
      if (mediaFailed) return;
      const attempt = ++playAttempt;
      video.muted = !withSound;
      try {
        await video.play();
        if (attempt === playAttempt) playOverlay.hidden = true;
      } catch (error) {
        if (attempt !== playAttempt || error.name === 'AbortError') return;
        if (withSound && error.name === 'NotAllowedError') {
          return playVideo(false);
        }
        if (!mediaFailed) playOverlay.hidden = false;
      }
      updatePlayIcon();
    };

    playOverlay.addEventListener('click', () => {
      userPaused = false;
      void playVideo();
    });

    playBtn.addEventListener('click', () => {
      userPaused = !video.paused;
      if (userPaused) {
        ++playAttempt;
        video.pause();
        updatePlayIcon();
      } else {
        void playVideo();
      }
    });

    muteBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(soundPreferenceKey, soundEnabled ? 'on' : 'off');
      } catch (_) {}
      updateMuteIcon();
      if (!soundEnabled) video.muted = true;
      if (!userPaused) void playVideo();
    });

    document.addEventListener('click', event => {
      if (!event.isTrusted || userPaused || !soundEnabled || (!video.muted && !video.paused)) return;
      if (event.target.closest('.hero-controls, #hero-play-overlay')) return;
      void playVideo();
    }, { capture: true });

    video.addEventListener('play', () => {
      playOverlay.hidden = true;
      updatePlayIcon();
    });
    if (chosen.fadeAtLoopBoundary) {
      video.addEventListener('timeupdate', () => {
        if (!video.duration || video.paused) return;
        const remain = video.duration - video.currentTime;
        const dim = remain < 0.35 || video.currentTime < 0.28;
        video.style.opacity = dim ? '0.86' : '1';
      });
      video.style.transition = 'opacity 0.28s ease';
    }
    video.addEventListener('pause', updatePlayIcon);
    video.addEventListener('error', () => {
      // Fallback cleanly to poster if video fails to load
      mediaFailed = true;
      playOverlay.hidden = true;
      playBtn.hidden = true;
      muteBtn.hidden = true;
    });

    const retryAutoplay = () => {
      if (!userPaused && video.paused && !document.hidden) void playVideo();
    };
    document.addEventListener('WeixinJSBridgeReady', retryAutoplay);
    document.addEventListener('visibilitychange', retryAutoplay);

    updatePlayIcon();
    updateMuteIcon();

    video.src = chosen.src;
    void playVideo();
  }

  // ===================== 3. Opening Christmas Gift Canvas Animation =====================
  function runIntroAnimation() {
    const overlay = byId('intro-overlay');
    const canvas = byId('intro-canvas');
    const skipBtn = byId('intro-skip');
    const giftStage = byId('intro-gift-stage');

    let finished = false;
    let rafId = 0;
    let autoOpenTimer = 0;
    let endTimer = 0;
    let safetyTimer = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(autoOpenTimer);
      clearTimeout(endTimer);
      clearTimeout(safetyTimer);
      cancelAnimationFrame(rafId);
      overlay.classList.add('is-hiding');
      setTimeout(() => { overlay.hidden = true; }, 760);
    };

    try {
      const todayKey = 'pinke_farewell_seen_' + new Date().toISOString().slice(0, 10);
      let seenToday = false;
      try {
        seenToday = localStorage.getItem(todayKey) === '1';
        localStorage.setItem(todayKey, '1');
      } catch (_) {}

      if (shouldReduceMotion()) {
        giftStage.classList.add('is-opened');
        setTimeout(finish, 420);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        finish();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let width = 0;
      let height = 0;
      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

      const snow = Array.from({ length: 42 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.7 + Math.random() * 1.9,
        vx: -0.2 + Math.random() * 0.4,
        vy: 0.35 + Math.random() * 0.85,
        a: 0.25 + Math.random() * 0.55,
      }));

      const petals = [];
      const sparks = [];
      const rings = [];
      let opened = false;
      let openTime = 0;

      const PALETTE = ['#f2c97d', '#e8a6a4', '#fff6e6', '#f7dda4'];

      function spawnFirework(cx, cy, count, scale = 1) {
        rings.push({ x: cx, y: cy, r: 4, maxR: 54 * scale, alpha: 0.36 });
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
          const speed = (1.1 + Math.random() * 2.6) * scale;
          sparks.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.4,
            r: 1.1 + Math.random() * 2.1,
            color: PALETTE[i % PALETTE.length],
            alpha: 0.95,
            decay: 0.011 + Math.random() * 0.01,
            gravity: 0.025,
          });
        }
      }

      function spawnPetals(cx, cy, count) {
        const petalColors = ['#c95b63', '#d97a7e', '#e9a4a2', '#b54650', '#f0c5b8'];
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
          const speed = 1.8 + Math.random() * 4.2;
          petals.push({
            x: cx + (Math.random() - 0.5) * 34,
            y: cy + (Math.random() - 0.5) * 20,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            size: 5 + Math.random() * 6.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.09,
            tilt: Math.random() * Math.PI,
            vtilt: 0.04 + Math.random() * 0.05,
            color: petalColors[i % petalColors.length],
            alpha: 0.95,
          });
        }
      }

      function triggerOpen(isCompact) {
        if (opened) return;
        opened = true;
        openTime = performance.now();
        giftStage.classList.add('is-opened');

        const cx = width * 0.5;
        const cy = height * 0.48;
        spawnPetals(cx, cy, isCompact ? 18 : 34);
        spawnFirework(cx, cy - 20, isCompact ? 24 : 38, isCompact ? 0.85 : 1.05);

        if (!isCompact) {
          setTimeout(() => {
            if (!finished) spawnFirework(width * 0.28, height * 0.28, 30, 0.9);
          }, 420);
          setTimeout(() => {
            if (!finished) spawnFirework(width * 0.72, height * 0.24, 34, 1.0);
          }, 860);
          setTimeout(() => {
            if (!finished) spawnFirework(width * 0.52, height * 0.2, 26, 0.82);
          }, 1350);
        }

        endTimer = setTimeout(() => {
          window.removeEventListener('resize', resize);
          finish();
        }, isCompact ? 1050 : 3000);
      }

      const draw = () => {
        if (finished) return;
        ctx.clearRect(0, 0, width, height);

        // Soft warm glow pulse when opened
        if (opened) {
          const elapsed = (performance.now() - openTime) / 1000;
          const glowAlpha = Math.max(0, 0.34 - elapsed * 0.14);
          if (glowAlpha > 0.01) {
            const g = ctx.createRadialGradient(width * 0.5, height * 0.48, 8, width * 0.5, height * 0.48, Math.min(width, height) * 0.55);
            g.addColorStop(0, `rgba(246, 214, 148, ${glowAlpha})`);
            g.addColorStop(0.5, `rgba(232, 166, 164, ${glowAlpha * 0.45})`);
            g.addColorStop(1, 'rgba(20, 29, 46, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, width, height);
          }
        }

        // Snowflakes
        for (const f of snow) {
          f.x += f.vx;
          f.y += f.vy;
          if (f.y > height + 8) { f.y = -6; f.x = Math.random() * width; }
          if (f.x < -8) f.x = width + 6;
          if (f.x > width + 8) f.x = -6;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(248, 243, 234, ${f.a})`;
          ctx.fill();
        }

        // Soft firework halos
        for (let i = rings.length - 1; i >= 0; i--) {
          const rg = rings[i];
          rg.r += (rg.maxR - rg.r) * 0.08;
          rg.alpha *= 0.94;
          if (rg.alpha < 0.01) { rings.splice(i, 1); continue; }
          const grad = ctx.createRadialGradient(rg.x, rg.y, 0, rg.x, rg.y, rg.r);
          grad.addColorStop(0, `rgba(255, 240, 206, ${rg.alpha})`);
          grad.addColorStop(1, 'rgba(255, 240, 206, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Firework sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.vx *= 0.978;
          s.vy = s.vy * 0.978 + s.gravity;
          s.x += s.vx;
          s.y += s.vy;
          s.alpha -= s.decay;
          if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = Math.max(0, s.alpha);
          ctx.fillStyle = s.color;
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Swirling rose petals
        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.vx *= 0.985;
          p.vy = p.vy * 0.97 + 0.055;
          p.x += p.vx + Math.sin(p.tilt) * 0.55;
          p.y += p.vy;
          p.rot += p.vrot;
          p.tilt += p.vtilt;
          if (p.y > height * 0.72) p.alpha -= 0.018;
          if (p.alpha <= 0 || p.y > height + 30) { petals.splice(i, 1); continue; }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.tilt)));
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.6, p.size * 0.9, p.size * 0.5, 0, p.size);
          ctx.bezierCurveTo(-p.size * 0.9, p.size * 0.5, -p.size * 0.85, -p.size * 0.6, 0, -p.size);
          ctx.fill();
          ctx.restore();
        }

        rafId = requestAnimationFrame(draw);
      };

      skipBtn.addEventListener('click', event => {
        event.stopPropagation();
        window.removeEventListener('resize', resize);
        finish();
      });

      overlay.addEventListener('click', () => {
        if (!opened) {
          clearTimeout(autoOpenTimer);
          triggerOpen(seenToday);
        } else {
          window.removeEventListener('resize', resize);
          finish();
        }
      });

      rafId = requestAnimationFrame(draw);

      if (seenToday) {
        triggerOpen(true);
      } else {
        autoOpenTimer = setTimeout(() => triggerOpen(false), 1500);
      }

      // Hard safety cutoff (~5s)
      safetyTimer = setTimeout(() => {
        window.removeEventListener('resize', resize);
        finish();
      }, seenToday ? 1600 : 5000);
    } catch (_) {
      finish();
    }
  }

  // ===================== 4. Course Ticket Stub PNG Export =====================
  function renderTicketPng(classInfo) {
    const W = 820;
    const H = 460;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Deep winter slate backdrop border
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#162033');
    bg.addColorStop(0.55, '#21304a');
    bg.addColorStop(1, '#151e30');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle stars on dark margin
    ctx.fillStyle = 'rgba(246, 216, 156, 0.35)';
    [[48, 42, 2], [768, 52, 2.2], [740, 412, 1.8], [74, 418, 1.6], [420, 26, 1.5]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });

    // Cotton-rag paper ticket body
    const px = 44, py = 46, pw = W - 88, ph = H - 92, rad = 24;
    ctx.save();
    ctx.shadowColor = 'rgba(4, 8, 18, 0.55)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    const paperGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
    paperGrad.addColorStop(0, '#faf5ec');
    paperGrad.addColorStop(0.55, '#f4ede0');
    paperGrad.addColorStop(1, '#ebe0cc');
    ctx.fillStyle = paperGrad;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, rad);
    ctx.fill();
    ctx.restore();

    // Ticket notches
    ctx.fillStyle = '#1b273d';
    ctx.beginPath(); ctx.arc(px, py + ph / 2, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + pw, py + ph / 2, 16, 0, Math.PI * 2); ctx.fill();

    // Inner hairline frame
    ctx.strokeStyle = 'rgba(130, 102, 68, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px + 14, py + 14, pw - 28, ph - 28, 16);
    ctx.stroke();

    // Vertical perforated divider
    const splitX = px + pw - 196;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(68, 56, 42, 0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, py + 22);
    ctx.lineTo(splitX, py + ph - 22);
    ctx.stroke();
    ctx.restore();

    // Left content
    const lx = px + 42;
    ctx.fillStyle = '#6c7582';
    ctx.font = '600 18px "PingFang SC", sans-serif';
    ctx.fillText(`✦ ${copy.brand || '语言小班'}  ·  ${copy.lookup?.ticketLabel || '课程票根'}`, lx, py + 62);

    ctx.fillStyle = '#18212e';
    ctx.font = '700 40px "FarewellWenkai", "Songti SC", serif';
    ctx.fillText(classInfo.classCode || '', lx, py + 128);

    ctx.fillStyle = '#3a4656';
    ctx.font = '600 24px "PingFang SC", sans-serif';
    const langLine = [classInfo.language, classInfo.level].filter(Boolean).join(' · ');
    ctx.fillText(langLine || classInfo.name || '', lx, py + 174);

    // Schedule lines
    const slots = formatScheduleSlots(classInfo.schedule);
    const b2Time = lookupBatch2Time(classInfo.classCode);
    const lines = [];
    if (slots.length) lines.push(`上课时间：${slots.join(' / ')}（北京时间）`);
    if (b2Time) lines.push(`预计首课：${b2Time}`);
    if (!lines.length) lines.push('开课时间：待班群商量通知');

    ctx.fillStyle = '#253142';
    ctx.font = '500 20px "PingFang SC", sans-serif';
    let sy = py + 230;
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line.length > 32 ? line.slice(0, 32) + '…' : line, lx, sy);
      sy += 34;
    }

    ctx.fillStyle = '#737d8c';
    ctx.font = '500 16px "PingFang SC", sans-serif';
    ctx.fillText(copy.footer?.blessing || '圣诞快乐，上课顺利。', lx, py + ph - 36);

    // Right crimson/slate wax seal
    const sx = splitX + 98;
    const syCenter = py + ph / 2 - 12;
    const locked = Boolean(classInfo.locked || classInfo.lockStatus === '已锁班');
    const sealGrad = ctx.createRadialGradient(sx - 14, syCenter - 16, 6, sx, syCenter, 56);
    if (locked) {
      sealGrad.addColorStop(0, '#be4b53');
      sealGrad.addColorStop(0.6, '#902932');
      sealGrad.addColorStop(1, '#681a21');
    } else {
      sealGrad.addColorStop(0, '#6a7e96');
      sealGrad.addColorStop(0.65, '#475970');
      sealGrad.addColorStop(1, '#313f52');
    }
    ctx.save();
    ctx.shadowColor = 'rgba(40, 12, 16, 0.35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.arc(sx, syCenter, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 228, 220, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, syCenter, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#fdf0e8';
    ctx.font = '700 22px "FarewellWenkai", "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sealText = (classInfo.lockStatus || (locked ? '已锁班' : '未锁班')).replace('（待锁班）', '');
    ctx.fillText(sealText, sx, syCenter);

    ctx.fillStyle = '#636d7c';
    ctx.font = '500 15px "PingFang SC", sans-serif';
    ctx.fillText(`共 ${classInfo.memberCount ?? (classInfo.members?.length || 0)} 位同学`, sx, syCenter + 76);

    return canvas.toDataURL('image/png');
  }

  function openTicketPreview(classInfo) {
    const dataUrl = renderTicketPng(classInfo);
    const modal = byId('ticket-modal');
    const img = byId('ticket-modal-img');
    const dl = byId('ticket-modal-download');
    img.src = dataUrl;
    dl.href = dataUrl;
    dl.download = `${classInfo.classCode || 'class-ticket'}.png`;
    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      dl.click();
    }
  }

  // ===================== 5. Classmate Lit Windows Component (一排窗户的灯) =====================
  function buildMemberCard(member) {
    const card = el('div', 'member-card');
    const info = el('div', 'member-info');
    const names = el('div', 'member-names');
    names.append(el('span', 'member-nick', member.nickname || '未填昵称'));
    if (member.englishName) {
      names.append(el('span', 'member-en', member.englishName));
    }
    info.append(names);

    const hasWechat = Boolean(member.wechatId && member.wechatId.trim());
    const wx = el('div', hasWechat ? 'member-wx' : 'member-wx is-empty',
      hasWechat ? `微信号：${member.wechatId}` : (copy.lookup?.emptyWechat || '如需联系，请在大群找管理员'));
    info.append(wx);
    card.append(info);

    if (hasWechat) {
      const btn = el('button', 'copy-wx-btn', copy.lookup?.copyWechat || '复制');
      btn.type = 'button';
      btn.addEventListener('click', async () => {
        const ok = await copyTextSafe(member.wechatId);
        if (ok) {
          btn.textContent = copy.lookup?.copiedWechat || '已复制';
          btn.classList.add('is-copied');
          setTimeout(() => {
            btn.textContent = copy.lookup?.copyWechat || '复制';
            btn.classList.remove('is-copied');
          }, 1800);
        }
      });
      card.append(btn);
    }
    return card;
  }

  function buildClassmateWindows(members, defaultExpandAll = false) {
    const panel = el('div', 'windows-panel');
    if (!Array.isArray(members) || members.length === 0) {
      panel.append(el('p', 'windows-title', '暂时没有查到同班名单记录。'));
      return panel;
    }

    const head = el('div', 'windows-head');
    head.append(el('span', 'windows-title', `${copy.lookup?.windowHint || '同班同学 · 点亮小窗看微信'}（${members.length}人）`));
    const toggleAllBtn = el('button', 'windows-toggle-all',
      defaultExpandAll ? (copy.lookup?.collapseAll || '收起名单') : (copy.lookup?.expandAll || '展开全部名单'));
    toggleAllBtn.type = 'button';
    head.append(toggleAllBtn);
    panel.append(head);

    const row = el('div', 'window-row');
    const cardsBox = el('div', 'member-cards');
    const litIndices = new Set();
    let allExpanded = Boolean(defaultExpandAll);
    if (allExpanded) {
      members.forEach((_, idx) => litIndices.add(idx));
    }

    const windowBtns = members.map((member, index) => {
      const btn = el('button', 'window-lamp-btn');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(litIndices.has(index)));
      const arch = el('span', 'window-arch');
      const label = el('span', 'window-label', member.nickname || member.englishName || `同学${index + 1}`);
      btn.append(arch, label);
      btn.addEventListener('click', () => {
        if (litIndices.has(index)) {
          litIndices.delete(index);
        } else {
          litIndices.add(index);
        }
        allExpanded = litIndices.size === members.length;
        sync();
      });
      row.append(btn);
      return btn;
    });

    function sync() {
      windowBtns.forEach((btn, idx) => {
        const lit = litIndices.has(idx);
        btn.classList.toggle('is-lit', lit);
        btn.setAttribute('aria-pressed', String(lit));
      });
      toggleAllBtn.textContent = allExpanded
        ? (copy.lookup?.collapseAll || '收起名单')
        : (copy.lookup?.expandAll || '展开全部名单');
      cardsBox.replaceChildren();
      const ordered = Array.from(litIndices).sort((a, b) => a - b);
      for (const idx of ordered) {
        cardsBox.append(buildMemberCard(members[idx]));
      }
    }

    toggleAllBtn.addEventListener('click', () => {
      allExpanded = !allExpanded;
      litIndices.clear();
      if (allExpanded) members.forEach((_, idx) => litIndices.add(idx));
      sync();
    });

    panel.append(row, cardsBox);
    sync();
    return panel;
  }

  // ===================== 6. Course Ticket Stub Card (课程票根) =====================
  function buildTicketCard(classInfo) {
    const wrap = el('div', 'ticket-wrap');
    const stub = el('article', 'ticket-stub');
    const grid = el('div', 'ticket-grid');

    const main = el('div', 'ticket-main');
    main.append(el('div', 'ticket-kicker', `✦ ${copy.lookup?.ticketLabel || '课程票根'}`));
    main.append(el('div', 'ticket-code', classInfo.classCode || classInfo.shortCode));

    const langParts = [classInfo.language, classInfo.level].filter(Boolean);
    main.append(el('div', 'ticket-meta', langParts.join(' · ') || classInfo.name || ''));

    const schedRow = el('div', 'ticket-schedule');
    const slots = formatScheduleSlots(classInfo.schedule);
    if (slots.length) {
      for (const s of slots) {
        schedRow.append(el('span', 'ticket-schedule-chip', s));
      }
    } else {
      const b2 = lookupBatch2Time(classInfo.classCode);
      schedRow.append(el('span', 'ticket-schedule-chip', b2 || '开课时间留意班群'));
    }
    main.append(schedRow);

    const actions = el('div', 'ticket-actions');
    const saveBtn = el('button', 'ticket-save-btn', `↓ ${copy.lookup?.saveTicket || '保存票根'}`);
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => openTicketPreview(classInfo));
    actions.append(saveBtn);
    main.append(actions);

    const sealCol = el('div', 'ticket-seal-col');
    const sealText = (classInfo.lockStatus || (classInfo.locked ? '已锁班' : '未锁班')).replace('（待锁班）', '\n待锁班');
    const seal = el('div', sealClassForStatus(classInfo.lockStatus, classInfo.locked), sealText);
    sealCol.append(seal);
    const countNum = classInfo.memberCount ?? (classInfo.members?.length || 0);
    sealCol.append(el('span', 'ticket-count-note', `${countNum} 位同学`));

    grid.append(main, sealCol);
    stub.append(grid);
    wrap.append(stub);
    wrap.append(buildClassmateWindows(classInfo.members || [], false));
    return wrap;
  }

  // ===================== 7. Lookup Flow =====================
  function setupLookup() {
    const form = byId('lookup-form');
    const input = byId('lookup-input');
    const clearBtn = byId('lookup-clear');
    const submitBtn = byId('lookup-submit');
    const statusEl = byId('lookup-status');
    const pickerEl = byId('duplicate-picker');
    const resultsEl = byId('lookup-results');

    const showStatus = (text, isError = false) => {
      if (!text) {
        statusEl.hidden = true;
        statusEl.textContent = '';
        return;
      }
      statusEl.hidden = false;
      statusEl.textContent = text;
      statusEl.classList.toggle('is-error', isError);
    };

    const renderClasses = classes => {
      resultsEl.replaceChildren();
      for (const cls of classes) {
        resultsEl.append(buildTicketCard(cls));
      }
    };

    const renderDuplicatePicker = people => {
      pickerEl.replaceChildren();
      pickerEl.hidden = false;
      pickerEl.append(el('div', 'duplicate-hint', copy.lookup?.duplicateHint || '找到多位同名同学，点一下选自己：'));
      people.forEach((person, idx) => {
        const btn = el('button', 'person-pick-btn');
        btn.type = 'button';
        const left = el('div');
        const displayName = [person.nickname, person.englishName].filter(Boolean).join(' · ');
        left.append(el('span', 'person-pick-name', displayName || '同学'));
        const codes = (person.classes || []).map(c => c.classCode).join('、');
        left.append(el('span', 'person-pick-sub', codes));
        const badge = el('span', 'person-pick-badge', `${person.classCount || person.classes?.length || 0} ${copy.lookup?.classCountSuffix || '个班'}`);
        btn.append(left, badge);
        btn.addEventListener('click', () => {
          pickerEl.querySelectorAll('.person-pick-btn').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          renderClasses(person.classes || []);
        });
        pickerEl.append(btn);
        if (idx === 0) {
          // Wait for explicit user selection when duplicate nicknames exist
        }
      });
    };

    input.addEventListener('input', () => {
      clearBtn.hidden = !input.value.trim();
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.hidden = true;
      showStatus('');
      pickerEl.hidden = true;
      pickerEl.replaceChildren();
      resultsEl.replaceChildren();
      input.focus();
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const q = input.value.trim();
      pickerEl.hidden = true;
      pickerEl.replaceChildren();
      resultsEl.replaceChildren();

      if (!q) {
        showStatus(copy.lookup?.emptyInput || '请输入微信昵称、英文名或班级编号。', true);
        return;
      }

      submitBtn.disabled = true;
      showStatus(copy.lookup?.searching || '正在查询…');

      try {
        const res = await fetch('/api/farewell/lookup?q=' + encodeURIComponent(q), { cache: 'no-store' });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          showStatus(data?.message || copy.lookup?.error || '查询失败，请稍后重试。', true);
          return;
        }

        const matchedClasses = Array.isArray(data.classes) ? data.classes : [];
        const matchedPeople = Array.isArray(data.people) ? data.people : [];

        if (matchedPeople.length === 1) {
          const person = matchedPeople[0];
          const label = [person.nickname, person.englishName].filter(Boolean).join(' · ');
          showStatus(`找到 ${label} 的 ${person.classes.length} 个班：`);
          renderClasses(person.classes);
        } else if (matchedPeople.length > 1) {
          showStatus('');
          renderDuplicatePicker(matchedPeople);
        } else if (matchedClasses.length > 0) {
          showStatus(`找到 ${matchedClasses.length} 个匹配班级：`);
          renderClasses(matchedClasses);
        } else {
          showStatus(copy.lookup?.notFound || '没有查到匹配的班级。', true);
        }
      } catch (_) {
        showStatus(copy.lookup?.error || '查询暂时没有响应，请稍后再试。', true);
      } finally {
        submitBtn.disabled = false;
      }
    });

    byId('ticket-modal-close').addEventListener('click', () => {
      byId('ticket-modal').close();
    });
    byId('ticket-modal').addEventListener('click', event => {
      if (event.target === byId('ticket-modal')) byId('ticket-modal').close();
    });
  }

  // ===================== 8. Fetch Class Roster on Demand for Batch 2 & Batch 3 =====================
  async function loadClassRoster(code) {
    const key = String(code || '').toUpperCase();
    if (classDetailCache.has(key)) return classDetailCache.get(key);
    const res = await fetch('/api/farewell/class?code=' + encodeURIComponent(code), { cache: 'no-store' });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.classInfo) {
      throw new Error(data?.message || '暂未在数据库里找到这个班的名单。');
    }
    classDetailCache.set(key, data.classInfo);
    return data.classInfo;
  }

  async function renderDrawerRoster(drawer, code) {
    drawer.replaceChildren(el('p', 'section-sub', '正在打开同班名单…'));
    try {
      const info = await loadClassRoster(code);
      drawer.replaceChildren();
      const slots = formatScheduleSlots(info.schedule);
      if (slots.length) {
        const metaLine = el('p', 'section-sub', `常规课表：${slots.join(' / ')}（${info.lockStatus}）`);
        metaLine.style.marginBottom = '8px';
        drawer.append(metaLine);
      }
      drawer.append(buildClassmateWindows(info.members || [], false));
    } catch (err) {
      drawer.replaceChildren(el('p', 'section-sub', err.message || '暂未找到该班名单。'));
    }
  }

  function renderBatch2() {
    const container = byId('batch2-list');
    container.replaceChildren();
    for (const day of copy.batch2?.days || []) {
      const card = el('div', 'schedule-group');
      const head = el('div', 'schedule-group-head');
      head.append(
        el('h3', 'schedule-group-title', day.date),
        el('span', 'schedule-group-count', `${(day.classes || []).length} 个班`)
      );
      card.append(head);

      const list = el('div', 'class-list');
      for (const cls of day.classes || []) {
        const item = el('div', 'class-item');
        item.dataset.code = cls.code;

        const btn = el('button', 'class-row-btn');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');

        const left = el('div', 'class-row-left');
        left.append(
          el('span', 'class-code-pill', cls.code),
          el('span', 'class-lang-tag', cls.language || '')
        );

        const right = el('div', 'class-row-right');
        right.append(el('span', 'class-time-text', cls.time));
        const statusPill = el('span', 'status-dot-pill', '已锁班');
        statusPill.dataset.statusFor = cls.code;
        right.append(statusPill);
        right.insertAdjacentHTML('beforeend',
          '<svg class="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>');

        btn.append(left, right);
        const drawer = el('div', 'class-roster-drawer');
        drawer.hidden = true;

        btn.addEventListener('click', () => {
          const opening = drawer.hidden;
          drawer.hidden = !opening;
          item.classList.toggle('is-open', opening);
          btn.setAttribute('aria-expanded', String(opening));
          if (opening && !drawer.dataset.loaded) {
            drawer.dataset.loaded = '1';
            renderDrawerRoster(drawer, cls.code);
          }
        });

        item.append(btn, drawer);
        list.append(item);
      }
      card.append(list);
      container.append(card);
    }
  }

  function renderBatch3() {
    const container = byId('batch3-list');
    container.replaceChildren();
    for (const grp of copy.batch3?.groups || []) {
      const card = el('div', 'schedule-group');
      const head = el('div', 'schedule-group-head');
      head.append(
        el('h3', 'schedule-group-title', grp.language),
        el('span', 'schedule-group-count', `${(grp.codes || []).length} 个班`)
      );
      card.append(head);

      const body = el('div', 'batch3-grid');
      const pills = el('div', 'batch3-pills');
      const drawer = el('div', 'batch3-drawer');
      drawer.hidden = true;
      let activeCode = '';

      for (const code of grp.codes || []) {
        const btn = el('button', 'batch3-code-btn');
        btn.type = 'button';
        btn.dataset.code = code;
        btn.append(el('span', '', code));
        const mini = el('span', 'mini-count', '');
        mini.dataset.countFor = code;
        btn.append(mini);

        btn.addEventListener('click', () => {
          if (activeCode === code && !drawer.hidden) {
            drawer.hidden = true;
            btn.classList.remove('is-active');
            activeCode = '';
            return;
          }
          pills.querySelectorAll('.batch3-code-btn').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          activeCode = code;
          drawer.hidden = false;
          renderDrawerRoster(drawer, code);
        });
        pills.append(btn);
      }

      body.append(pills, drawer);
      card.append(body);
      container.append(card);
    }
  }

  async function hydrateLiveClassSummaries() {
    try {
      const res = await fetch('/api/farewell/classes', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data?.classes)) return;
      for (const cls of data.classes) {
        classSummaryByCode.set(String(cls.classCode).toUpperCase(), cls);
        if (cls.shortCode) classSummaryByCode.set(String(cls.shortCode).toUpperCase(), cls);
      }

      document.querySelectorAll('[data-status-for]').forEach(pill => {
        const meta = classSummaryByCode.get(String(pill.dataset.statusFor).toUpperCase());
        if (!meta) return;
        pill.textContent = meta.lockStatus;
        pill.classList.toggle('is-open', !meta.locked);
      });

      document.querySelectorAll('[data-count-for]').forEach(span => {
        const meta = classSummaryByCode.get(String(span.dataset.countFor).toUpperCase());
        if (!meta) return;
        span.textContent = `${meta.memberCount}人`;
      });
    } catch (_) {}
  }

  // ===================== 9. Gentle Ambient Snow & Occasional Shooting Star =====================
  function setupAmbientSky() {
    if (shouldReduceMotion()) return;
    const canvas = byId('ambient-canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const flakes = Array.from({ length: 22 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.7 + Math.random() * 1.4,
      vx: -0.14 + Math.random() * 0.28,
      vy: 0.22 + Math.random() * 0.48,
      a: 0.14 + Math.random() * 0.28,
      warm: Math.random() < 0.28,
    }));

    let meteor = null;
    let nextMeteorAt = performance.now() + 9000;

    const tick = now => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const f of flakes) {
          f.x += f.vx;
          f.y += f.vy;
          if (f.y > h + 6) { f.y = -4; f.x = Math.random() * w; }
          if (f.x < -6) f.x = w + 4;
          if (f.x > w + 6) f.x = -4;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = f.warm ? `rgba(246, 216, 156, ${f.a})` : `rgba(240, 244, 250, ${f.a})`;
          ctx.fill();
        }

        if (!meteor && now > nextMeteorAt) {
          meteor = {
            x: w * (0.55 + Math.random() * 0.35),
            y: h * (0.04 + Math.random() * 0.18),
            vx: -3.2,
            vy: 1.15,
            life: 1,
          };
          nextMeteorAt = now + 15000 + Math.random() * 12000;
        }
        if (meteor) {
          meteor.x += meteor.vx;
          meteor.y += meteor.vy;
          meteor.life -= 0.022;
          if (meteor.life <= 0) {
            meteor = null;
          } else {
            const grad = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x + 48, meteor.y - 17);
            grad.addColorStop(0, `rgba(255, 240, 206, ${meteor.life * 0.52})`);
            grad.addColorStop(1, 'rgba(255, 240, 206, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(meteor.x, meteor.y);
            ctx.lineTo(meteor.x + 48, meteor.y - 17);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ===================== 10. Corner Hopping Little Prince & Drag Follower with Stardust =====================
  function setupLittlePrinceAndStardust() {
    const canvas = byId('stardust-canvas');
    const ctx = canvas.getContext('2d');
    const princeBtn = byId('corner-prince-btn');
    const follower = byId('touch-prince-follower');

    const particles = [];
    let running = false;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      if (ctx) {
        canvas.width = Math.max(1, Math.floor(w * dpr));
        canvas.height = Math.max(1, Math.floor(h * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const loop = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.alpha -= p.decay;
        if (p.alpha <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (particles.length > 0) {
        requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };

    const emitSparks = (x, y, count, spread = 2.4) => {
      if (shouldReduceMotion() || !ctx) return;
      const colors = ['#f6d89c', '#ffe9be', '#e8a6a4', '#fff7e8'];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + Math.random() * spread;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          g: 0.028,
          r: 1 + Math.random() * 2,
          color: colors[i % colors.length],
          alpha: 0.92,
          decay: 0.024 + Math.random() * 0.02,
        });
      }
      if (!running) {
        running = true;
        requestAnimationFrame(loop);
      }
    };

    // Corner hopping Little Prince tap -> burst starlight
    princeBtn.addEventListener('click', () => {
      princeBtn.classList.remove('is-excited');
      void princeBtn.offsetWidth;
      princeBtn.classList.add('is-excited');
      const rect = princeBtn.getBoundingClientRect();
      emitSparks(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, 16, 2.7);
    });

    // Finger drag / swipe Little Prince silhouette follower (passive, never hijacks scroll)
    if (!shouldReduceMotion()) {
      let hideTimer = 0;
      let lastX = 0, lastY = 0, lastEmit = 0;
      let dragging = false;

      const moveFollower = (x, y) => {
        const dx = x - lastX;
        const dy = y - lastY;
        const dist = Math.hypot(dx, dy);
        if (dist < 6 && !dragging) return;
        dragging = true;
        const flip = dx < -1.5 ? -1 : 1;
        const fx = Math.max(8, Math.min(w - 52, x - 22));
        const fy = Math.max(8, Math.min(h - 56, y - 48));
        follower.style.transform = `translate3d(${fx}px, ${fy}px, 0) scaleX(${flip})`;
        follower.classList.add('is-active');

        const now = performance.now();
        if (now - lastEmit > 36) {
          emitSparks(x, y - 16, 2, 0.9);
          lastEmit = now;
        }
        lastX = x;
        lastY = y;
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
          follower.classList.remove('is-active');
          dragging = false;
        }, 520);
      };

      document.addEventListener('touchstart', e => {
        if (e.touches.length === 1) {
          lastX = e.touches[0].clientX;
          lastY = e.touches[0].clientY;
        }
      }, { passive: true });

      document.addEventListener('touchmove', e => {
        if (e.touches.length === 1) {
          moveFollower(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      document.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse') {
          lastX = e.clientX;
          lastY = e.clientY;
        }
      }, { passive: true });

      document.addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse' && e.buttons === 1) {
          moveFollower(e.clientX, e.clientY);
        }
      }, { passive: true });
    }
  }

  // ===================== 11. Footer Small Lantern + Mini Firework =====================
  function setupFooterLamp() {
    const btn = byId('footer-lamp-btn');
    const caption = byId('footer-lamp-caption');
    const canvas = byId('footer-fx-canvas');
    const ctx = canvas.getContext('2d');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 280, H = 220;
    if (ctx) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const sparks = [];
    let active = false;

    const animate = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + s.g;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;
        if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (sparks.length > 0) requestAnimationFrame(animate);
      else active = false;
    };

    const launchMiniFirework = () => {
      if (shouldReduceMotion() || !ctx) return;
      const palette = ['#f5d288', '#e8a6a4', '#fff6e6'];
      // Rising starlight specks from lamp
      for (let i = 0; i < 10; i++) {
        sparks.push({
          x: W * 0.5 + (Math.random() - 0.5) * 26,
          y: H * 0.62,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -1.1 - Math.random() * 1.4,
          g: 0.008,
          r: 1.2 + Math.random() * 1.3,
          color: palette[i % palette.length],
          alpha: 0.95,
          decay: 0.015,
        });
      }
      // One delicate miniature firework above the lantern
      const fx = W * 0.5 + (Math.random() - 0.5) * 34;
      const fy = H * 0.28;
      for (let i = 0; i < 22; i++) {
        const a = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.18;
        const sp = 1.1 + Math.random() * 1.9;
        sparks.push({
          x: fx,
          y: fy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          g: 0.022,
          r: 1.2 + Math.random() * 1.6,
          color: palette[i % palette.length],
          alpha: 0.98,
          decay: 0.016 + Math.random() * 0.01,
        });
      }
      if (!active) {
        active = true;
        requestAnimationFrame(animate);
      }
    };

    btn.addEventListener('click', () => {
      btn.classList.add('is-lit');
      btn.setAttribute('aria-pressed', 'true');
      caption.textContent = copy.footer?.lampLit || '灯亮啦';
      launchMiniFirework();
    });
  }

  // ===================== Bootstrap =====================
  hydrateStaticCopy();
  setupMenu();
  renderBatch2();
  renderBatch3();
  setupLookup();
  hydrateLiveClassSummaries();
  setupAmbientSky();
  setupLittlePrinceAndStardust();
  setupFooterLamp();

  setupHeroVideo();
  runIntroAnimation();
})();
