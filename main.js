(() => {
  'use strict';

  const CFG = window.NOCTIS_CONFIG;
  if (!CFG) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const padNum = (n, width) => String(n).padStart(width, '0');

  /* Apply configurable CSS section heights and grain opacity */
  document.documentElement.style.setProperty('--hero-height', CFG.sections.heroHeight);
  document.documentElement.style.setProperty('--dismantle-height', CFG.sections.dismantleHeight);
  const grainEl = document.querySelector('.film-grain');
  if (grainEl) {
    grainEl.style.opacity = String(CFG.motion.grainOpacity);
  }

  /* ========================================================================
     LINE-BY-LINE HEADLINE REVEAL SETUP
     ======================================================================== */
  function setupLineReveals() {
    const targets = document.querySelectorAll('[data-reveal-lines]');
    targets.forEach((el) => {
      // Split by explicit <br> tags into masked lines
      const rawHtml = el.innerHTML.trim();
      const parts = rawHtml.split(/<br\s*\/?>/i);
      el.innerHTML = parts
        .map((part, idx) => {
          const delay = (idx * 0.08).toFixed(2);
          return `<span class="line-mask"><span class="line-inner" style="transition-delay:${delay}s">${part.trim()}</span></span>`;
        })
        .join('');
    });

    if (prefersReducedMotion) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    // Only IntersectionObserver-trigger elements outside pinned hero chapters
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -6% 0px' }
    );

    targets.forEach((el) => {
      if (!el.closest('.hero-chapter')) {
        observer.observe(el);
      }
    });
  }

  /* ========================================================================
     WORD-BY-WORD SCROLL REVEAL (SECTION 2)
     ======================================================================== */
  function setupWordReveal() {
    const el = document.querySelector('[data-word-reveal]');
    if (!el) return null;

    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w) => `<span class="word-reveal__word">${w}</span>`)
      .join(' ');

    const wordEls = Array.from(el.querySelectorAll('.word-reveal__word'));
    if (prefersReducedMotion) {
      wordEls.forEach((w) => {
        w.style.opacity = '1';
      });
      return null;
    }

    const section = el.closest('.statement-section');
    return () => {
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Progress from 0 when section top enters bottom 85% to 1 when centered
      const progress = clamp((vh * 0.85 - rect.top) / (vh * 0.65), 0, 1);
      const n = wordEls.length;
      for (let i = 0; i < n; i++) {
        const wp = clamp((progress * (n + 2) - i) / 2.2, 0, 1);
        wordEls[i].style.opacity = (0.15 + 0.85 * wp).toFixed(3);
      }
    };
  }

  /* ========================================================================
     FILM GRAIN OVERLAY (offscreen tile shifted ~8x/sec)
     ======================================================================== */
  function initFilmGrain() {
    if (!grainEl || prefersReducedMotion) return () => {};
    const size = 128;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tCtx = tile.getContext('2d');
    if (!tCtx) return () => {};

    const imgData = tCtx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 256);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    tCtx.putImageData(imgData, 0, 0);
    grainEl.style.backgroundImage = `url(${tile.toDataURL('image/png')})`;

    const intervalMs = 1000 / (CFG.motion.grainFps || 8);
    let lastShift = 0;

    return (now) => {
      if (now - lastShift >= intervalMs) {
        lastShift = now;
        const rx = Math.floor(Math.random() * size);
        const ry = Math.floor(Math.random() * size);
        grainEl.style.backgroundPosition = `${rx}px ${ry}px`;
      }
    };
  }

  /* ========================================================================
     SEQUENCE FRAME LOADER (desktop vs -mobile, ordered preloading)
     ======================================================================== */
  function isMobileViewport() {
    return window.innerWidth < CFG.mobileBreakpoint;
  }

  function frameUrl(seqCfg, index, mobile) {
    const base = mobile ? seqCfg.mobilePath : seqCfg.desktopPath;
    return `${base}${seqCfg.prefix}${padNum(index + 1, seqCfg.pad)}${seqCfg.extension}`;
  }

  function createSequenceStore(seqCfg) {
    return {
      cfg: seqCfg,
      count: seqCfg.count,
      mobile: isMobileViewport(),
      images: new Array(seqCfg.count),
      loading: new Uint8Array(seqCfg.count),
      ready: new Uint8Array(seqCfg.count),
    };
  }

  function loadSingleFrame(store, index, onComplete) {
    if (index < 0 || index >= store.count) {
      if (onComplete) onComplete();
      return;
    }
    if (store.ready[index] || store.loading[index]) {
      if (store.ready[index] && onComplete) onComplete();
      return;
    }
    store.loading[index] = 1;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const done = () => {
        store.images[index] = img;
        store.ready[index] = 1;
        store.loading[index] = 0;
        if (onComplete) onComplete(index);
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = () => {
      store.loading[index] = 0;
      if (onComplete) onComplete(index);
    };
    img.src = frameUrl(store.cfg, index, store.mobile);
  }

  function getNearestLoadedFrame(store, targetIndex) {
    if (store.ready[targetIndex]) return store.images[targetIndex];
    for (let offset = 1; offset < store.count; offset++) {
      const prev = targetIndex - offset;
      if (prev >= 0 && store.ready[prev]) return store.images[prev];
      const next = targetIndex + offset;
      if (next < store.count && store.ready[next]) return store.images[next];
    }
    return null;
  }

  function loadRangeInQueue(store, start, end, concurrency, onEach, onFinish) {
    let cursor = start;
    let active = 0;
    let finished = false;

    const total = Math.max(0, end - start);
    if (total === 0) {
      if (onFinish) onFinish();
      return;
    }

    function pump() {
      if (finished) return;
      while (active < concurrency && cursor < end) {
        const idx = cursor++;
        if (store.ready[idx]) {
          if (onEach) onEach(idx);
          continue;
        }
        active++;
        loadSingleFrame(store, idx, () => {
          active--;
          if (onEach) onEach(idx);
          pump();
        });
      }
      if (active === 0 && cursor >= end && !finished) {
        finished = true;
        if (onFinish) onFinish();
      }
    }
    pump();
  }

  /* ========================================================================
     CANVAS RENDERER (cover on landscape, contain on portrait)
     ======================================================================== */
  function resizeCanvasIfNeeded(canvas, state) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, CFG.motion.maxDpr);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h || state.dpr !== dpr) {
      canvas.width = w;
      canvas.height = h;
      state.cssW = rect.width;
      state.cssH = rect.height;
      state.dpr = dpr;
      return true;
    }
    return false;
  }

  function drawFrame(canvas, ctx, img, state) {
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.fillStyle = '#07080A';
    ctx.fillRect(0, 0, cw, ch);

    if (!img || !img.naturalWidth || !img.naturalHeight) {
      return { x: 0, y: 0, width: state.cssW, height: state.cssH };
    }

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const isPortrait = ch > cw;
    const scale = isPortrait ? Math.min(cw / iw, ch / ih) : Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.drawImage(img, dx, dy, dw, dh);

    return {
      x: dx / state.dpr,
      y: dy / state.dpr,
      width: dw / state.dpr,
      height: dh / state.dpr,
    };
  }

  /* ========================================================================
     DISMANTLE CALLOUTS BUILDER & POSITIONER
     ======================================================================== */
  function setupDismantleCallouts() {
    const svg = document.getElementById('dismantle-svg');
    const container = document.getElementById('dismantle-callout-items');
    if (!svg || !container) return null;

    const NS = 'http://www.w3.org/2000/svg';
    const items = CFG.dismantle.callouts.map((c) => {
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('class', 'dismantle-callout-line');
      svg.appendChild(line);

      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('class', 'dismantle-callout-dot');
      dot.setAttribute('r', '3');
      svg.appendChild(dot);

      const box = document.createElement('div');
      box.className = 'dismantle-callout';
      box.innerHTML = `
        <span class="mono dismantle-callout__label">${c.label}</span>
        <p class="dismantle-callout__text">${c.text}</p>
      `;
      container.appendChild(box);

      return { cfg: c, line, dot, box, visible: false };
    });

    function layout(drawRect) {
      if (!drawRect || !drawRect.width) return;
      const stageW = container.clientWidth || window.innerWidth;
      const stageH = container.clientHeight || window.innerHeight;

      items.forEach((item) => {
        const { cfg, line, dot, box } = item;
        const dotX = drawRect.x + (drawRect.width * cfg.dotX) / 100;
        const dotY = drawRect.y + (drawRect.height * cfg.dotY) / 100;

        let lx = drawRect.x + (drawRect.width * cfg.labelX) / 100;
        let ly = drawRect.y + (drawRect.height * cfg.labelY) / 100;

        // Keep label boxes comfortably inside viewport bounds
        const boxW = box.offsetWidth || 200;
        const boxH = box.offsetHeight || 48;
        lx = clamp(lx, 18, Math.max(18, stageW - boxW - 18));
        ly = clamp(ly, 88, Math.max(88, stageH - boxH - 24));

        box.style.left = `${lx}px`;
        box.style.top = `${ly}px`;

        // Connect dot to nearest horizontal edge of label box
        const anchorX = dotX >= lx + boxW * 0.5 ? lx + boxW - 4 : lx;
        const anchorY = ly + 10;

        dot.setAttribute('cx', dotX.toFixed(1));
        dot.setAttribute('cy', dotY.toFixed(1));
        line.setAttribute('x1', dotX.toFixed(1));
        line.setAttribute('y1', dotY.toFixed(1));
        line.setAttribute('x2', anchorX.toFixed(1));
        line.setAttribute('y2', anchorY.toFixed(1));
      });
    }

    function updateVisibility(progress) {
      const start = CFG.dismantle.calloutRevealStart;
      const step = CFG.dismantle.calloutRevealStep;
      items.forEach((item, idx) => {
        const show = progress >= start + idx * step;
        if (show !== item.visible) {
          item.visible = show;
          item.line.classList.toggle('is-visible', show);
          item.dot.classList.toggle('is-visible', show);
          item.box.classList.toggle('is-visible', show);
        }
      });
    }

    return { layout, updateVisibility };
  }

  /* ========================================================================
     REDUCED MOTION STATIC RENDERING
     ======================================================================== */
  function initReducedMotion(heroStore, dismantleStore) {
    const heroContainer = document.getElementById('hero-reduced');
    const dismantleContainer = document.getElementById('dismantle-reduced');
    const preloader = document.getElementById('preloader');
    if (preloader) preloader.classList.add('is-done');

    if (heroContainer) {
      const chapterCopy = [
        { title: 'NOCTIS', sub: 'The city is asleep.', extra: '' },
        { title: "It doesn't need the city's light.", sub: '', extra: '' },
        { title: 'It brings its own.', sub: '', extra: '' },
        {
          title: 'GT-E',
          sub: '0–100 KM/H 3.1S · 640 KM RANGE · DUAL MOTOR',
          extra: '<a href="#lineup" class="text-link">Discover the GT-E</a>',
        },
      ];
      heroContainer.innerHTML = CFG.hero.chapters
        .map((ch, idx) => {
          const frameIdx = Math.round(ch.reducedProgress * (heroStore.count - 1));
          const src = frameUrl(heroStore.cfg, frameIdx, heroStore.mobile);
          const copy = chapterCopy[idx];
          return `
            <article class="reduced-card">
              <img class="reduced-card__img" src="${src}" alt="NOCTIS GT-E chapter ${ch.index}" loading="${idx === 0 ? 'eager' : 'lazy'}">
              <div class="reduced-card__body">
                <span class="mono section-kicker">${ch.index} / 04</span>
                <h2 class="display-title" style="font-size:clamp(32px,5vw,64px)">${copy.title}</h2>
                ${copy.sub ? `<p class="mono" style="color:var(--fog)">${copy.sub}</p>` : ''}
                ${copy.extra}
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (dismantleContainer) {
      const labels = ['Assembled Monocoque', 'Full Exploded Architecture'];
      dismantleContainer.innerHTML = CFG.dismantle.reducedProgresses
        .map((ratio, idx) => {
          const frameIdx = Math.round(ratio * (dismantleStore.count - 1));
          const src = frameUrl(dismantleStore.cfg, frameIdx, dismantleStore.mobile);
          return `
            <article class="reduced-card">
              <img class="reduced-card__img" src="${src}" alt="NOCTIS GT-E ${labels[idx]}" loading="lazy">
              <div class="reduced-card__body">
                <span class="mono section-kicker">${labels[idx]}</span>
              </div>
            </article>
          `;
        })
        .join('');
    }
  }

  /* ========================================================================
     NAVIGATION (hide on scroll down, show on scroll up)
     ======================================================================== */
  function initNav() {
    const nav = document.getElementById('site-nav');
    if (!nav) return;
    let lastY = window.scrollY;
    let ticking = false;

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const y = window.scrollY;
          if (y > lastY && y > 80) {
            nav.classList.add('is-hidden');
          } else if (y < lastY) {
            nav.classList.remove('is-hidden');
          }
          lastY = y;
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  /* ========================================================================
     CUSTOM CURSOR ("the headlight", desktop fine pointer only)
     ======================================================================== */
  function initCursor() {
    const cursorEl = document.getElementById('cursor');
    const labelEl = document.getElementById('cursor-label');
    if (!cursorEl || !labelEl || !hasFinePointer || prefersReducedMotion) {
      return () => {};
    }

    let mouseX = -100;
    let mouseY = -100;
    let curX = -100;
    let curY = -100;
    let visible = false;
    let pressTimer = null;

    function updateHoverState(target) {
      if (!target || !(target instanceof Element)) {
        cursorEl.classList.remove('is-bar', 'has-label');
        labelEl.textContent = '';
        return;
      }

      const explicit = target.closest('[data-cursor-label]');
      if (explicit) {
        cursorEl.classList.add('is-bar', 'has-label');
        labelEl.textContent = explicit.getAttribute('data-cursor-label') || '';
        return;
      }

      const slide = target.closest('.lineup-slide');
      if (slide) {
        const isOpen = slide.classList.contains('is-open');
        cursorEl.classList.add('is-bar', 'has-label');
        labelEl.textContent = isOpen ? 'CONFIGURE' : 'OPEN';
        return;
      }

      const interactive = target.closest('a, button, select, input');
      if (interactive) {
        cursorEl.classList.add('is-bar', 'has-label');
        labelEl.textContent = 'VIEW';
        return;
      }

      cursorEl.classList.remove('is-bar', 'has-label');
      labelEl.textContent = '';
    }

    document.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!visible) {
          curX = mouseX;
          curY = mouseY;
          visible = true;
          cursorEl.classList.add('is-active');
        }
        updateHoverState(e.target);
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      visible = false;
      cursorEl.classList.remove('is-active');
    });

    document.addEventListener('mousedown', () => {
      cursorEl.classList.add('is-pressed');
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        cursorEl.classList.remove('is-pressed');
      }, 120);
    });

    const lerp = CFG.motion.cursorLerp || 0.18;
    return () => {
      if (!visible) return;
      curX += (mouseX - curX) * lerp;
      curY += (mouseY - curY) * lerp;
      cursorEl.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
    };
  }

  /* ========================================================================
     SECTION 4 — LINEUP ACCORDION + RESERVATION SYNC
     ======================================================================== */
  function initLineupAndReserve() {
    const accordion = document.getElementById('lineup-accordion');
    const reserveBtn = document.getElementById('reserve-btn');
    const reservePanel = document.getElementById('reserve-panel');
    const reserveModel = document.getElementById('reserve-model');
    const reserveSelection = document.getElementById('reserve-selection');
    const reserveForm = document.getElementById('reserve-form');
    const reserveStatus = document.getElementById('reserve-status');

    if (!accordion) return;

    const models = CFG.lineup.models;
    const selectedSwatches = {};
    models.forEach((m) => {
      selectedSwatches[m.id] = m.swatches[0];
    });

    let activeId = CFG.lineup.defaultOpenId || models[0].id;
    let hoverTimer = null;

    accordion.innerHTML = models
      .map((model, idx) => {
        const isOpen = model.id === activeId;
        const specsHtml = model.specs
          .map(
            (s) => `
              <div class="lineup-spec">
                <span class="mono lineup-spec__label">${s.label}</span>
                <span class="mono lineup-spec__value">${s.value}</span>
              </div>
            `
          )
          .join('');
        const swatchesHtml = model.swatches
          .map(
            (sw, sIdx) => `
              <button
                type="button"
                class="lineup-swatch ${sIdx === 0 ? 'is-active' : ''}"
                style="background-color:${sw.hex}"
                data-model="${model.id}"
                data-swatch-index="${sIdx}"
                data-cursor-label="COLOR"
                aria-label="${model.name} finish: ${sw.name}"
                aria-pressed="${sIdx === 0 ? 'true' : 'false'}"
              ></button>
            `
          )
          .join('');

        return `
          <article
            class="lineup-slide ${isOpen ? 'is-open' : ''}"
            data-model-id="${model.id}"
            style="transition-delay:${(idx * 0.08).toFixed(2)}s"
          >
            <button
              type="button"
              class="lineup-slide__trigger"
              aria-expanded="${isOpen ? 'true' : 'false'}"
              aria-label="${model.number} ${model.name} — ${model.tagline}"
            ></button>

            <div class="lineup-slide__floor" aria-hidden="true"></div>

            <div class="lineup-slide__closed" aria-hidden="true">
              <img class="lineup-slide__closed-img" src="${model.image}" alt="" loading="lazy">
              <span class="mono lineup-slide__number">${model.number}</span>
              <span class="mono lineup-slide__vertical-name">${model.name}</span>
            </div>

            <div class="lineup-slide__open">
              <div class="lineup-slide__open-header">
                <span class="mono lineup-slide__open-num">${model.number}</span>
                <h3 class="display-title lineup-slide__model-name">${model.name}</h3>
              </div>

              <div class="lineup-slide__open-media">
                <img class="lineup-slide__open-img" src="${model.image}" alt="${model.alt}" loading="lazy">
              </div>

              <div class="lineup-slide__details">
                <p class="lineup-slide__tagline lineup-reveal lineup-reveal--1">${model.tagline}</p>
                <div class="lineup-slide__specs lineup-reveal lineup-reveal--2">
                  ${specsHtml}
                </div>
                <div class="lineup-slide__controls">
                  <div class="lineup-swatches lineup-reveal lineup-reveal--3" role="group" aria-label="${model.name} paint options">
                    ${swatchesHtml}
                  </div>
                  <a
                    href="#reserve"
                    class="text-link lineup-configure lineup-reveal lineup-reveal--4"
                    data-configure-model="${model.id}"
                    data-cursor-label="CONFIGURE"
                  >Configure →</a>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    const slideEls = Array.from(accordion.querySelectorAll('.lineup-slide'));
    const triggerEls = slideEls.map((s) => s.querySelector('.lineup-slide__trigger'));

    function syncReserveSummary(modelId) {
      const m = models.find((item) => item.id === modelId) || models[0];
      const sw = selectedSwatches[m.id] || m.swatches[0];
      if (reserveModel) reserveModel.value = m.name;
      if (reserveSelection) reserveSelection.textContent = `${m.name} · ${sw.name.toUpperCase()}`;
    }

    function openSlide(modelId) {
      if (activeId === modelId) return;
      activeId = modelId;
      slideEls.forEach((slide) => {
        const match = slide.dataset.modelId === modelId;
        slide.classList.toggle('is-open', match);
        const btn = slide.querySelector('.lineup-slide__trigger');
        if (btn) btn.setAttribute('aria-expanded', match ? 'true' : 'false');
      });
    }

    slideEls.forEach((slide, index) => {
      const modelId = slide.dataset.modelId;
      const trigger = triggerEls[index];

      // Debounced desktop hover
      slide.addEventListener('mouseenter', () => {
        if (isMobileViewport() || !hasFinePointer) return;
        if (hoverTimer) clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          openSlide(modelId);
        }, CFG.motion.hoverDebounceMs);
      });

      slide.addEventListener('mouseleave', () => {
        if (hoverTimer) {
          clearTimeout(hoverTimer);
          hoverTimer = null;
        }
      });

      if (trigger) {
        trigger.addEventListener('click', () => {
          openSlide(modelId);
        });

        trigger.addEventListener('focus', () => {
          openSlide(modelId);
        });

        trigger.addEventListener('keydown', (e) => {
          let nextIndex = -1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIndex = (index + 1) % slideEls.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIndex = (index - 1 + slideEls.length) % slideEls.length;
          } else if (e.key === 'Home') {
            nextIndex = 0;
          } else if (e.key === 'End') {
            nextIndex = slideEls.length - 1;
          }
          if (nextIndex !== -1) {
            e.preventDefault();
            openSlide(slideEls[nextIndex].dataset.modelId);
            triggerEls[nextIndex]?.focus();
          }
        });
      }
    });

    // Swatch selection
    accordion.addEventListener('click', (e) => {
      const swatch = e.target.closest('.lineup-swatch');
      if (swatch) {
        const modelId = swatch.dataset.model;
        const swatchIdx = Number(swatch.dataset.swatchIndex);
        const model = models.find((m) => m.id === modelId);
        if (!model || !model.swatches[swatchIdx]) return;

        selectedSwatches[modelId] = model.swatches[swatchIdx];
        const siblings = swatch.parentElement.querySelectorAll('.lineup-swatch');
        siblings.forEach((btn, i) => {
          const active = i === swatchIdx;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        syncReserveSummary(modelId);
        return;
      }

      const configLink = e.target.closest('[data-configure-model]');
      if (configLink) {
        const modelId = configLink.dataset.configureModel;
        syncReserveSummary(modelId);
        if (reservePanel && reservePanel.hidden) {
          reservePanel.hidden = false;
          reserveBtn?.setAttribute('aria-expanded', 'true');
        }
      }
    });

    // Scroll-in reveal for lineup slides (0.08s stagger, then clear delay)
    if (prefersReducedMotion) {
      accordion.classList.add('is-visible');
      slideEls.forEach((s) => {
        s.style.transitionDelay = '0s';
      });
    } else {
      const lineupObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              accordion.classList.add('is-visible');
              setTimeout(() => {
                slideEls.forEach((s) => {
                  s.style.transitionDelay = '0s';
                });
              }, 900);
              lineupObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.18 }
      );
      lineupObserver.observe(accordion);
    }

    // Hero "Discover the GT-E" & footer model links
    const discoverGte = document.getElementById('discover-gte');
    if (discoverGte) {
      discoverGte.addEventListener('click', () => openSlide('gt-e'));
    }

    document.querySelectorAll('[data-select-model]').forEach((link) => {
      link.addEventListener('click', () => {
        openSlide(link.dataset.selectModel);
      });
    });

    // Reserve panel toggle & submission
    if (reserveBtn && reservePanel) {
      reserveBtn.addEventListener('click', () => {
        const willOpen = reservePanel.hidden;
        reservePanel.hidden = !willOpen;
        reserveBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (willOpen) {
          syncReserveSummary(activeId);
        }
      });
    }

    if (reserveModel) {
      reserveModel.addEventListener('change', () => {
        const matched = models.find((m) => m.name === reserveModel.value);
        if (matched) syncReserveSummary(matched.id);
      });
    }

    if (reserveForm && reserveStatus) {
      reserveForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('reserve-email')?.value.trim();
        const model = reserveModel?.value || 'GT-E';
        if (!email) return;
        const code = `NCT-${Math.floor(1000 + Math.random() * 9000)}`;
        reserveStatus.textContent = `ALLOCATION LOGGED · ${model} · REF ${code}`;
        reserveForm.reset();
        syncReserveSummary(activeId);
      });
    }
  }

  /* ========================================================================
     MAIN INITIALIZATION & SINGLE ANIMATION LOOP
     ======================================================================== */
  function init() {
    setupLineReveals();
    const updateWordReveal = setupWordReveal();
    const updateGrain = initFilmGrain();
    const updateCursor = initCursor();
    initNav();
    initLineupAndReserve();

    const heroStore = createSequenceStore(CFG.frames.hero);
    const dismantleStore = createSequenceStore(CFG.frames.dismantle);

    if (prefersReducedMotion) {
      initReducedMotion(heroStore, dismantleStore);
      return;
    }

    const heroWrapper = document.getElementById('hero');
    const heroCanvas = document.getElementById('hero-canvas');
    const heroCtx = heroCanvas?.getContext('2d', { alpha: false });
    const heroProgressBar = document.getElementById('hero-progress');
    const hudChapterEl = document.getElementById('hud-chapter');
    const hudSpeedEl = document.getElementById('hud-speed');
    const hudDistEl = document.getElementById('hud-distance');
    const hudTickEls = Array.from(document.querySelectorAll('.hero-hud__tick'));
    const chapterEls = CFG.hero.chapters.map((ch) => document.getElementById(ch.id));

    const dismantleWrapper = document.getElementById('dismantle');
    const dismantleCanvas = document.getElementById('dismantle-canvas');
    const dismantleCtx = dismantleCanvas?.getContext('2d', { alpha: false });
    const dismantleProgressBar = document.getElementById('dismantle-progress');
    const calloutsApi = setupDismantleCallouts();

    const preloader = document.getElementById('preloader');
    const preloaderBar = document.getElementById('preloader-bar');
    const preloaderCounter = document.getElementById('preloader-counter');

    const heroState = { cssW: 0, cssH: 0, dpr: 1, current: 0, target: 0, lastDrawn: -1, forceRedraw: true };
    const dismantleState = { cssW: 0, cssH: 0, dpr: 1, current: 0, target: 0, lastDrawn: -1, forceRedraw: true, lastRect: null };

    // Handle responsive switch across 768px breakpoint
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      heroState.forceRedraw = true;
      dismantleState.forceRedraw = true;
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const nowMobile = isMobileViewport();
        if (heroStore.mobile !== nowMobile) {
          heroStore.mobile = nowMobile;
          heroStore.ready.fill(0);
          heroStore.loading.fill(0);
          loadRangeInQueue(heroStore, 0, heroStore.count, 6, () => {
            heroState.forceRedraw = true;
          });
        }
        if (dismantleStore.mobile !== nowMobile) {
          dismantleStore.mobile = nowMobile;
          dismantleStore.ready.fill(0);
          dismantleStore.loading.fill(0);
          loadRangeInQueue(dismantleStore, 0, dismantleStore.count, 6, () => {
            dismantleState.forceRedraw = true;
          });
        }
      }, 200);
    });

    // Preloader: load hero frames 1..40 first, then reveal page & continue background loading
    const initialCount = Math.min(CFG.frames.hero.preloadInitial, heroStore.count);
    let initialLoaded = 0;

    loadRangeInQueue(
      heroStore,
      0,
      initialCount,
      8,
      () => {
        initialLoaded++;
        const ratio = clamp(initialLoaded / initialCount, 0, 1);
        const pct = Math.round(ratio * 100);
        if (preloaderBar) preloaderBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (preloaderCounter) preloaderCounter.textContent = padNum(pct, 3);
        if (heroStore.ready[0] && heroState.lastDrawn === -1) {
          heroState.forceRedraw = true;
        }
      },
      () => {
        if (preloaderBar) preloaderBar.style.transform = 'scaleX(1)';
        if (preloaderCounter) preloaderCounter.textContent = '100';
        heroState.forceRedraw = true;

        if (preloader) {
          preloader.classList.add('is-bright');
          setTimeout(() => {
            preloader.classList.add('is-done');
            // Reveal initial chapter cleanly
            chapterEls[0]?.classList.add('is-active', 'is-revealed');
          }, 220);
        }

        // Background-load remaining hero frames, then dismantle frames in order
        loadRangeInQueue(
          heroStore,
          initialCount,
          heroStore.count,
          6,
          () => {
            // Redraw if waiting on an unloaded frame near current scroll
            if (!heroStore.ready[Math.round(heroState.current)]) return;
            heroState.forceRedraw = true;
          },
          () => {
            loadRangeInQueue(dismantleStore, 0, dismantleStore.count, 6, () => {
              dismantleState.forceRedraw = true;
            });
          }
        );
      }
    );

    // Track last HUD values to avoid redundant DOM writes
    let lastActiveChapter = 0;
    let lastSpeed = -1;
    let lastDist = '';
    let lastHeroOpacity = -1;

    function updateHeroScrolly() {
      if (!heroWrapper || !heroCanvas || !heroCtx) return;

      const maxScroll = Math.max(1, heroWrapper.offsetHeight - window.innerHeight);
      const progress = clamp(-heroWrapper.getBoundingClientRect().top / maxScroll, 0, 1);

      if (heroProgressBar) {
        heroProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      // Fade canvas to solid black over the last 5%
      const fadeStart = CFG.hero.fadeOutStart;
      const opacity = progress >= fadeStart ? clamp(1 - (progress - fadeStart) / (1 - fadeStart), 0, 1) : 1;
      if (Math.abs(opacity - lastHeroOpacity) > 0.004) {
        lastHeroOpacity = opacity;
        heroCanvas.style.opacity = opacity.toFixed(3);
      }

      // HUD telemetry
      const speed = Math.round(progress * CFG.hero.hud.speedMax);
      if (speed !== lastSpeed && hudSpeedEl) {
        lastSpeed = speed;
        hudSpeedEl.textContent = padNum(speed, 3);
      }
      const dist = (progress * CFG.hero.hud.distanceMax).toFixed(1);
      if (dist !== lastDist && hudDistEl) {
        lastDist = dist;
        hudDistEl.textContent = dist;
      }

      // Active chapter determination
      let activeIdx = -1;
      let hudChapterIdx = lastActiveChapter;
      CFG.hero.chapters.forEach((ch, idx) => {
        if (progress >= ch.start && progress <= ch.end) {
          activeIdx = idx;
          hudChapterIdx = idx;
        } else if (progress > ch.end) {
          hudChapterIdx = idx;
        }
      });

      chapterEls.forEach((el, idx) => {
        if (!el) return;
        const on = idx === activeIdx;
        el.classList.toggle('is-active', on);
        if (on) {
          el.classList.add('is-revealed');
        } else {
          el.classList.remove('is-revealed');
        }
      });

      if (hudChapterIdx !== lastActiveChapter) {
        lastActiveChapter = hudChapterIdx;
        if (hudChapterEl) hudChapterEl.textContent = `${padNum(hudChapterIdx + 1, 2)}/04`;
        hudTickEls.forEach((tick, idx) => {
          tick.classList.toggle('is-active', idx === hudChapterIdx);
        });
      }

      // Lerped frame drawing
      heroState.target = Math.round(progress * (heroStore.count - 1));
      heroState.current += (heroState.target - heroState.current) * CFG.motion.scrollLerp;
      const frameIdx = clamp(Math.round(heroState.current), 0, heroStore.count - 1);

      const resized = resizeCanvasIfNeeded(heroCanvas, heroState);
      if (resized || heroState.forceRedraw || frameIdx !== heroState.lastDrawn) {
        if (!heroStore.ready[frameIdx]) {
          for (let k = -1; k <= 2; k++) {
            loadSingleFrame(heroStore, frameIdx + k, () => {
              heroState.forceRedraw = true;
            });
          }
        }
        const img = getNearestLoadedFrame(heroStore, frameIdx);
        if (img) {
          drawFrame(heroCanvas, heroCtx, img, heroState);
          heroState.lastDrawn = frameIdx;
          heroState.forceRedraw = false;
        }
      }
    }

    function updateDismantleScrolly() {
      if (!dismantleWrapper || !dismantleCanvas || !dismantleCtx) return;

      const maxScroll = Math.max(1, dismantleWrapper.offsetHeight - window.innerHeight);
      const progress = clamp(-dismantleWrapper.getBoundingClientRect().top / maxScroll, 0, 1);

      if (dismantleProgressBar) {
        dismantleProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      dismantleState.target = Math.round(progress * (dismantleStore.count - 1));
      dismantleState.current += (dismantleState.target - dismantleState.current) * CFG.motion.scrollLerp;
      const frameIdx = clamp(Math.round(dismantleState.current), 0, dismantleStore.count - 1);

      const resized = resizeCanvasIfNeeded(dismantleCanvas, dismantleState);
      if (resized || dismantleState.forceRedraw || frameIdx !== dismantleState.lastDrawn) {
        // Prioritize target frame + neighbors if user jumped straight to dismantle
        if (!dismantleStore.ready[frameIdx]) {
          for (let k = -2; k <= 3; k++) {
            loadSingleFrame(dismantleStore, frameIdx + k, () => {
              dismantleState.forceRedraw = true;
            });
          }
        }
        const img = getNearestLoadedFrame(dismantleStore, frameIdx);
        if (img) {
          const rect = drawFrame(dismantleCanvas, dismantleCtx, img, dismantleState);
          dismantleState.lastDrawn = frameIdx;
          dismantleState.forceRedraw = false;
          dismantleState.lastRect = rect;
          if (calloutsApi) calloutsApi.layout(rect);
        }
      } else if (resized && calloutsApi && dismantleState.lastRect) {
        calloutsApi.layout(dismantleState.lastRect);
      }

      if (calloutsApi) calloutsApi.updateVisibility(progress);
    }

    // Single requestAnimationFrame loop driving scrollytelling, word reveal, cursor, and grain
    function tick(now) {
      updateHeroScrolly();
      if (updateWordReveal) updateWordReveal();
      updateDismantleScrolly();
      updateCursor();
      updateGrain(now);
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
