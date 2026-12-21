/* ══ Wake slider ══════════════════════════════════════════
   Adapted from Bencho (MIT licensed — bencho.dev/licence).
   A range with no thumb: a row of thin bars, solid up to the
   value and faint after it, with the reading beside them. Drag
   anywhere along it. Drag slowly and the bars simply fill; drag
   fast and every bar the value sweeps past springs up, taller the
   faster you went, and settles back — a wake left behind the hand.

   ── EACH BAR HOLDS A LITTLE ENERGY ──────────────────────
   When the value crosses a bar, that bar takes energy from the
   speed of the drag. Every frame all of it decays at the same
   rate, so the bars crossed longest ago have fallen furthest: the
   tallest ones are always at the hand and the run tails off
   behind it. That falloff IS the wake; nothing draws it.

   ── WRITTEN, NOT RENDERED ───────────────────────────────
   The heights change every frame, so they go straight onto each
   bar's transform directly. The loop runs only while some bar
   still has energy. */
(() => {
  const H = 14; // a bar at rest, px
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const valueProp = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  function WakeSlider(container, input, { bars = 25, wake = 65 } = {}) {
    const n = Math.round(clamp(bars, 12, 64));
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const span = max - min || 1;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    container.classList.add('wks');
    const track = document.createElement('div');
    track.className = 'wks-track';
    track.setAttribute('aria-hidden', 'true');
    const els = [];
    for (let i = 0; i < n; i++) {
      const bar = document.createElement('span');
      bar.className = 'wks-bar';
      bar.style.height = H + 'px';
      track.append(bar);
      els.push(bar);
    }
    container.append(track);

    const st = {
      energy: new Float32Array(n),
      down: false,
      lastX: 0,
      lastT: 0,
      speed: 0,
      raf: 0,
      at: clamp((Number(input.value) - min) / span, 0, 1),
      lastBar: -1
    };

    function paintLit(f) {
      const lit = Math.round(clamp(f, 0, 1) * (n - 1));
      for (let i = 0; i < n; i++) {
        if (i <= lit) els[i].dataset.on = '';
        else delete els[i].dataset.on;
        if (i === lit) els[i].dataset.head = '';
        else delete els[i].dataset.head;
      }
    }

    function loop() {
      if (st.raf || reduced.matches) return;
      let prev = performance.now();
      function run(now) {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        let live = false;
        const fall = Math.exp(-dt * 6.5);
        for (let i = 0; i < st.energy.length; i++) {
          st.energy[i] *= fall;
          if (st.energy[i] < 0.002) st.energy[i] = 0;
          else live = true;
          /* up to 2.6 times as tall at the very top of the wake */
          els[i].style.transform = `scaleY(${(1 + st.energy[i] * 1.6).toFixed(3)})`;
        }
        st.raf = live || st.down ? requestAnimationFrame(run) : 0;
      }
      st.raf = requestAnimationFrame(run);
    }

    /* move the value to a fraction, waking every bar it passes */
    function wakeTo(f, speed) {
      f = clamp(f, 0, 1);
      const from = st.at;
      st.at = f;
      const a = Math.round(from * (n - 1)), b = Math.round(f * (n - 1));
      /* how hard: the drag's speed in px per second, through a
         curve that saturates, scaled by the wake amount */
      const push = reduced.matches ? 0 : (1 - Math.exp(-speed / 900)) * (wake / 60);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (push > 0.002) {
        for (let i = lo; i <= hi; i++) st.energy[i] = Math.max(st.energy[i], push);
      }
      if (b !== st.lastBar) {
        st.lastBar = b;
        if (st.down) window.uiSfx?.tick(b / (n - 1));
      }
      paintLit(f);
      if (push > 0.002) loop();
    }

    function frac(clientX) {
      const r = track.getBoundingClientRect();
      return r.width ? (clientX - r.left) / r.width : st.at;
    }

    function commitFromPointer(clientX, speed) {
      const f = clamp(frac(clientX), 0, 1);
      wakeTo(f, speed);
      valueProp.set.call(input, String(min + f * span));
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    input.addEventListener('pointerdown', e => {
      e.preventDefault();
      input.focus({ preventScroll: true });
      st.down = true;
      st.lastX = e.clientX;
      st.lastT = performance.now();
      st.speed = 0;
      try { input.setPointerCapture(e.pointerId); } catch {}
      queueMicrotask(() => commitFromPointer(e.clientX, 0));
    });

    input.addEventListener('pointermove', e => {
      if (!st.down) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - st.lastT) / 1000);
      /* speed in px per second, smoothed so one jittery frame
         cannot fake a fling */
      const v = Math.abs(e.clientX - st.lastX) / dt;
      st.speed = st.speed * 0.5 + v * 0.5;
      st.lastX = e.clientX;
      st.lastT = now;
      commitFromPointer(e.clientX, st.speed);
    });

    function release(e) {
      if (!st.down) return;
      st.down = false;
      try { input.releasePointerCapture(e.pointerId); } catch {}
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    input.addEventListener('pointerup', release);
    input.addEventListener('pointercancel', release);

    input.addEventListener('keydown', e => {
      if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
        /* a key press is a small, quick step: a little wake */
        requestAnimationFrame(() => wakeTo((Number(input.value) - min) / span, 600));
      }
    });

    // Observe programmatic value updates (arrow clicks, edge swipes, carousel motion)
    // so the timeline bars ripple with a live wake even when not directly dragged.
    let extTime = performance.now();
    Object.defineProperty(input, 'value', {
      configurable: true,
      get() { return valueProp.get.call(this); },
      set(next) {
        const prev = Number(valueProp.get.call(this));
        valueProp.set.call(this, String(next));
        if (st.down) return;
        const now = performance.now();
        const dt = Math.max(0.012, (now - extTime) / 1000);
        extTime = now;
        const f = clamp((Number(next) - min) / span, 0, 1);
        const w = track.getBoundingClientRect().width || 160;
        const deltaPx = Math.abs(f - st.at) * w;
        const speed = deltaPx > 0.3 ? Math.min(1800, deltaPx / dt) : 0;
        if (!Number.isNaN(prev)) wakeTo(f, speed);
      }
    });

    paintLit(st.at);
  }

  const mainScale = document.getElementById('scale');
  const mainInput = mainScale?.querySelector('input');
  if (mainScale && mainInput) WakeSlider(mainScale, mainInput, { bars: 25, wake: 68 });

  const shelfTicks = document.querySelector('#shelf .ticks');
  const shelfInput = document.getElementById('scrub');
  if (shelfTicks && shelfInput) WakeSlider(shelfTicks, shelfInput, { bars: 25, wake: 68 });

  window.WakeSlider = WakeSlider;
})();
