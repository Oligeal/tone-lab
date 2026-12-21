// 03 · Cassette Mechanical Detents — low-level procedural Web Audio UI foley
// Locked settings: level 34%, rollovers On. Zero external audio assets.
(() => {
  const LEVEL = 0.34;
  const ROLLOVERS = true;
  const INTERACTIVE = 'button, a[href], .record, .wks-track';
  const TOGGLE_IDS = new Set(['spin', 'lid', 'rotate', 'zoom', 'inspect', 'tracks', 'play', 'listenCover', 'soundToggle']);

  let ctx = null, master = null, noiseBuf = null;
  let lastHoverAt = 0, lastWipeAt = 0, lastTickAt = 0;

  function isMuted() {
    return document.body.dataset.muted === 'true';
  }

  function arm() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.08;

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 9500;

      master = ctx.createGain();
      master.gain.value = LEVEL;
      master.connect(lpf);
      lpf.connect(comp);
      comp.connect(ctx.destination);

      const len = Math.floor(ctx.sampleRate * 0.35);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  const jitter = (v, amt = 0.04) => v * (1 + (Math.random() * 2 - 1) * amt);

  function tone(t, { f0, f1 = f0, dur = 0.03, gain = 0.1 }) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.003, dur * 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  function noise(t, { dur = 0.012, gain = 0.1, freq = 3200, freqEnd = freq, q = 1.8, attack = 0.002 }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) flt.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t + dur);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t, Math.random() * 0.15, dur + 0.02);
  }

  function ready(force = false) {
    if (!force && isMuted()) return null;
    const ac = arm();
    if (!ac || ac.state !== 'running') return null;
    return ac.currentTime + 0.001;
  }

  // 03 · Cassette Mechanical Detents voices
  const uiSfx = {
    hover() {
      if (!ROLLOVERS) return;
      const now = performance.now();
      if (now - lastHoverAt < 45) return;
      const t = ready();
      if (t === null) return;
      lastHoverAt = now;
      noise(t, { dur: 0.010, gain: 0.05, freq: jitter(4100), q: 2.6 });
    },
    click(force = false) {
      const t = ready(force);
      if (t === null) return;
      // Dual-stage cassette transport key click (initial catch + tiny spring seat)
      noise(t, { dur: 0.009, gain: 0.16, freq: jitter(3400), q: 1.8 });
      tone(t, { f0: jitter(420), f1: 190, dur: 0.020, gain: 0.13 });
      noise(t + 0.016, { dur: 0.009, gain: 0.09, freq: jitter(2100), q: 2.2 });
    },
    on(force = false) {
      const t = ready(force);
      if (t === null) return;
      noise(t, { dur: 0.009, gain: 0.15, freq: 3800, q: 1.8 });
      tone(t + 0.014, { f0: 620, f1: 980, dur: 0.024, gain: 0.10 });
      noise(t + 0.015, { dur: 0.010, gain: 0.11, freq: 2700, q: 2.0 });
    },
    off(force = false) {
      const t = ready(force);
      if (t === null) return;
      noise(t, { dur: 0.010, gain: 0.12, freq: 2400, q: 1.8 });
      tone(t + 0.015, { f0: 360, f1: 165, dur: 0.028, gain: 0.13 });
    },
    tick(norm = 0.5) {
      const now = performance.now();
      if (now - lastTickAt < 22) return;
      const t = ready();
      if (t === null) return;
      lastTickAt = now;
      const n = Math.max(0, Math.min(1, norm));
      noise(t, { dur: 0.006, gain: 0.12, freq: jitter(3600 + n * 800, 0.03), q: 3.4 });
      tone(t, { f0: jitter(1350, 0.04), f1: 680, dur: 0.009, gain: 0.045 });
    },
    wipe() {
      const now = performance.now();
      if (now - lastWipeAt < 120) return;
      const t = ready();
      if (t === null) return;
      lastWipeAt = now;
      noise(t, { dur: 0.15, gain: 0.085, freq: 1100, freqEnd: 2900, q: 1.5, attack: 0.02 });
      noise(t + 0.13, { dur: 0.012, gain: 0.11, freq: 2200, q: 2.0 });
    }
  };

  window.uiSfx = uiSfx;

  // Unlock Web Audio cleanly on first interaction
  window.addEventListener('pointerdown', arm, { capture: true, passive: true });
  window.addEventListener('keydown', arm, { capture: true, passive: true });

  // Subtle feather-light spring-leaf rollover on interactive controls (fine pointers only)
  let lastHoveredEl = null;
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const target = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
    if (!target || target === lastHoveredEl || target.disabled) return;
    lastHoveredEl = target;
    uiSfx.hover();
  }, { capture: true, passive: true });

  document.addEventListener('pointerout', e => {
    if (!lastHoveredEl) return;
    const next = e.relatedTarget instanceof Element ? e.relatedTarget.closest(INTERACTIVE) : null;
    if (next !== lastHoveredEl) lastHoveredEl = null;
  }, { capture: true, passive: true });

  // Mechanical clicks & Walkman door-latch toggles on bubble phase (after handlers update aria-pressed)
  document.addEventListener('click', e => {
    const el = e.target instanceof Element ? e.target.closest('button, a[href], .record') : null;
    if (!el || el.disabled) return;
    // #prev / #next trigger curtain.js wipe directly — avoid double-firing
    if (el.id === 'prev' || el.id === 'next') return;
    // Sound toggle & Play always give tactile confirmation even when clicking to mute/unmute
    const isAudioBtn = el.id === 'soundToggle' || el.id === 'play' || el.id === 'listenCover';
    if (isAudioBtn) {
      if (isMuted()) uiSfx.off(true);
      else uiSfx.on(true);
      return;
    }
    if (TOGGLE_IDS.has(el.id)) {
      const pressed = el.getAttribute('aria-pressed');
      const expanded = el.getAttribute('aria-expanded');
      if (pressed !== null) {
        if (pressed === 'true') uiSfx.on();
        else uiSfx.off();
        return;
      }
      if (expanded !== null) {
        if (expanded === 'true') uiSfx.on();
        else uiSfx.off();
        return;
      }
    }
    uiSfx.click();
  });
})();
