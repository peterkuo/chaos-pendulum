'use strict';

(() => {
  const el = id => document.getElementById(id);
  const langStorageKey = 'chaos-pendulum.language';
  const soundStorageKey = 'chaos-pendulum.sound';

  const stage = el('stage');
  let __swGLCache = null;
  let __swPaceId = 0;
  function __isSwGL() {
    if (__swGLCache !== null) return __swGLCache;
    try {
      const c = document.createElement('canvas');
      const g = c.getContext('webgl2') || c.getContext('webgl');
      if (!g) { __swGLCache = true; return true; }
      const dbg = g.getExtension('WEBGL_debug_renderer_info');
      const r = String((dbg && g.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) || g.getParameter(g.RENDERER) || '');
      const lose = g.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      __swGLCache = /swiftshader|subzero|llvmpipe|software|basic render|warp/i.test(r);
    } catch { __swGLCache = false; }
    return __swGLCache;
  }
  function __scheduleNextTick(fn) {
    if (__isSwGL()) {
      if (!__swPaceId) {
        __swPaceId = setTimeout(() => {
          __swPaceId = 0;
          if (!document.hidden && document.visibilityState !== 'hidden' && !rafId) rafId = requestAnimationFrame(fn);
        }, 28);
      }
      return 0;
    }
    return requestAnimationFrame(fn);
  }
  const chrome = el('chrome');
  const language = el('language');
  const dialog = el('helpDialog');
  const toast = el('toast');
  const spinBtn = el('spinBtn');
  const calmBtn = el('calmBtn');
  const soundBtn = el('soundBtn');
  const soundState = el('soundState');
  const soundWave1 = el('soundWave1');
  const soundWave2 = el('soundWave2');
  const soundSlash = el('soundSlash');
  const fullscreenBtn = el('fullscreenBtn');
  const fullscreenLabel = el('fullscreenLabel');
  const shareBtn = el('share');

  // --- Toast (Top Layer R098) ---
  let toastTimer = 0;
  function hideToast() {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }
  function showToast(message, durationMs = 1800) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = String(message ?? '');
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      hideToast();
    }, durationMs);
  }

  // --- Preferences & Language (R233 / R042 / R100) ---
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!choice) {
    try { choice = matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
  }

  let soundEnabled = true;
  try {
    const savedSound = localStorage.getItem(soundStorageKey);
    if (savedSound === '0') soundEnabled = false;
    else if (savedSound === '1') soundEnabled = true;
  } catch {}

  const verText = typeof RELEASE === 'string' ? RELEASE : 'v001';
  el('version').textContent = verText;
  const dialogVersion = el('dialogVersion');
  if (dialogVersion) dialogVersion.textContent = verText;

  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncSoundUI() {
    const t = messages[currentLang()] || messages.en;
    soundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
    soundState.dataset.text = soundEnabled ? 'soundOn' : 'soundOff';
    soundState.textContent = soundEnabled ? t.soundOn : t.soundOff;
    if (soundWave1) soundWave1.toggleAttribute('hidden', !soundEnabled);
    if (soundWave2) soundWave2.toggleAttribute('hidden', !soundEnabled);
    if (soundSlash) soundSlash.toggleAttribute('hidden', soundEnabled);
  }

  function syncFullscreenUI() {
    if (!fullscreenBtn) return;
    const supported = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    fullscreenBtn.hidden = !supported;
    if (!supported) return;
    const t = messages[currentLang()] || messages.en;
    const active = isFullscreenActive();
    fullscreenLabel.dataset.text = active ? 'fullscreenExit' : 'fullscreenEnter';
    fullscreenLabel.textContent = active ? t.fullscreenExit : t.fullscreenEnter;
  }

  function translate() {
    const code = currentLang();
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.title;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      const node = el(id);
      if (node && t[id]) node.setAttribute('aria-label', t[id]);
    }
    if (stage && t.stageAria) stage.setAttribute('aria-label', t.stageAria);
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key]) node.textContent = t[key];
    }
    syncSoundUI();
    syncFullscreenUI();
    const moreApps = el('moreApps');
    if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
    const fb = el('feedback');
    if (fb) {
      const params = new URLSearchParams({ app: 'chaos-pendulum', v: verText, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langStorageKey, choice);
      else localStorage.removeItem(langStorageKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  // --- Immersive Auto-Fade Chrome (Creator Approved Exception + R243/R244 Accessible) ---
  let chromeTimer = 0;
  function canAutoHideChrome() {
    if (dialog && dialog.open) return false;
    if (chrome && chrome.contains(document.activeElement)) return false;
    return true;
  }
  function hideChrome() {
    clearTimeout(chromeTimer);
    if (!canAutoHideChrome()) return;
    chrome.classList.add('is-immersive');
  }
  function scheduleChromeHide(delayMs = 3000) {
    clearTimeout(chromeTimer);
    chromeTimer = setTimeout(() => {
      if (canAutoHideChrome()) chrome.classList.add('is-immersive');
    }, delayMs);
  }
  let stageWakeSuppressUntil = 0;
  function wakeChrome(delayMs = 3200) {
    if (chrome.classList.contains('is-immersive')) stageWakeSuppressUntil = performance.now() + 140;
    chrome.classList.remove('is-immersive');
    scheduleChromeHide(delayMs);
  }

  chrome.addEventListener('focusin', () => {
    chrome.classList.remove('is-immersive');
    clearTimeout(chromeTimer);
  });
  chrome.addEventListener('focusout', () => {
    scheduleChromeHide(3000);
  });

  const helpEl = el('help');
  helpEl.addEventListener('pointerdown', () => {
    helpEl.dataset.pointerOpen = '1';
    clearTimeout(chromeTimer);
    chrome.classList.remove('is-immersive');
  });
  helpEl.onclick = e => {
    if (e && e.detail > 0 && helpEl.dataset.pointerOpen !== '1' && performance.now() < stageWakeSuppressUntil) {
      return;
    }
    clearTimeout(chromeTimer);
    chrome.classList.remove('is-immersive');
    dialog.showModal();
    if (helpEl.dataset.pointerOpen === '1') {
      delete helpEl.dataset.pointerOpen;
      helpEl.blur();
    }
  };

  dialog.addEventListener('close', () => {
    if (document.activeElement === helpEl) helpEl.blur();
    queueMicrotask(() => {
      if (document.activeElement === helpEl) helpEl.blur();
      scheduleChromeHide(2600);
    });
    scheduleChromeHide(2600);
    requestFrame();
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = event.clientX >= r.left && event.clientX <= r.right &&
      event.clientY >= r.top && event.clientY <= r.bottom;
    if (!inside) dialog.close();
  });

  // --- Real Photo Optical Backdrop & Framing Lock (v002) ---
  const backdrop = typeof createRealBackdrop === 'function' ? createRealBackdrop({
    slug: 'chaos-pendulum',
    mode: 'webgl',
    dialog,
    stageEl: stage,
    showToast,
    onChange: () => requestFrame(),
    onEnterFraming: () => hideChrome(),
    onExitFraming: () => scheduleChromeHide(2600)
  }) : null;

  // --- Procedural Web Audio Precision Ball-Bearing & Aerodynamic Synthesizer (R192 / R194) ---
  let audioCtx = null;
  let audioUnlocked = false;
  let audioSuspendTimer = 0;
  let audioRig = null;

  function buildBearingNoiseBuffer(ctx) {
    const duration = 1.6;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    // Pink/Brownian steel micro-surface rolling texture with zero-click crossfade loop
    let b0 = 0, b1 = 0, b2 = 0;
    const raw = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.992 * b0 + white * 0.095;
      b1 = 0.955 * b1 + white * 0.165;
      b2 = 0.820 * b2 + white * 0.280;
      // Subtle ball-cage periodic modulation (9-ball bearing cage harmonic)
      const cage = 0.88 + 0.12 * Math.sin((i / len) * Math.PI * 2 * 26.0);
      raw[i] = (b0 + b1 + b2 * 0.45) * 0.34 * cage;
    }
    const fade = Math.floor(len * 0.08);
    for (let i = 0; i < len; i++) {
      ch[i] = raw[i];
    }
    for (let i = 0; i < fade; i++) {
      const u = i / fade;
      const s = u * u * (3 - 2 * u);
      ch[i] = raw[i] * s + raw[len - fade + i] * (1 - s);
    }
    return buf;
  }

  function ensureAudioRig(ctx) {
    if (audioRig) return audioRig;
    try {
      const noiseBuf = buildBearingNoiseBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      // Primary Pivot 1 steel ball-bearing raceway filter
      const bp1 = ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 320;
      bp1.Q.value = 2.8;
      const gain1 = ctx.createGain();
      gain1.gain.value = 0.0;

      // Secondary Pivot 2 faster inner bearing raceway filter
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 620;
      bp2.Q.value = 3.4;
      const gain2 = ctx.createGain();
      gain2.gain.value = 0.0;

      // High-speed outer CNC blade aerodynamic whoosh filter
      const airLp = ctx.createBiquadFilter();
      airLp.type = 'bandpass';
      airLp.frequency.value = 240;
      airLp.Q.value = 0.85;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.0;

      // Master warm lowpass so metallic hum is silky and never harsh
      const masterLp = ctx.createBiquadFilter();
      masterLp.type = 'lowpass';
      masterLp.frequency.value = 2850;
      masterLp.Q.value = 0.6;

      src.connect(bp1);
      bp1.connect(gain1);
      gain1.connect(masterLp);

      src.connect(bp2);
      bp2.connect(gain2);
      gain2.connect(masterLp);

      src.connect(airLp);
      airLp.connect(airGain);
      airGain.connect(masterLp);

      masterLp.connect(ctx.destination);
      src.start();

      audioRig = { src, bp1, gain1, bp2, gain2, airLp, airGain, masterLp };
      return audioRig;
    } catch {
      return null;
    }
  }

  function ensureAudioUnlocked() {
    audioUnlocked = true;
    if (!soundEnabled) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try { audioCtx = new Ctx(); } catch { return null; }
    }
    ensureAudioRig(audioCtx);
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    scheduleAudioIdleSuspend();
    return audioCtx;
  }

  function silenceBearingAudio() {
    if (!audioCtx || !audioRig) return;
    const now = audioCtx.currentTime;
    try {
      audioRig.gain1.gain.setTargetAtTime(0.0, now, 0.025);
      audioRig.gain2.gain.setTargetAtTime(0.0, now, 0.025);
      audioRig.airGain.gain.setTargetAtTime(0.0, now, 0.025);
    } catch {}
  }

  function updateBearingAudio(o1, o2) {
    if (!soundEnabled || !audioUnlocked || !audioCtx || audioCtx.state !== 'running' || !audioRig) return;
    const s1 = Math.abs(o1);
    const sRel = Math.abs(o2 - o1);
    // Tip linear speed of secondary arm
    const vx = L1 * o1 * Math.cos(theta1) + L2 * o2 * Math.cos(theta2);
    const vy = L1 * o1 * Math.sin(theta1) + L2 * o2 * Math.sin(theta2);
    const tipSpeed = Math.hypot(vx, vy);

    const n1 = Math.min(1, Math.max(0, (s1 - 0.14) / 13.5));
    const n2 = Math.min(1, Math.max(0, (sRel - 0.20) / 18.5));
    const nAir = Math.min(1, Math.max(0, (tipSpeed - 2.2) / 11.0));

    const now = audioCtx.currentTime;
    try {
      audioRig.bp1.frequency.setTargetAtTime(250 + n1 * 560, now, 0.032);
      audioRig.gain1.gain.setTargetAtTime(Math.pow(n1, 1.22) * 0.058, now, 0.032);

      audioRig.bp2.frequency.setTargetAtTime(470 + n2 * 1180, now, 0.028);
      audioRig.gain2.gain.setTargetAtTime(Math.pow(n2, 1.25) * 0.052, now, 0.028);

      audioRig.airLp.frequency.setTargetAtTime(175 + nAir * 360, now, 0.035);
      audioRig.airGain.gain.setTargetAtTime(nAir * nAir * 0.046, now, 0.035);
    } catch {}
  }

  function triggerCatchTick(speedMag) {
    if (!soundEnabled || !audioUnlocked) return;
    const ctx = ensureAudioUnlocked();
    if (!ctx || ctx.state !== 'running') return;
    const norm = Math.min(1, Math.max(0, (speedMag - 0.8) / 14.0));
    if (norm < 0.04) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 + norm * 160, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.022);
      g.gain.setValueAtTime(0.015 + norm * 0.048, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
    } catch {}
  }

  function scheduleAudioIdleSuspend() {
    clearTimeout(audioSuspendTimer);
    audioSuspendTimer = setTimeout(() => {
      if (!audioCtx || audioCtx.state !== 'running') return;
      if (!activePointer && !isMotionActive()) {
        silenceBearingAudio();
        setTimeout(() => {
          if (audioCtx && audioCtx.state === 'running' && !activePointer && !isMotionActive()) {
            audioCtx.suspend().catch(() => {});
          }
        }, 80);
      } else {
        scheduleAudioIdleSuspend();
      }
    }, 1500);
  }

  soundBtn.onclick = () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(soundStorageKey, soundEnabled ? '1' : '0'); } catch {}
    syncSoundUI();
    const t = messages[currentLang()] || messages.en;
    if (soundEnabled) {
      const ctx = ensureAudioUnlocked();
      if (ctx) {
        if (ctx.state === 'running') triggerCatchTick(7.5);
        else ctx.resume().then(() => triggerCatchTick(7.5)).catch(() => {});
      }
      showToast(t.soundToastOn);
    } else {
      silenceBearingAudio();
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
      showToast(t.soundToastOff);
    }
  };

  if (fullscreenBtn) {
    syncFullscreenUI();
    fullscreenBtn.onclick = async () => {
      try {
        if (isFullscreenActive()) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } else {
          const root = document.documentElement;
          if (root.requestFullscreen) await root.requestFullscreen();
          else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        }
      } catch {}
      syncFullscreenUI();
    };
    document.addEventListener('fullscreenchange', syncFullscreenUI);
    document.addEventListener('webkitfullscreenchange', syncFullscreenUI);
  }

  if (shareBtn) {
    shareBtn.onclick = async () => {
      const t = messages[currentLang()] || messages.en;
      const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
      const title = t.title || document.title;
      const text = t.shareText || title;
      const summary = url ? `${text} ${url}` : text;
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share(url ? { title, text, url } : { title, text });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(summary);
          showToast(t.shareCopied);
          return;
        } catch {}
      }
      try {
        const area = document.createElement('textarea');
        area.value = summary;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        const host = (dialog && dialog.open) ? dialog : document.body;
        host.append(area);
        area.focus({ preventScroll: true });
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        shareBtn.focus({ preventScroll: true });
        showToast(ok ? t.shareCopied : t.shareFailed);
      } catch {
        showToast(t.shareFailed);
      }
    };
  }

  // --- Rigid-Body Compound Double Pendulum Geometry & Exact RK4 Lagrangian Engine ---
  const PIVOT1_X = 0.0;
  const PIVOT1_Y = 0.68;
  const L1 = 0.62;
  const L1_TAIL = 0.19;
  const L2 = 0.52;
  const L2_TAIL = 0.105;

  const Z_TOWER = -0.155;
  const Z_ARM1 = 0.0;
  const Z_ARM2 = 0.115;

  const M1 = 1.35;
  const C1 = 0.24;
  const I1 = 0.082;
  const M2 = 0.78;
  const C2 = 0.29;
  const I2 = 0.026;
  const G_ACCEL = 32.0;

  const A1 = I1 + M1 * C1 * C1 + M2 * L1 * L1;
  const A2 = I2 + M2 * C2 * C2;
  const B_COUPLE = M2 * L1 * C2;
  const G1 = (M1 * C1 + M2 * L1) * G_ACCEL;
  const G2 = M2 * C2 * G_ACCEL;

  const DAMP_B1 = 0.072;
  const DAMP_B2 = 0.024;
  const DAMP_AIR1 = 0.00052;
  const DAMP_AIR2 = 0.00018;
  const COULOMB_B1 = 0.076;
  const COULOMB_B2 = 0.024;

  const RK4_MAX_H = 0.00035; // strictly <= 0.0004s
  const MAX_DT = 0.04;
  const MAX_FLICK_OMEGA = 18.0;

  let theta1 = 0.0;
  let theta2 = 0.0;
  let omega1 = 0.0;
  let omega2 = 0.0;
  let openingPoiseLocked = false;
  let activePointer = null; // { id, isGrab, mode: 'arm1'|'arm2', grabR, elbowSign, history: Array<{t, th1, th2}>, moved, startX, startY, downAt }

  function wrapAngle(a) {
    let x = (a + Math.PI) % (2 * Math.PI);
    if (x < 0) x += 2 * Math.PI;
    return x - Math.PI;
  }

  function clampOmega(w) {
    if (!Number.isFinite(w)) return 0;
    return Math.max(-MAX_FLICK_OMEGA, Math.min(MAX_FLICK_OMEGA, w));
  }

  // High asymmetric inverted opening poise released at 150ms so launch always showcases 3-layer CNC bevel glints & chaotic flips
  let openingReleaseTimer = 0;
  theta1 = -2.26;
  theta2 = 1.74;
  omega1 = 0.0;
  omega2 = 0.0;
  openingPoiseLocked = true;
  openingReleaseTimer = setTimeout(() => {
    if (openingPoiseLocked) {
      openingPoiseLocked = false;
      omega1 = -1.8;
      omega2 = 4.6;
      requestFrame();
    }
  }, 150);

  function computeDerivatives(t1, t2, o1, o2, out) {
    const d = t1 - t2;
    const sd = Math.sin(d);
    const cd = Math.cos(d);
    const bcd = B_COUPLE * cd;
    const det = A1 * A2 - bcd * bcd;

    const rel = o2 - o1;
    const stic1 = COULOMB_B1 * Math.tanh(o1 * 12.0);
    const stic2 = COULOMB_B2 * Math.tanh(rel * 12.0);
    const tau2 = DAMP_B2 * rel + stic2;

    const q1 = -DAMP_B1 * o1 - stic1 + tau2 - DAMP_AIR1 * o1 * Math.abs(o1);
    const q2 = -tau2 - DAMP_AIR2 * o2 * Math.abs(o2);

    const rhs1 = -B_COUPLE * o2 * o2 * sd - G1 * Math.sin(t1) + q1;
    const rhs2 = B_COUPLE * o1 * o1 * sd - G2 * Math.sin(t2) + q2;

    out[0] = o1;
    out[1] = o2;
    out[2] = (A2 * rhs1 - bcd * rhs2) / det;
    out[3] = (A1 * rhs2 - bcd * rhs1) / det;
  }

  const rk1 = new Float64Array(4);
  const rk2 = new Float64Array(4);
  const rk3 = new Float64Array(4);
  const rk4 = new Float64Array(4);

  function stepFreeArm2UnderDrivenArm1(dt, drivenOmega1, drivenAlpha1) {
    const substeps = Math.max(1, Math.ceil(dt / 0.0005));
    const h = dt / substeps;
    for (let s = 0; s < substeps; s++) {
      const accel2 = (t2, o2) => {
        const d = theta1 - t2;
        const rel = o2 - drivenOmega1;
        const tau2 = DAMP_B2 * rel + COULOMB_B2 * Math.tanh(rel * 12.0);
        const q2 = -tau2 - DAMP_AIR2 * o2 * Math.abs(o2);
        return (
          -B_COUPLE * Math.cos(d) * drivenAlpha1 +
          B_COUPLE * drivenOmega1 * drivenOmega1 * Math.sin(d) -
          G2 * Math.sin(t2) +
          q2
        ) / A2;
      };
      const k1v = omega2;
      const k1a = accel2(theta2, omega2);
      const k2v = omega2 + 0.5 * h * k1a;
      const k2a = accel2(theta2 + 0.5 * h * k1v, k2v);
      const k3v = omega2 + 0.5 * h * k2a;
      const k3a = accel2(theta2 + 0.5 * h * k2v, k3v);
      const k4v = omega2 + h * k3a;
      const k4a = accel2(theta2 + h * k3v, k4v);
      theta2 += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      omega2 = clampOmega(omega2 + (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a));
    }
  }

  function stepPhysics(rawDt) {
    if (!Number.isFinite(rawDt) || rawDt <= 0) return;
    const dt = Math.min(rawDt, MAX_DT);

    if (openingPoiseLocked) return;

    if (activePointer && activePointer.isGrab) {
      if (activePointer.mode === 'arm1') {
        // Primary arm held by user; secondary arm swings freely from the moving joint!
        const prevTh1 = theta1;
        const diff1 = wrapAngle(activePointer.targetTh1 - theta1);
        const blend = 1 - Math.exp(-dt * 52);
        theta1 += diff1 * blend;
        const instW1 = clampOmega(wrapAngle(theta1 - prevTh1) / Math.max(dt, 0.001));
        const instAlpha1 = Math.max(-180, Math.min(180, (instW1 - omega1) / Math.max(dt, 0.004)));
        omega1 = instW1;
        stepFreeArm2UnderDrivenArm1(dt, omega1, instAlpha1);
      } else {
        // Both arms smoothly track analytical 2-link IK toward user's finger
        const blend = 1 - Math.exp(-dt * 56);
        const d1 = wrapAngle(activePointer.targetTh1 - theta1);
        const d2 = wrapAngle(activePointer.targetTh2 - theta2);
        theta1 += d1 * blend;
        theta2 += d2 * blend;
        omega1 = clampOmega((d1 * blend) / Math.max(dt, 0.001));
        omega2 = clampOmega((d2 * blend) / Math.max(dt, 0.001));
      }
      updateBearingAudio(omega1, omega2);
      return;
    }

    const substeps = Math.max(1, Math.ceil(dt / RK4_MAX_H));
    const h = dt / substeps;
    const halfH = 0.5 * h;
    const sixth = h / 6.0;

    for (let s = 0; s < substeps; s++) {
      computeDerivatives(theta1, theta2, omega1, omega2, rk1);
      computeDerivatives(
        theta1 + halfH * rk1[0], theta2 + halfH * rk1[1],
        omega1 + halfH * rk1[2], omega2 + halfH * rk1[3], rk2
      );
      computeDerivatives(
        theta1 + halfH * rk2[0], theta2 + halfH * rk2[1],
        omega1 + halfH * rk2[2], omega2 + halfH * rk2[3], rk3
      );
      computeDerivatives(
        theta1 + h * rk3[0], theta2 + h * rk3[1],
        omega1 + h * rk3[2], omega2 + h * rk3[3], rk4
      );

      theta1 += sixth * (rk1[0] + 2 * rk2[0] + 2 * rk3[0] + rk4[0]);
      theta2 += sixth * (rk1[1] + 2 * rk2[1] + 2 * rk3[1] + rk4[1]);
      omega1 += sixth * (rk1[2] + 2 * rk2[2] + 2 * rk3[2] + rk4[2]);
      omega2 += sixth * (rk1[3] + 2 * rk2[3] + 2 * rk3[3] + rk4[3]);
    }

    if (!Number.isFinite(theta1) || !Number.isFinite(theta2) || !Number.isFinite(omega1) || !Number.isFinite(omega2)) {
      theta1 = 0;
      theta2 = 0;
      omega1 = 0;
      omega2 = 0;
    }

    theta1 = wrapAngle(theta1);
    theta2 = wrapAngle(theta2);

    // Clean final micro-quiver snap to exact zero at rest so rAF sleeps completely (0% CPU/GPU)
    if (
      Math.abs(theta1) < 0.0018 &&
      Math.abs(theta2) < 0.0018 &&
      Math.abs(omega1) < 0.0035 &&
      Math.abs(omega2) < 0.0035
    ) {
      theta1 = 0;
      theta2 = 0;
      omega1 = 0;
      omega2 = 0;
      silenceBearingAudio();
    } else {
      updateBearingAudio(omega1, omega2);
    }
  }

  function isMotionActive() {
    if (openingPoiseLocked) return true;
    if (activePointer && activePointer.isGrab) return true;
    return (
      Math.abs(wrapAngle(theta1)) > 0.0002 ||
      Math.abs(wrapAngle(theta2)) > 0.0002 ||
      Math.abs(omega1) > 0.0003 ||
      Math.abs(omega2) > 0.0003
    );
  }

  function restPendulum(withToast = false) {
    clearTimeout(openingReleaseTimer);
    openingPoiseLocked = false;
    activePointer = null;
    theta1 = 0;
    theta2 = 0;
    omega1 = 0;
    omega2 = 0;
    silenceBearingAudio();
    stage.classList.remove('is-dragging');
    drawScene();
    scheduleAudioIdleSuspend();
    if (withToast) {
      const t = messages[currentLang()] || messages.en;
      showToast(t.calmDone);
    }
  }

  // Distinct energetic chaotic spin presets (1 = graceful high inversion, 2 = classic whip flip, 3 = vigorous reverse double-flip)
  let spinCycleIdx = 0;
  const SPIN_PRESETS = [
    { th1: 2.38, th2: -1.72, w1: 3.6, w2: -8.8 },
    { th1: -2.52, th2: 2.05, w1: -5.4, w2: 12.6 },
    { th1: 2.78, th2: 2.25, w1: 6.8, w2: -15.2 }
  ];

  function launchChaoticSpin(presetIndex = -1) {
    hideToast();
    ensureAudioUnlocked();
    clearTimeout(openingReleaseTimer);
    openingPoiseLocked = false;
    activePointer = null;
    stage.classList.remove('is-dragging');
    const idx = presetIndex >= 0 ? presetIndex % SPIN_PRESETS.length : (spinCycleIdx++) % SPIN_PRESETS.length;
    const p = SPIN_PRESETS[idx];
    // Tiny sub-milliradian perturbation on repeated launches so every spin unfolds a unique chaotic path
    const jitter = ((performance.now() % 97) - 48) * 0.00012;
    theta1 = p.th1 + jitter;
    theta2 = p.th2 - jitter;
    omega1 = clampOmega(p.w1);
    omega2 = clampOmega(p.w2);
    requestFrame();
  }

  spinBtn.onclick = () => {
    if (dialog && dialog.open) dialog.close();
    hideChrome();
    launchChaoticSpin(-1);
  };

  calmBtn.onclick = () => {
    if (dialog && dialog.open) dialog.close();
    hideChrome();
    restPendulum(true);
  };

  globalThis.webAppCanReload = () => !activePointer && !(backdrop && backdrop.isFraming());

  // --- Camera Setup (Studio 85mm Medium-Telephoto Oblique Elevated Perspective) ---
  let viewWidth = window.innerWidth || 1280;
  let viewHeight = window.innerHeight || 800;
  let pixelRatio = 1;

  const camState = {
    pos: [0, 0, 8],
    right: [1, 0, 0],
    up: [0, 1, 0],
    fwd: [0, 0, -1],
    tanHalfFov: 0.242,
    aspect: 1.6
  };

  function normalize3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function updateCamera() {
    const aspect = Math.max(0.25, viewWidth / Math.max(1, viewHeight));
    camState.aspect = aspect;

    // Slight oblique studio angle reveals the 3 Z-layers (Tower Z=-0.155, Arm1 Z=0, Arm2 Z=+0.115), brass collars & bevels
    const yaw = 10.8 * (Math.PI / 180);
    const pitch = 13.4 * (Math.PI / 180);
    const target = [aspect < 0.72 ? 0.02 : 0.0, aspect < 0.72 ? 0.46 : 0.50, -0.02];

    const tanHalfFov = 0.242;
    camState.tanHalfFov = tanHalfFov;

    // Full 360-deg arm reach is X in [-1.188, +1.188] (2.376w) and Y in [-0.82, +1.868] (2.688h)
    const minWorldW = aspect < 0.72 ? 2.62 : aspect < 1.0 ? 2.78 : 2.96;
    const minWorldH = aspect < 0.72 ? 2.96 : 2.92;
    const distForH = (minWorldH * 0.5) / tanHalfFov;
    const distForW = (minWorldW * 0.5) / (tanHalfFov * aspect);
    const dist = Math.max(distForH, distForW);

    const dirX = Math.sin(yaw) * Math.cos(pitch);
    const dirY = Math.sin(pitch);
    const dirZ = Math.cos(yaw) * Math.cos(pitch);

    const pos = [
      target[0] + dirX * dist,
      target[1] + dirY * dist,
      target[2] + dirZ * dist
    ];
    const fwd = normalize3([target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]]);
    const right = normalize3(cross3(fwd, [0, 1, 0]));
    const up = normalize3(cross3(right, fwd));

    camState.pos = pos;
    camState.right = right;
    camState.up = up;
    camState.fwd = fwd;
  }

  function screenToRay(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const [ox, oy] = backdrop ? backdrop.toObjectClient(clientX, clientY, rect) : [clientX, clientY];
    const nx = ((ox - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = 1 - ((oy - rect.top) / Math.max(1, rect.height)) * 2;
    const sx = nx * camState.aspect * camState.tanHalfFov;
    const sy = ny * camState.tanHalfFov;
    const rd = normalize3([
      camState.fwd[0] + sx * camState.right[0] + sy * camState.up[0],
      camState.fwd[1] + sx * camState.right[1] + sy * camState.up[1],
      camState.fwd[2] + sx * camState.right[2] + sy * camState.up[2]
    ]);
    return { ro: camState.pos, rd };
  }

  function worldToScreen(wx, wy, wz) {
    const dx = wx - camState.pos[0];
    const dy = wy - camState.pos[1];
    const dz = wz - camState.pos[2];
    const zCam = dx * camState.fwd[0] + dy * camState.fwd[1] + dz * camState.fwd[2];
    if (zCam <= 0.05) return [0, 0, 1];
    const xCam = dx * camState.right[0] + dy * camState.right[1] + dz * camState.right[2];
    const yCam = dx * camState.up[0] + dy * camState.up[1] + dz * camState.up[2];
    const ndcX = xCam / (zCam * camState.tanHalfFov * camState.aspect);
    const ndcY = yCam / (zCam * camState.tanHalfFov);
    const sx = (ndcX * 0.5 + 0.5) * viewWidth;
    const sy = (0.5 - ndcY * 0.5) * viewHeight;
    const pxPerUnit = (viewHeight * 0.5) / (zCam * camState.tanHalfFov);
    return [sx, sy, pxPerUnit];
  }

  function rayPlaneZ(ro, rd, zPlane) {
    if (Math.abs(rd[2]) < 1e-6) return [0, PIVOT1_Y];
    const t = (zPlane - ro[2]) / rd[2];
    return [ro[0] + rd[0] * t, ro[1] + rd[1] * t];
  }

  function jointPositions() {
    const s1 = Math.sin(theta1);
    const c1 = Math.cos(theta1);
    const s2 = Math.sin(theta2);
    const c2 = Math.cos(theta2);
    const p1x = PIVOT1_X;
    const p1y = PIVOT1_Y;
    const cw1x = p1x - L1_TAIL * s1;
    const cw1y = p1y + L1_TAIL * c1;
    const p2x = p1x + L1 * s1;
    const p2y = p1y - L1 * c1;
    const tail2x = p2x - L2_TAIL * s2;
    const tail2y = p2y + L2_TAIL * c2;
    const tip2x = p2x + L2 * s2;
    const tip2y = p2y - L2 * c2;
    return { s1, c1, s2, c2, p1x, p1y, cw1x, cw1y, p2x, p2y, tail2x, tail2y, tip2x, tip2y };
  }

  function pointToSegDist2D(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy || 1e-9;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
    const cx = ax + t * vx;
    const cy = ay + t * vy;
    return { dist: Math.hypot(px - cx, py - cy), t };
  }

  function pickPendulumPart(clientX, clientY, pointerType) {
    const rect = stage.getBoundingClientRect();
    const [ox, oy] = backdrop ? backdrop.toObjectClient(clientX, clientY, rect) : [clientX, clientY];
    const px = ox - rect.left;
    const py = oy - rect.top;
    const objScale = backdrop && backdrop.isActive() ? Math.max(0.4, backdrop.getPose().objScale) : 1;
    const pad = (pointerType === 'touch' ? 24 : 14) / objScale;
    const minHit = 24 / objScale;

    const jp = jointPositions();
    const [p1sx, p1sy, sc1] = worldToScreen(jp.p1x, jp.p1y, Z_ARM1);
    const [cwsx, cwsy] = worldToScreen(jp.cw1x, jp.cw1y, Z_ARM1);
    const [p2sx1, p2sy1] = worldToScreen(jp.p2x, jp.p2y, Z_ARM1);

    const [p2sx2, p2sy2, sc2] = worldToScreen(jp.p2x, jp.p2y, Z_ARM2);
    const [t2sx, t2sy] = worldToScreen(jp.tail2x, jp.tail2y, Z_ARM2);
    const [tipsx, tipsy] = worldToScreen(jp.tip2x, jp.tip2y, Z_ARM2);

    // Check Front Arm 2 first (since it sits in front at Z = +0.115)
    const hitArm2 = pointToSegDist2D(px, py, t2sx, t2sy, tipsx, tipsy);
    const radArm2 = Math.max(minHit, 0.048 * sc2 + pad);
    const distJoint2 = Math.hypot(px - p2sx2, py - p2sy2);

    // Touching right on Pivot 2 brass joint drives Arm 1 directly while letting Arm 2 dangle freely
    if (distJoint2 <= Math.max(minHit, 0.055 * sc2 + pad * 0.7) && hitArm2.t < 0.28) {
      return { mode: 'arm1', grabR: L1 };
    }
    if (hitArm2.dist <= radArm2) {
      const localY = -L2_TAIL + hitArm2.t * (L2 + L2_TAIL);
      const grabR = Math.max(0.18, Math.min(L2, Math.abs(localY) < 0.16 ? 0.24 : localY));
      return { mode: 'arm2', grabR };
    }

    // Check Middle Arm 1 (counterweight to Pivot 2, excluding fixed Pivot 1 center pin)
    const hitArm1 = pointToSegDist2D(px, py, cwsx, cwsy, p2sx1, p2sy1);
    const radArm1 = Math.max(minHit, 0.072 * sc1 + pad);
    const distPivot1 = Math.hypot(px - p1sx, py - p1sy);
    if (hitArm1.dist <= radArm1 && distPivot1 > Math.max(14 / objScale, 0.042 * sc1)) {
      const localY = -L1_TAIL + hitArm1.t * (L1 + L1_TAIL);
      return { mode: 'arm1', grabR: localY < -0.03 ? -1 : 1 };
    }

    return null;
  }

  function solveTwoLinkIK(wx, wy, grabR, preferredSign) {
    const dx = wx - PIVOT1_X;
    const dy = wy - PIVOT1_Y;
    const dist = Math.hypot(dx, dy);
    const baseAngle = Math.atan2(dx, -dy); // angle from downward vertical (0, -1)

    const maxReach = L1 + grabR - 0.002;
    const minReach = Math.abs(L1 - grabR) + 0.015;

    if (dist >= maxReach) {
      return { th1: baseAngle, th2: baseAngle, elbowSign: preferredSign };
    }
    const clampedD = Math.max(minReach, dist);
    const cosAlpha = Math.max(-1, Math.min(1, (L1 * L1 + clampedD * clampedD - grabR * grabR) / (2 * L1 * clampedD)));
    const alpha = Math.acos(cosAlpha);
    const sign = preferredSign >= 0 ? 1 : -1;
    const solvedTh1 = wrapAngle(baseAngle - sign * alpha);
    const p2x = PIVOT1_X + L1 * Math.sin(solvedTh1);
    const p2y = PIVOT1_Y - L1 * Math.cos(solvedTh1);
    const solvedTh2 = Math.atan2(wx - p2x, -(wy - p2y));
    return { th1: solvedTh1, th2: solvedTh2, elbowSign: sign };
  }

  function pushDragSample(drag, nowMs) {
    drag.history.push({ t: nowMs, th1: theta1, th2: theta2 });
    while (drag.history.length > 24 && nowMs - drag.history[0].t > 110) {
      drag.history.shift();
    }
  }

  function estimateReleaseOmegas(drag, nowMs) {
    const hist = drag.history;
    if (hist.length < 2) return { w1: 0, w2: 0 };
    const latest = hist[hist.length - 1];
    // If finger paused still (> 85ms since last move), release cleanly from rest
    if (nowMs - latest.t > 85) return { w1: 0, w2: 0 };

    // Find anchor sample ~45-65ms ago to smooth out 1-frame pointerup micro-jitter
    let anchor = hist[0];
    for (let i = hist.length - 2; i >= 0; i--) {
      const age = nowMs - hist[i].t;
      anchor = hist[i];
      if (age >= 55) break;
    }
    const dtSec = (latest.t - anchor.t) * 0.001;
    if (dtSec < 0.008) return { w1: 0, w2: 0 };

    const d1 = wrapAngle(latest.th1 - anchor.th1);
    const d2 = wrapAngle(latest.th2 - anchor.th2);
    const w1 = clampOmega((d1 / dtSec) * 0.92);
    const w2 = drag.mode === 'arm1' ? clampOmega(omega2) : clampOmega((d2 / dtSec) * 0.95);
    return {
      w1: Math.abs(w1) < 0.25 ? 0 : w1,
      w2: Math.abs(w2) < 0.25 ? 0 : w2
    };
  }

  // --- Pointer & Keyboard Interaction ---
  stage.addEventListener('pointerdown', event => {
    if (backdrop && backdrop.isFraming()) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (activePointer) return;
    ensureAudioUnlocked();

    if (openingPoiseLocked) {
      clearTimeout(openingReleaseTimer);
      openingPoiseLocked = false;
    }

    const hit = pickPendulumPart(event.clientX, event.clientY, event.pointerType);
    const now = performance.now();
    if (hit) {
      event.preventDefault();
      hideToast();
      try { stage.setPointerCapture(event.pointerId); } catch {}
      const catchSpeed = Math.hypot(omega1, omega2);
      if (catchSpeed > 1.2) triggerCatchTick(catchSpeed);
      omega1 = 0;
      if (hit.mode === 'arm2') omega2 = 0;

      const curBend = Math.sin(theta2 - theta1);
      activePointer = {
        id: event.pointerId,
        isGrab: true,
        mode: hit.mode,
        grabR: hit.grabR,
        elbowSign: Math.abs(curBend) > 0.05 ? Math.sign(curBend) : 1,
        targetTh1: theta1,
        targetTh2: theta2,
        history: [{ t: now, th1: theta1, th2: theta2 }],
        moved: false,
        startX: event.clientX,
        startY: event.clientY,
        downAt: now
      };
      stage.classList.add('is-dragging');
      hideChrome();
      requestFrame();
    } else {
      activePointer = {
        id: event.pointerId,
        isGrab: false,
        moved: false,
        startX: event.clientX,
        startY: event.clientY,
        downAt: now
      };
    }
  });

  stage.addEventListener('pointermove', event => {
    if (backdrop && backdrop.isFraming()) return;
    if (event.pointerType === 'mouse' && !activePointer && event.clientY < 68) {
      wakeChrome(3200);
    }
    if (!activePointer || activePointer.id !== event.pointerId) return;

    const moveDist = Math.hypot(event.clientX - activePointer.startX, event.clientY - activePointer.startY);
    if (moveDist > 6) activePointer.moved = true;
    if (!activePointer.isGrab) return;

    const { ro, rd } = screenToRay(event.clientX, event.clientY);
    const now = performance.now();

    if (activePointer.mode === 'arm1') {
      const [wx, wy] = rayPlaneZ(ro, rd, Z_ARM1);
      const dx = wx - PIVOT1_X;
      const dy = wy - PIVOT1_Y;
      if (Math.hypot(dx, dy) > 0.04) {
        const rawAng = Math.atan2(dx, -dy);
        // If user grabbed the counterweight lobe (grabR < 0), invert direction so counterweight follows finger
        activePointer.targetTh1 = activePointer.grabR < 0 ? wrapAngle(rawAng + Math.PI) : rawAng;
      }
    } else {
      const [wx, wy] = rayPlaneZ(ro, rd, Z_ARM2);
      const ik = solveTwoLinkIK(wx, wy, activePointer.grabR, activePointer.elbowSign);
      activePointer.targetTh1 = ik.th1;
      activePointer.targetTh2 = ik.th2;
      activePointer.elbowSign = ik.elbowSign;
    }

    pushDragSample(activePointer, now);
    requestFrame();
  });

  function finishPointer(event, cancelled = false) {
    if (!activePointer || activePointer.id !== event.pointerId) return;
    const drag = activePointer;
    activePointer = null;

    if (drag.isGrab) {
      stage.classList.remove('is-dragging');
      const now = performance.now();
      pushDragSample(drag, now);
      if (!cancelled && drag.moved) {
        const rel = estimateReleaseOmegas(drag, now);
        omega1 = rel.w1;
        omega2 = rel.w2;
      } else {
        omega1 = 0;
        if (drag.mode === 'arm2') omega2 = 0;
      }
      scheduleAudioIdleSuspend();
      requestFrame();
    } else if (!cancelled && !drag.moved && performance.now() - drag.downAt < 360) {
      if (chrome.classList.contains('is-immersive')) {
        wakeChrome(3500);
      } else {
        hideChrome();
      }
    }
  }

  stage.addEventListener('pointerup', event => finishPointer(event, false));
  stage.addEventListener('pointercancel', event => finishPointer(event, true));

  // Capture-phase keyboard handler wakes chrome before Tab focus traversal & drives keyboard controls
  window.addEventListener('keydown', event => {
    if (backdrop && backdrop.isFraming()) return;
    if (event.key === 'Tab') {
      chrome.classList.remove('is-immersive');
      scheduleChromeHide(4500);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (dialog && dialog.open) return;

    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    const inControl = activeTag === 'BUTTON' || activeTag === 'SELECT' || activeTag === 'INPUT';

    if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
      event.preventDefault();
      wakeChrome();
      dialog.showModal();
      return;
    }
    if (event.key === 'Escape') {
      wakeChrome(3800);
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      event.preventDefault();
      soundBtn.click();
      return;
    }
    if ((event.key === ' ' && !inControl) || event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      restPendulum(true);
      return;
    }
    if (['1', '2', '3'].includes(event.key) || (event.key === 'Enter' && !inControl)) {
      event.preventDefault();
      hideChrome();
      const preset = event.key === 'Enter' ? -1 : Number(event.key) - 1;
      launchChaoticSpin(preset);
    }
  }, { capture: true });

  // --- WebGL 2 Studio 3-Layer CNC Metal & Black Walnut Raytracer (with Canvas 2D Fallback) ---
  const VERT_SRC = `#version 300 es
  const vec2 POS[3] = vec2[3](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  void main() {
    gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
  }`;

  const FRAG_SRC = `#version 300 es
  precision highp float;

  uniform vec2 uRes;
  uniform vec3 uCamPos;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamFwd;
  uniform float uTanHalfFov;
  uniform vec2 uArm1Trig; // (sin(th1), cos(th1))
  uniform vec2 uArm2Trig; // (sin(th2), cos(th2))
  uniform int uHasBg;
  uniform sampler2D uBgSharp;
  uniform sampler2D uBgBlur;
  uniform float uBgBlurAmt;
  uniform vec4 uBgUv;
  uniform vec4 uObjTrans;
  uniform vec3 uEnvAvg;
  uniform vec3 uEnvTop;
  uniform vec3 uEnvBot;

  out vec4 fragColor;

  const vec2 P1_XY = vec2(0.0, 0.68);
  const float L1_F = 0.62;
  const float L2_F = 0.52;
  const float Z_TOW = -0.155;
  const float Z_A2 = 0.115;
  const float Y_DECK = -0.620;
  const float Y_DESK = -0.820;

  const vec3 BASE_C = vec3(0.0, -0.708, -0.06);
  const vec3 BASE_H = vec3(0.82, 0.088, 0.44);

  const int MAT_SKY = 0;
  const int MAT_DESK = 1;
  const int MAT_FOOT = 2;
  const int MAT_WOOD = 3;
  const int MAT_TOWER = 4;
  const int MAT_ALU1 = 5;
  const int MAT_ALU2 = 6;
  const int MAT_BRASS = 7;
  const int MAT_CHROME = 8;
  const int MAT_RACE = 9;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i + vec3(0,0,0)), hash13(i + vec3(1,0,0)), f.x),
          mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x),
          mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float smin(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }

  vec2 rayAABB(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax) {
    vec3 safeD = vec3(
      abs(rd.x) < 1e-7 ? (rd.x < 0.0 ? -1e-7 : 1e-7) : rd.x,
      abs(rd.y) < 1e-7 ? (rd.y < 0.0 ? -1e-7 : 1e-7) : rd.y,
      abs(rd.z) < 1e-7 ? (rd.z < 0.0 ? -1e-7 : 1e-7) : rd.z
    );
    vec3 invD = 1.0 / safeD;
    vec3 t0s = (bmin - ro) * invD;
    vec3 t1s = (bmax - ro) * invD;
    vec3 tsmaller = min(t0s, t1s);
    vec3 tbigger = max(t0s, t1s);
    float tmin = max(max(tsmaller.x, tsmaller.y), max(tsmaller.z, 0.0));
    float tmax = min(min(tbigger.x, tbigger.y), tbigger.z);
    return vec2(tmin, tmax);
  }

  // Exact 45-degree CNC chamfered extrusion of a 2D SDF
  float extrudeChamfer(float dxy, float dz, float bevel) {
    return max(max(dxy, dz), (dxy + dz + bevel) * 0.70710678) - 0.0007;
  }

  float sdRoundBox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
  }

  float sdHex2D(vec2 p, float r) {
    const vec3 k = vec3(-0.8660254, 0.5, 0.57735027);
    p = abs(p);
    p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
    p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
    return length(p) * sign(p.y);
  }

  // --- Sub-Assembly 1A: Walnut Plinth + Four Elastomer Feet (Flush Tight AABB, 96-step grazing-proof) ---
  vec2 mapWoodPlinth(vec3 p) {
    float bestD = sdRoundBox(p - BASE_C, BASE_H, 0.026);
    float bestM = float(MAT_WOOD);

    vec3 fp = vec3(abs(p.x) - 0.65, p.y + 0.806, abs(p.z + 0.06) - 0.30);
    float dFoot = max(length(fp.xz) - 0.064, abs(fp.y) - 0.014) - 0.003;
    if (dFoot < bestD) { bestD = dFoot; bestM = float(MAT_FOOT); }

    return vec2(bestD, bestM);
  }

  // --- Sub-Assembly 1B: Turned Satin-Brass Escutcheon Plate + Four Corner Screws (Isolated Tight AABB) ---
  vec2 mapEscutcheon(vec3 p) {
    vec3 ep = p - vec3(0.0, Y_DECK + 0.007, Z_TOW);
    vec2 qPlate = abs(ep.xz) - vec2(0.148, 0.112) + 0.022;
    float dPlate2D = length(max(qPlate, 0.0)) + min(max(qPlate.x, qPlate.y), 0.0) - 0.022;
    float bestD = extrudeChamfer(dPlate2D, abs(ep.y) - 0.009, 0.004);
    float bestM = float(MAT_BRASS);

    vec3 sp = vec3(abs(ep.x) - 0.112, ep.y - 0.009, abs(ep.z) - 0.078);
    float dScrew = extrudeChamfer(length(sp.xz) - 0.013, abs(sp.y) - 0.0045, 0.002);
    if (dScrew < bestD) { bestD = dScrew; bestM = float(MAT_CHROME); }

    return vec2(bestD, bestM);
  }

  // --- Sub-Assembly 2: CNC Tapered Dark-Anodized Tower Stanchion (Rear Layer Z = -0.155) ---
  float sdTowerProfile2D(vec2 xy) {
    float ty = clamp((xy.y + 0.61) / 1.29, 0.0, 1.0);
    float halfW = mix(0.104, 0.054, smoothstep(0.0, 0.92, ty));
    float ySeg = xy.y - clamp(xy.y, -0.612, 0.68);
    float dPillar2D = length(vec2(max(abs(xy.x) - halfW + 0.018, 0.0), max(ySeg, 0.0))) +
      min(max(abs(xy.x) - halfW + 0.018, ySeg), 0.0) - 0.018;
    float dTopBoss = length(xy - P1_XY) - 0.072;
    return smin(dPillar2D, dTopBoss, 0.024);
  }

  vec2 mapTower(vec3 p) {
    float d2D = sdTowerProfile2D(p.xy);

    float dz = abs(p.z - Z_TOW) - 0.045;
    float dBody = extrudeChamfer(d2D, dz, 0.0085);

    // Recessed vertical CNC fuller pocket on front face of tower
    float dPocket2D = length(vec2(max(abs(p.x) - 0.015, 0.0), p.y - clamp(p.y, -0.44, 0.45))) - 0.009;
    float dPocketZ = -(p.z - (Z_TOW + 0.037));
    float dPocket = max(dPocket2D, dPocketZ);
    dBody = max(dBody, -dPocket);

    float bestD = dBody;
    float bestM = float(MAT_TOWER);

    // Rear precision steel spindle boss bridging Z_TOW + 0.045 forward to Pivot 1 (Z = -0.032)
    float rP1 = length(p.xy - P1_XY);
    float dSpindle = extrudeChamfer(rP1 - 0.048, abs(p.z - (-0.076)) - 0.042, 0.004);
    if (dSpindle < bestD) { bestD = dSpindle; bestM = float(MAT_CHROME); }

    return vec2(bestD, bestM);
  }

  // --- Sub-Assembly 3: Primary CNC Brushed Arm 1 (Local Space, Z = 0.000) + Pivot 1 Bearing ---
  float sdArm1Profile2D(vec2 p) {
    float t = clamp((p.y + 0.19) / 0.81, 0.0, 1.0);
    float halfW = mix(0.068, 0.046, smoothstep(0.0, 0.78, t));
    float dBeam = length(vec2(p.x, p.y - clamp(p.y, -0.19, L1_F))) - halfW;
    float dCW = length(p - vec2(0.0, -0.19)) - 0.090;
    float dP1Boss = length(p) - 0.078;
    float dP2Boss = length(p - vec2(0.0, L1_F)) - 0.062;
    float dOuter = smin(smin(dBeam, dCW, 0.028), min(dP1Boss, dP2Boss), 0.022);

    // Precision through-cut CNC weight-relief stadium window
    float dWindow = length(vec2(p.x, p.y - clamp(p.y, 0.155, 0.465))) - 0.020;
    return max(dOuter, -dWindow);
  }

  vec2 mapArm1Local(vec3 p) {
    float d2 = sdArm1Profile2D(p.xy);
    float dArm = extrudeChamfer(d2, abs(p.z) - 0.029, 0.0075);

    // Recessed lathe-turned circular counterweight pocket at (0, -0.19)
    float rCW = length(p.xy - vec2(0.0, -0.19));
    float dCWPocket = max(rCW - 0.052, 0.021 - abs(p.z));
    dArm = max(dArm, -dCWPocket);

    float bestD = dArm;
    float bestM = float(MAT_ALU1);

    // Pivot 1 Turned Satin-Brass Bearing Collar
    float r1 = length(p.xy);
    float dCollar1 = extrudeChamfer(r1 - 0.058, abs(p.z) - 0.041, 0.005);
    // Carve ball-bearing raceway step on front & back of brass collar
    float dRaceCut1 = max(abs(r1 - 0.036) - 0.0075, 0.035 - abs(p.z));
    dCollar1 = max(dCollar1, -dRaceCut1);
    if (dCollar1 < bestD) { bestD = dCollar1; bestM = float(MAT_BRASS); }

    // Dark shielded ball-bearing raceway seal ring
    float dSeal1 = max(abs(r1 - 0.036) - 0.0072, abs(p.z) - 0.0365);
    if (dSeal1 < bestD) { bestD = dSeal1; bestM = float(MAT_RACE); }

    // Polished Chrome Pivot 1 Center Cap Screw with recessed Hex Allen Socket
    float dCap1 = extrudeChamfer(r1 - 0.027, abs(p.z) - 0.047, 0.004);
    float dHex1 = max(sdHex2D(p.xy, 0.0115), 0.039 - p.z);
    dCap1 = max(dCap1, -dHex1);
    if (dCap1 < bestD) { bestD = dCap1; bestM = float(MAT_CHROME); }

    // Rear Satin-Brass Bearing Flange at Pivot 2 (p.y = L1_F)
    float r2 = length(p.xy - vec2(0.0, L1_F));
    float dFlange2 = extrudeChamfer(r2 - 0.046, abs(p.z) - 0.037, 0.0045);
    if (dFlange2 < bestD) { bestD = dFlange2; bestM = float(MAT_BRASS); }

    return vec2(bestD, bestM);
  }

  // --- Sub-Assembly 4: Secondary CNC Brushed Arm 2 (Local Space around Z = +0.115) + Pivot 2 Bearing ---
  float sdArm2Profile2D(vec2 p) {
    float t = clamp((p.y + 0.105) / 0.625, 0.0, 1.0);
    float halfW = mix(0.046, 0.036, smoothstep(0.0, 0.72, t));
    float dBeam = length(vec2(p.x, p.y - clamp(p.y, -0.105, L2_F))) - halfW;
    float dJointBoss = length(p) - 0.055;
    float dTipBoss = length(p - vec2(0.0, L2_F)) - 0.048;
    return smin(dBeam, min(dJointBoss, dTipBoss), 0.018);
  }

  vec2 mapArm2Local(vec3 p) {
    float d2 = sdArm2Profile2D(p.xy);
    float dArm = extrudeChamfer(d2, abs(p.z) - 0.025, 0.0068);

    // Recessed CNC spine fuller groove along y in [0.115, 0.395]
    float dFuller2D = length(vec2(p.x, p.y - clamp(p.y, 0.115, 0.395))) - 0.0125;
    float dFuller = max(dFuller2D, 0.019 - abs(p.z));
    dArm = max(dArm, -dFuller);

    float bestD = dArm;
    float bestM = float(MAT_ALU2);

    // Flush-inlaid Turned Satin-Brass Inertia Weight Medallion at Arm 2 Tip (0, L2_F)
    float rTip = length(p.xy - vec2(0.0, L2_F));
    float dTipBrass = extrudeChamfer(rTip - 0.025, abs(p.z) - 0.0272, 0.0032);
    if (dTipBrass < bestD) { bestD = dTipBrass; bestM = float(MAT_BRASS); }

    // Hardened Chrome Spacer Axle bridging Z gap between Arm 1 and Arm 2 (local z in [-0.082, -0.022])
    float rJ = length(p.xy);
    float dAxle = max(rJ - 0.025, abs(p.z + 0.052) - 0.032);
    if (dAxle < bestD) { bestD = dAxle; bestM = float(MAT_CHROME); }

    // Front Turned Satin-Brass Bearing Collar at Pivot 2
    float dCollar2 = extrudeChamfer(rJ - 0.045, abs(p.z - 0.002) - 0.033, 0.0045);
    float dRaceCut2 = max(abs(rJ - 0.028) - 0.0058, 0.030 - p.z);
    dCollar2 = max(dCollar2, -dRaceCut2);
    if (dCollar2 < bestD) { bestD = dCollar2; bestM = float(MAT_BRASS); }

    // Dark shielded ball-bearing raceway seal ring
    float dSeal2 = max(abs(rJ - 0.028) - 0.0055, abs(p.z - 0.029) - 0.003);
    if (dSeal2 < bestD) { bestD = dSeal2; bestM = float(MAT_RACE); }

    // Front Polished Chrome Cap Screw with recessed Hex Allen Socket
    float dCap2 = extrudeChamfer(rJ - 0.0205, abs(p.z - 0.003) - 0.038, 0.0035);
    float dHex2 = max(sdHex2D(p.xy, 0.009), 0.034 - p.z);
    dCap2 = max(dCap2, -dHex2);
    if (dCap2 < bestD) { bestD = dCap2; bestM = float(MAT_CHROME); }

    return vec2(bestD, bestM);
  }

  // Fast global shadow/AO distance field
  float mapShadowCasters(vec3 p, vec2 n1, vec2 u1, vec2 p2World, vec2 n2, vec2 u2) {
    float dPlinth = sdRoundBox(p - BASE_C, BASE_H, 0.026);

    float ty = clamp((p.y + 0.61) / 1.29, 0.0, 1.0);
    float hw = mix(0.104, 0.058, ty);
    float dTow = max(max(abs(p.x) - hw, abs(p.y - 0.04) - 0.68), abs(p.z - Z_TOW) - 0.046);

    vec2 q1 = vec2(dot(p.xy - P1_XY, n1), dot(p.xy - P1_XY, u1));
    float dA1 = max(sdArm1Profile2D(q1), abs(p.z) - 0.030);

    vec2 q2 = vec2(dot(p.xy - p2World, n2), dot(p.xy - p2World, u2));
    float dA2 = max(sdArm2Profile2D(q2), abs(p.z - Z_A2) - 0.026);
    float dAx = max(length(p.xy - p2World) - 0.032, abs(p.z - 0.058) - 0.085);

    return min(min(dPlinth, dTow), min(dA1, min(dA2, dAx)));
  }

  // Analytic multi-plane softbox area shadow for upper mechanism (zero beading, infinite reach, smooth penumbra)
  float calcUpperSoftShadow(vec3 hitP, vec3 lightDir, vec2 n1, vec2 u1, vec2 p2World, vec2 n2, vec2 u2, float softScale) {
    float sh = 1.0;
    float invLz = 1.0 / max(lightDir.z, 0.05);

    // 1. Tower Stanchion planes (front/mid/rear Z-slices so base & desk have zero seam gap)
    if (abs(hitP.z - Z_TOW) > 0.056 || hitP.y < Y_DECK + 0.005) {
      for (int s = -1; s <= 1; s++) {
        float zP = Z_TOW + float(s) * 0.032;
        float t = (zP - hitP.z) * invLz;
        if (t > 0.025) {
          vec2 q = hitP.xy + lightDir.xy * t;
          float d = sdTowerProfile2D(q);
          float pen = (0.006 + 0.054 * t) * softScale;
          sh = min(sh, smoothstep(-pen, pen, d));
        }
      }
    }

    // 2. Primary CNC Arm 1 + Pivot 1 Bearing Collar (at Z = 0.000, preserves CNC cutout window light!)
    if (abs(hitP.z) > 0.052 || hitP.y < Y_DECK + 0.005) {
      float t = (0.0 - hitP.z) * invLz;
      if (t > 0.025) {
        vec2 q = hitP.xy + lightDir.xy * t;
        vec2 qL1 = vec2(dot(q - P1_XY, n1), dot(q - P1_XY, u1));
        float d = min(sdArm1Profile2D(qL1), length(q - P1_XY) - 0.058);
        float pen = (0.005 + 0.054 * t) * softScale;
        sh = min(sh, smoothstep(-pen, pen, d));
      }
    }

    // 3. Pivot 2 Axle Spacer bridging Z = 0.035..0.090
    if (hitP.z < 0.034) {
      float t = (0.060 - hitP.z) * invLz;
      if (t > 0.015) {
        vec2 q = hitP.xy + lightDir.xy * t;
        float d = length(q - p2World) - 0.028;
        float pen = (0.004 + 0.048 * t) * softScale;
        sh = min(sh, smoothstep(-pen, pen, d));
      }
    }

    // 4. Secondary CNC Arm 2 + Pivot 2 Bearing Collar (at Z = +0.115)
    if (abs(hitP.z - Z_A2) > 0.048 || hitP.y < Y_DECK + 0.005) {
      float t = (Z_A2 - hitP.z) * invLz;
      if (t > 0.025) {
        vec2 q = hitP.xy + lightDir.xy * t;
        vec2 qL2 = vec2(dot(q - p2World, n2), dot(q - p2World, u2));
        float d = min(sdArm2Profile2D(qL2), length(q - p2World) - 0.046);
        float pen = (0.005 + 0.054 * t) * softScale;
        sh = min(sh, smoothstep(-pen, pen, d));
      }
    }

    return sh;
  }

  float calcAO(vec3 pos, vec3 nor, vec2 n1, vec2 u1, vec2 p2World, vec2 n2, vec2 u2) {
    float occ = 0.0;
    float sca = 1.0;
    for (int i = 1; i <= 3; i++) {
      float h = 0.018 * float(i);
      float d = mapShadowCasters(pos + h * nor, n1, u1, p2World, n2, u2);
      occ += (h - d) * sca;
      sca *= 0.65;
    }
    return clamp(1.0 - 3.2 * occ, 0.22, 1.0);
  }

  vec3 sampleRealBg(vec2 suv, float extraBlur) {
    vec2 iuv = clamp(suv * uBgUv.xy + uBgUv.zw, 0.001, 0.999);
    vec3 s = texture(uBgSharp, iuv).rgb;
    vec3 b = texture(uBgBlur, iuv).rgb;
    return mix(s, b, clamp(uBgBlurAmt + extraBlur, 0.0, 1.0));
  }

  vec3 studioEnv(vec3 d) {
    float y = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 sky = mix(vec3(0.15, 0.14, 0.135), vec3(0.56, 0.555, 0.54), smoothstep(0.28, 0.78, y));

    vec3 softboxLights = vec3(0.0);
    // Overhead diffused studio softbox
    vec3 topDir = normalize(vec3(-0.18, 0.92, 0.34));
    float topBox = smoothstep(0.76, 0.93, dot(d, topDir));
    softboxLights += vec3(1.55, 1.51, 1.44) * topBox;

    // Front-left key softbox strip (lights bevels & brushed faces)
    vec3 keyDir = normalize(vec3(-0.56, 0.42, 0.71));
    float keyBox = smoothstep(0.80, 0.95, dot(d, keyDir));
    softboxLights += vec3(1.32, 1.29, 1.24) * keyBox;

    // Cool subtle right rim light
    vec3 rimDir = normalize(vec3(0.76, 0.35, 0.54));
    float rimBox = smoothstep(0.84, 0.97, dot(d, rimDir));
    softboxLights += vec3(0.88, 0.93, 1.02) * rimBox;

    if (uHasBg == 1) {
      float rx = dot(d, uCamRight);
      float ry = dot(d, uCamUp);
      vec2 ruv = clamp(vec2(0.5 + 0.44 * rx, 0.5 + 0.44 * ry), 0.02, 0.98);
      vec2 envUv = clamp(ruv * uBgUv.xy + uBgUv.zw, 0.002, 0.998);
      vec3 photoSrgb = texture(uBgBlur, envUv).rgb;
      vec3 photoLin = pow(max(photoSrgb, vec3(0.0)), vec3(2.2)) * 1.18;
      vec3 neutralSilver = mix(vec3(0.30, 0.31, 0.33), vec3(0.52, 0.54, 0.57), clamp(d.y * 0.5 + 0.5, 0.0, 1.0));
      return mix(photoLin, neutralSilver, 0.34) + softboxLights * 0.44;
    }

    vec3 col = sky + softboxLights;

    // Studio black negative-fill flags on left/right horizon for high-contrast metal definition
    float negFlag = smoothstep(0.55, 0.88, abs(d.x)) * (1.0 - abs(d.y));
    col *= (1.0 - 0.58 * negFlag);

    // Warm walnut table bounce from below
    float warmBounce = smoothstep(0.05, -0.55, d.y);
    col = mix(col, vec3(0.24, 0.17, 0.12), warmBounce * 0.52);

    return col;
  }

  vec3 shadeWalnut(vec3 p, vec3 n, vec3 v, float shadow, float ao) {
    // Natural quarter-sawn & crown cathedral grain of oiled American Black Walnut along X plank axis
    vec3 wp = vec3(p.x * 1.35 + 0.4, p.y * 24.0, (p.z + 0.06) * 9.2);
    float bend = (p.z + 0.08) * (p.z + 0.08) * 2.2 + vnoise3(vec3(p.x * 1.6, p.y * 8.0, p.z * 4.5)) * 0.72 + vnoise3(wp * 2.6) * 0.20;
    float ring = sin((wp.z * 1.55 + wp.y * 0.62 + bend * 2.8) * 3.14159);
    float grain = smoothstep(-0.85, 0.85, ring);
    float fiber = vnoise3(vec3(p.x * 18.0, p.y * 140.0, p.z * 130.0));
    float pore = smoothstep(0.68, 0.88, vnoise3(vec3(p.x * 26.0, p.y * 190.0, p.z * 180.0)));

    vec3 darkHeart = vec3(0.080, 0.048, 0.031);
    vec3 warmSap = vec3(0.156, 0.098, 0.061);
    vec3 albedo = mix(darkHeart, warmSap, grain * 0.68 + fiber * 0.22) * (1.0 - pore * 0.20);

    vec3 keyL = normalize(vec3(-0.34, 0.78, 0.52));
    float ndl = max(0.0, dot(n, keyL));
    vec3 h = normalize(keyL + v);
    float spec = pow(max(0.0, dot(n, h)), 42.0) * 0.22;

    float amb = 0.44 + 0.24 * max(0.0, n.y);
    vec3 envAmbient = uHasBg == 1 ? mix(vec3(1.0), clamp(uEnvAvg * 1.55, 0.72, 1.32), 0.26) : vec3(1.0);
    return (albedo * (amb * ao + ndl * 0.82 * shadow) * envAmbient + vec3(1.0, 0.96, 0.90) * spec * shadow);
  }

  vec3 acesTonemap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  void main() {
    float objScale = max(0.25, uObjTrans.z);
    vec2 objFrag = (gl_FragCoord.xy - (vec2(0.5) + uObjTrans.xy) * uRes) / objScale + 0.5 * uRes;
    vec2 uv = (objFrag - 0.5 * uRes) / uRes.y;
    vec3 ro = uCamPos;
    vec3 rd = normalize(uCamFwd + (uv.x * 2.0 * uTanHalfFov) * uCamRight + (uv.y * 2.0 * uTanHalfFov) * uCamUp);

    vec2 u1 = vec2(uArm1Trig.x, -uArm1Trig.y);
    vec2 n1 = vec2(uArm1Trig.y, uArm1Trig.x);
    vec2 p2World = P1_XY + L1_F * u1;
    vec2 u2 = vec2(uArm2Trig.x, -uArm2Trig.y);
    vec2 n2 = vec2(uArm2Trig.y, uArm2Trig.x);

    float bestT = 1e9;
    int bestMat = MAT_SKY;
    vec3 bestN = vec3(0.0, 1.0, 0.0);
    vec3 bestLocalP = vec3(0.0);
    vec3 bestLocalN = vec3(0.0, 0.0, 1.0);

    // 1. Studio Desk Plane
    if (rd.y < -1e-5) {
      float td = (Y_DESK - ro.y) / rd.y;
      if (td > 0.05 && td < 24.0) {
        bestT = td;
        bestMat = MAT_DESK;
        bestN = vec3(0.0, 1.0, 0.0);
      }
    }

    // 2A. Walnut Plinth + Elastomer Feet (Flush Tight AABB at Y_DECK = -0.620, 96-step grazing-proof)
    {
      vec2 tb = rayAABB(ro, rd, vec3(-0.826, -0.824, -0.506), vec3(0.826, -0.6194, 0.386));
      if (tb.x < tb.y && tb.x < bestT) {
        float t = max(0.05, tb.x);
        float limit = min(tb.y, bestT);
        for (int i = 0; i < 96; i++) {
          if (t > limit) break;
          vec2 m = mapWoodPlinth(ro + rd * t);
          if (m.x < 0.00055) {
            bestT = t;
            bestMat = int(m.y + 0.5);
            vec3 hp = ro + rd * t;
            const vec2 e = vec2(1.0, -1.0) * 0.0008;
            bestN = normalize(
              e.xyy * mapWoodPlinth(hp + e.xyy).x +
              e.yyx * mapWoodPlinth(hp + e.yyx).x +
              e.yxy * mapWoodPlinth(hp + e.yxy).x +
              e.xxx * mapWoodPlinth(hp + e.xxx).x
            );
            bestLocalP = hp;
            break;
          }
          t += max(0.00075, m.x * 0.90);
        }
      }
    }

    // 2B. Brass Mounting Escutcheon Plate + Corner Screws (Isolated Tight AABB on Walnut Deck)
    {
      vec2 tb = rayAABB(ro, rd, vec3(-0.160, -0.622, -0.278), vec3(0.160, -0.588, -0.032));
      if (tb.x < tb.y && tb.x < bestT) {
        float t = max(0.05, tb.x);
        float limit = min(tb.y, bestT);
        for (int i = 0; i < 36; i++) {
          if (t > limit) break;
          vec2 m = mapEscutcheon(ro + rd * t);
          if (m.x < 0.00050) {
            bestT = t;
            bestMat = int(m.y + 0.5);
            vec3 hp = ro + rd * t;
            const vec2 e = vec2(1.0, -1.0) * 0.0007;
            bestN = normalize(
              e.xyy * mapEscutcheon(hp + e.xyy).x +
              e.yyx * mapEscutcheon(hp + e.yyx).x +
              e.yxy * mapEscutcheon(hp + e.yxy).x +
              e.xxx * mapEscutcheon(hp + e.xxx).x
            );
            bestLocalP = hp;
            break;
          }
          t += max(0.0008, m.x * 0.88);
        }
      }
    }

    // 3. Rear Dark-Anodized CNC Tower Stanchion (Tight AABB)
    {
      vec2 tb = rayAABB(ro, rd, vec3(-0.125, -0.620, -0.212), vec3(0.125, 0.768, -0.028));
      if (tb.x < tb.y && tb.x < bestT) {
        float t = max(0.05, tb.x);
        float limit = min(tb.y, bestT);
        for (int i = 0; i < 38; i++) {
          if (t > limit) break;
          vec2 m = mapTower(ro + rd * t);
          if (m.x < 0.0006) {
            bestT = t;
            bestMat = int(m.y + 0.5);
            vec3 hp = ro + rd * t;
            const vec2 e = vec2(1.0, -1.0) * 0.0008;
            bestN = normalize(
              e.xyy * mapTower(hp + e.xyy).x +
              e.yyx * mapTower(hp + e.yyx).x +
              e.yxy * mapTower(hp + e.yxy).x +
              e.xxx * mapTower(hp + e.xxx).x
            );
            bestLocalP = hp;
            bestLocalN = bestN;
            break;
          }
          t += max(0.0010, m.x * 0.86);
        }
      }
    }

    // 4. Middle Layer: Primary CNC Arm 1 + Pivot 1 Bearing (Tight Rotated OBB)
    {
      vec3 roL = vec3(dot(ro.xy - P1_XY, n1), dot(ro.xy - P1_XY, u1), ro.z);
      vec3 rdL = vec3(dot(rd.xy, n1), dot(rd.xy, u1), rd.z);
      vec2 tb = rayAABB(roL, rdL, vec3(-0.102, -0.295, -0.055), vec3(0.102, 0.695, 0.055));
      if (tb.x < tb.y && tb.x < bestT) {
        float t = max(0.05, tb.x);
        float limit = min(tb.y, bestT);
        for (int i = 0; i < 42; i++) {
          if (t > limit) break;
          vec3 pL = roL + rdL * t;
          vec2 m = mapArm1Local(pL);
          if (m.x < 0.00055) {
            bestT = t;
            bestMat = int(m.y + 0.5);
            const vec2 e = vec2(1.0, -1.0) * 0.0007;
            vec3 nL = normalize(
              e.xyy * mapArm1Local(pL + e.xyy).x +
              e.yyx * mapArm1Local(pL + e.yyx).x +
              e.yxy * mapArm1Local(pL + e.yxy).x +
              e.xxx * mapArm1Local(pL + e.xxx).x
            );
            bestLocalP = pL;
            bestLocalN = nL;
            bestN = normalize(vec3(nL.x * n1 + nL.y * u1, nL.z));
            break;
          }
          t += max(0.0009, m.x * 0.85);
        }
      }
    }

    // 5. Front Layer: Secondary CNC Arm 2 + Pivot 2 Bearing & Axle Spacer (Tight Rotated OBB)
    {
      vec3 roL = vec3(dot(ro.xy - p2World, n2), dot(ro.xy - p2World, u2), ro.z - Z_A2);
      vec3 rdL = vec3(dot(rd.xy, n2), dot(rd.xy, u2), rd.z);
      vec2 tb = rayAABB(roL, rdL, vec3(-0.068, -0.165, -0.090), vec3(0.068, 0.582, 0.048));
      if (tb.x < tb.y && tb.x < bestT) {
        float t = max(0.05, tb.x);
        float limit = min(tb.y, bestT);
        for (int i = 0; i < 42; i++) {
          if (t > limit) break;
          vec3 pL = roL + rdL * t;
          vec2 m = mapArm2Local(pL);
          if (m.x < 0.00050) {
            bestT = t;
            bestMat = int(m.y + 0.5);
            const vec2 e = vec2(1.0, -1.0) * 0.00065;
            vec3 nL = normalize(
              e.xyy * mapArm2Local(pL + e.xyy).x +
              e.yyx * mapArm2Local(pL + e.yyx).x +
              e.yxy * mapArm2Local(pL + e.yxy).x +
              e.xxx * mapArm2Local(pL + e.xxx).x
            );
            bestLocalP = pL;
            bestLocalN = nL;
            bestN = normalize(vec3(nL.x * n2 + nL.y * u2, nL.z));
            break;
          }
          t += max(0.00085, m.x * 0.85);
        }
      }
    }

    // --- Studio Shading, Anisotropic Brushed Metals, Soft Shadows & Reflections ---
    vec2 screenNorm = (gl_FragCoord.xy / uRes) - vec2(0.5, 0.53);
    float vig = clamp(length(screenNorm * vec2(0.95, 1.05)), 0.0, 1.0);
    vec3 sweepCol = mix(vec3(0.595, 0.568, 0.526), vec3(0.355, 0.336, 0.312), smoothstep(0.05, 0.92, vig));

    vec3 col = sweepCol;
    vec3 keyL = normalize(vec3(-0.34, 0.78, 0.52));
    vec3 viewV = -rd;
    float deskOcc = 1.0;

    if (bestMat == MAT_DESK) {
      vec3 hitP = ro + rd * bestT;
      // Continuous softbox shadow of upper tower & rotating arms (zero beading, zero range cutoff)
      float shUpper = calcUpperSoftShadow(hitP, keyL, n1, u1, p2World, n2, u2, 1.38);

      // Analytic 2D rounded-box contact AO directly under walnut plinth + 4 elastomer feet
      vec2 qContact = abs(hitP.xz - BASE_C.xz) - (BASE_H.xz - 0.026);
      float dContact = length(max(qContact, 0.0)) + min(max(qContact.x, qContact.y), 0.0) - 0.026;
      float underAO = mix(0.28, 1.0, smoothstep(-0.04, 0.13, dContact));

      float dFeet2D = length(vec2(abs(hitP.x) - 0.65, abs(hitP.z + 0.06) - 0.30)) - 0.064;
      float feetAO = mix(0.58, 1.0, smoothstep(-0.02, 0.065, dFeet2D));

      // Smooth large-softbox diffused cast shadow of walnut plinth (eliminates sharp point-light rectangle edge)
      vec2 plinthShift = BASE_C.xz - keyL.xz * (0.115 / keyL.y);
      vec2 qCast = abs(hitP.xz - plinthShift) - (BASE_H.xz - 0.026);
      float dCast = length(max(qCast, 0.0)) + min(max(qCast.x, qCast.y), 0.0) - 0.026;
      float plinthSoftSh = mix(0.68, 1.0, smoothstep(-0.14, 0.36, dCast));

      float occ = min(underAO * feetAO, plinthSoftSh) * (0.76 + 0.24 * shUpper);
      float grain = (hash12(floor(hitP.xz * 250.0)) - 0.5) * 0.008;
      float fade = smoothstep(2.1, 6.6, length(hitP.xz));
      deskOcc = mix(occ, 1.0, fade);
      col = mix((sweepCol + grain) * occ, sweepCol, fade);
    } else if (bestMat != MAT_SKY) {
      vec3 hitP = ro + rd * bestT;
      float sh = calcUpperSoftShadow(hitP + bestN * 0.003, keyL, n1, u1, p2World, n2, u2, 1.0);
      float ao = calcAO(hitP, bestN, n1, u1, p2World, n2, u2);

      if (bestMat == MAT_FOOT) {
        float ndl = max(0.0, dot(bestN, keyL));
        col = vec3(0.036, 0.035, 0.034) * (0.4 + 0.75 * ndl * sh) * ao;
      } else if (bestMat == MAT_WOOD) {
        vec3 woodCol = shadeWalnut(hitP, bestN, viewV, sh, ao);
        float ndv = max(0.0, dot(bestN, viewV));
        float clearFres = 0.035 + 0.18 * pow(1.0 - ndv, 5.0);
        vec3 reflCol = studioEnv(reflect(rd, bestN));
        col = mix(woodCol, reflCol * 0.55 * (0.55 + 0.45 * sh), clearFres * smoothstep(-0.1, 0.75, bestN.y));
      } else if (bestMat == MAT_RACE) {
        float ndl = max(0.0, dot(bestN, keyL));
        col = vec3(0.055, 0.058, 0.062) * (0.45 + 0.7 * ndl * sh) * ao;
      } else if (bestMat == MAT_TOWER) {
        // Bead-blasted dark satin-anodized titanium gunmetal tower
        float isChamfer = 1.0 - smoothstep(0.86, 0.97, abs(bestLocalN.z));
        vec3 baseMetal = vec3(0.118, 0.124, 0.134);
        float micro = (hash12(floor(bestLocalP.xy * 520.0)) - 0.5) * 0.012;
        vec3 refl = studioEnv(reflect(rd, bestN));
        float ndl = max(0.0, dot(bestN, keyL));
        vec3 hVec = normalize(keyL + viewV);
        float spec = pow(max(0.0, dot(bestN, hVec)), mix(24.0, 72.0, isChamfer)) * mix(0.28, 0.75, isChamfer);
        vec3 roomTint = uHasBg == 1 ? mix(vec3(1.0), clamp(uEnvAvg * 1.55, 0.75, 1.30), 0.25) : vec3(1.0);
        col = (baseMetal + micro) * roomTint * (0.48 * ao + 0.75 * ndl * sh) + refl * mix(0.18, 0.36, isChamfer) * ao + vec3(0.95, 0.97, 1.0) * spec * (0.35 + 0.65 * sh);
      } else if (bestMat == MAT_ALU1 || bestMat == MAT_ALU2) {
        // Aerospace CNC Brushed Titanium-Silver Aluminum with 45-deg diamond-cut polished chamfer bevels
        vec2 armU = bestMat == MAT_ALU1 ? u1 : u2;
        vec2 armN = bestMat == MAT_ALU1 ? n1 : n2;
        float faceFlat = smoothstep(0.88, 0.98, abs(bestLocalN.z));
        float isChamfer = 1.0 - faceFlat;

        // Longitudinal fine brushed grain on beam, radial lathe brushing inside Arm 1 counterweight pocket
        bool inCWPocket = (bestMat == MAT_ALU1) && (length(bestLocalP.xy - vec2(0.0, -0.19)) < 0.053) && (abs(bestLocalP.z) < 0.024);
        float grainCoord = inCWPocket
          ? length(bestLocalP.xy - vec2(0.0, -0.19)) * 680.0
          : bestLocalP.x * 640.0;
        float brushNoise = (sin(grainCoord) * 0.5 + sin(grainCoord * 2.7 + 1.3) * 0.3 + (hash12(vec2(floor(grainCoord * 1.4), floor(bestLocalP.y * 80.0))) - 0.5) * 0.5) * 0.028 * faceFlat;

        vec3 tangWorld;
        if (inCWPocket) {
          vec2 d = bestLocalP.xy - vec2(0.0, -0.19);
          vec2 rt = length(d) > 1e-4 ? normalize(vec2(-d.y, d.x)) : vec2(1.0, 0.0);
          tangWorld = normalize(vec3(rt.x * armN + rt.y * armU, 0.0));
        } else {
          tangWorld = normalize(vec3(armU, 0.0));
        }

        // Perturb reflection vector slightly across the brushing grooves for realistic anisotropic satin spread
        vec3 crossDir = normalize(cross(bestN, tangWorld));
        vec3 nPerturbed = normalize(bestN + crossDir * (brushNoise * 1.9));
        vec3 reflDir = reflect(rd, mix(bestN, nPerturbed, faceFlat));
        vec3 envCol = studioEnv(reflDir);

        // If Arm 1 is looking forward toward Arm 2, tint reflection slightly when Arm 2 passes right in front
        if (bestMat == MAT_ALU1 && reflDir.z > 0.15) {
          float tA2 = (Z_A2 - hitP.z) / reflDir.z;
          vec3 pAtA2 = hitP + reflDir * tA2;
          vec2 q2 = vec2(dot(pAtA2.xy - p2World, n2), dot(pAtA2.xy - p2World, u2));
          float dA2 = sdArm2Profile2D(q2);
          float occ2 = 1.0 - smoothstep(-0.01, 0.035, dA2);
          vec3 occTint = uHasBg == 1 ? vec3(0.42, 0.43, 0.45) * mix(vec3(1.0), clamp(uEnvAvg * 1.55, 0.75, 1.30), 0.32) : vec3(0.42, 0.43, 0.45);
          envCol = mix(envCol, occTint, occ2 * 0.55);
        }

        // Anisotropic Ward-like specular band + diamond-cut chamfer softbox glint
        vec3 hVec = normalize(keyL + viewV);
        float tDotH = dot(tangWorld, hVec);
        float aniso = sqrt(max(0.0, 1.0 - tDotH * tDotH));
        float anisoSpec = pow(aniso, 18.0) * max(0.0, dot(bestN, keyL)) * 0.48 * faceFlat;
        float chamferGlint = pow(max(0.0, dot(reflect(rd, bestN), keyL)), 68.0) * (0.35 + 0.85 * isChamfer);

        float ndv = max(0.0, dot(bestN, viewV));
        vec3 f0 = vec3(0.76, 0.775, 0.795) + brushNoise;
        vec3 fres = f0 + (1.0 - f0) * pow(1.0 - ndv, 5.0);

        float shadowFactor = 0.54 + 0.46 * sh;
        col = envCol * fres * ao * shadowFactor +
          vec3(0.96, 0.97, 0.99) * anisoSpec * (0.4 + 0.6 * sh) +
          vec3(1.0, 0.99, 0.96) * chamferGlint * (0.45 + 0.55 * sh);
      } else if (bestMat == MAT_BRASS) {
        // Turned Satin-Brass Collars, Escutcheon & Inertia Medallion (Sunburst Radial Lathe Sheen)
        vec2 radP = bestLocalP.xy;
        if (abs(bestLocalP.y - L1_F) < 0.12) radP = bestLocalP.xy - vec2(0.0, L1_F);
        else if (abs(bestLocalP.y - L2_F) < 0.10 && hitP.z > 0.06) radP = bestLocalP.xy - vec2(0.0, L2_F);

        float rLen = length(radP);
        vec2 rt = rLen > 1e-4 ? vec2(-radP.y, radP.x) / rLen : vec2(1.0, 0.0);
        vec3 latheTang = normalize(vec3(rt, 0.001));
        float ringGrain = sin(rLen * 920.0) * 0.018;

        float ndv = max(0.0, dot(bestN, viewV));
        vec3 f0 = vec3(0.91, 0.73, 0.36) + ringGrain;
        vec3 fres = f0 + (1.0 - f0) * pow(1.0 - ndv, 5.0);

        vec3 reflCol = studioEnv(reflect(rd, bestN));
        vec3 hVec = normalize(keyL + viewV);
        float tDotH = dot(latheTang, hVec);
        float sunAniso = pow(sqrt(max(0.0, 1.0 - tDotH * tDotH)), 14.0) * max(0.0, dot(bestN, keyL)) * 0.52;
        float glint = pow(max(0.0, dot(reflect(rd, bestN), keyL)), 64.0) * 0.55;

        col = reflCol * fres * ao * (0.55 + 0.45 * sh) +
          vec3(1.0, 0.88, 0.58) * (sunAniso + glint) * (0.4 + 0.6 * sh);
      } else {
        // MAT_CHROME: Mirror-polished stainless cap screws (with recessed hex Allen socket) & axle spacer
        float ndv = max(0.0, dot(bestN, viewV));
        vec3 f0 = vec3(0.80, 0.81, 0.83);
        vec3 fres = f0 + (1.0 - f0) * pow(1.0 - ndv, 5.0);
        vec3 reflDir = reflect(rd, bestN);
        vec3 reflCol = studioEnv(reflDir);
        float glint = pow(max(0.0, dot(reflDir, keyL)), 84.0) * 0.65;
        col = reflCol * fres * ao * (0.55 + 0.45 * sh) + vec3(1.0, 0.99, 0.96) * glint * (0.4 + 0.6 * sh);
      }
    }

    vec3 finalSrgb;
    if (uHasBg == 1) {
      // Bypass ACES tonemapping + gamma on real background photo so imported colors never look washed out!
      vec2 screenUV = gl_FragCoord.xy / uRes;
      if (bestMat == MAT_SKY) {
        finalSrgb = sampleRealBg(screenUV, 0.0);
      } else if (bestMat == MAT_DESK) {
        vec3 realBg = sampleRealBg(screenUV, 0.0);
        finalSrgb = realBg * mix(1.0, deskOcc, 0.94);
      } else {
        finalSrgb = pow(acesTonemap(col * 1.05), vec3(1.0 / 2.2));
      }
    } else {
      // ACES Filmic Tone Mapping + sRGB Gamma + Triangular-PDF (TPDF) Dither (zero concentric banding)
      finalSrgb = pow(acesTonemap(col * 1.05), vec3(1.0 / 2.2));
    }
    float dither = (hash12(gl_FragCoord.xy) - hash12(gl_FragCoord.xy + vec2(17.3, 29.7))) / 255.0;
    fragColor = vec4(clamp(finalSrgb + dither, 0.0, 1.0), 1.0);
  }`;

  let gl = null;
  let glProg = null;
  let glVao = null;
  let glUniforms = null;
  let ctx2d = null;

  function compileShader(context, type, src) {
    const sh = context.createShader(type);
    context.shaderSource(sh, src);
    context.compileShader(sh);
    if (!context.getShaderParameter(sh, context.COMPILE_STATUS)) {
      context.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function initRenderer() {
    try {
      gl = stage.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
      });
    } catch {
      gl = null;
    }

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          glProg = prog;
          glVao = gl.createVertexArray();
          glUniforms = {
            uRes: gl.getUniformLocation(prog, 'uRes'),
            uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
            uCamRight: gl.getUniformLocation(prog, 'uCamRight'),
            uCamUp: gl.getUniformLocation(prog, 'uCamUp'),
            uCamFwd: gl.getUniformLocation(prog, 'uCamFwd'),
            uTanHalfFov: gl.getUniformLocation(prog, 'uTanHalfFov'),
            uArm1Trig: gl.getUniformLocation(prog, 'uArm1Trig'),
            uArm2Trig: gl.getUniformLocation(prog, 'uArm2Trig'),
            uHasBg: gl.getUniformLocation(prog, 'uHasBg'),
            uBgSharp: gl.getUniformLocation(prog, 'uBgSharp'),
            uBgBlur: gl.getUniformLocation(prog, 'uBgBlur'),
            uBgBlurAmt: gl.getUniformLocation(prog, 'uBgBlurAmt'),
            uBgUv: gl.getUniformLocation(prog, 'uBgUv'),
            uObjTrans: gl.getUniformLocation(prog, 'uObjTrans'),
            uEnvAvg: gl.getUniformLocation(prog, 'uEnvAvg'),
            uEnvTop: gl.getUniformLocation(prog, 'uEnvTop'),
            uEnvBot: gl.getUniformLocation(prog, 'uEnvBot')
          };
          return;
        }
        gl.deleteProgram(prog);
      }
      gl = null;
    }
    ctx2d = stage.getContext('2d');
  }

  stage.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });
  stage.addEventListener('webglcontextrestored', () => {
    initRenderer();
    resizeStage();
    requestFrame();
  });

  function resizeStage() {
    viewWidth = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
    viewHeight = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 800);
    const rawDpr = __isSwGL() ? Math.min(1, 960 / Math.max(1, viewWidth, viewHeight)) : Math.min(window.devicePixelRatio || 1, 2);
    // Strict <= 8.0 MP budget (well below 16.7 MP R186 limit)
    const maxScale = Math.sqrt(8_000_000 / (viewWidth * viewHeight));
    pixelRatio = Math.min(rawDpr, maxScale);
    const pw = Math.max(1, Math.round(viewWidth * pixelRatio));
    const ph = Math.max(1, Math.round(viewHeight * pixelRatio));
    if (stage.width !== pw || stage.height !== ph) {
      stage.width = pw;
      stage.height = ph;
    }
    updateCamera();
  }

  function renderWebGL() {
    gl.viewport(0, 0, stage.width, stage.height);
    gl.useProgram(glProg);
    gl.bindVertexArray(glVao);
    gl.uniform2f(glUniforms.uRes, stage.width, stage.height);
    gl.uniform3fv(glUniforms.uCamPos, camState.pos);
    gl.uniform3fv(glUniforms.uCamRight, camState.right);
    gl.uniform3fv(glUniforms.uCamUp, camState.up);
    gl.uniform3fv(glUniforms.uCamFwd, camState.fwd);
    gl.uniform1f(glUniforms.uTanHalfFov, camState.tanHalfFov);
    gl.uniform2f(glUniforms.uArm1Trig, Math.sin(theta1), Math.cos(theta1));
    gl.uniform2f(glUniforms.uArm2Trig, Math.sin(theta2), Math.cos(theta2));
    if (backdrop) {
      backdrop.bindWebGLTextures(gl, 0, 1);
      const bu = backdrop.getWebGLUniforms(viewWidth, viewHeight);
      gl.uniform1i(glUniforms.uHasBg, bu.active);
      gl.uniform1i(glUniforms.uBgSharp, 0);
      gl.uniform1i(glUniforms.uBgBlur, 1);
      gl.uniform1f(glUniforms.uBgBlurAmt, bu.blur);
      gl.uniform4fv(glUniforms.uBgUv, bu.uvTrans);
      gl.uniform4fv(glUniforms.uObjTrans, bu.objTrans);
      gl.uniform3fv(glUniforms.uEnvAvg, bu.envAvg);
      gl.uniform3fv(glUniforms.uEnvTop, bu.envTop);
      gl.uniform3fv(glUniforms.uEnvBot, bu.envBot);
    } else {
      gl.uniform1i(glUniforms.uHasBg, 0);
      gl.uniform4f(glUniforms.uObjTrans, 0, 0, 1, 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function drawBearingCollar2D(c, x, y, rOuter, rInner) {
    const g = c.createLinearGradient(x - rOuter, y - rOuter, x + rOuter, y + rOuter);
    g.addColorStop(0, '#f3d285');
    g.addColorStop(0.5, '#b88938');
    g.addColorStop(1, '#e8c26b');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, rOuter, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(34, 36, 38, 0.72)';
    c.lineWidth = Math.max(1.2, rOuter * 0.14);
    c.beginPath();
    c.arc(x, y, (rOuter + rInner) * 0.52, 0, Math.PI * 2);
    c.stroke();

    const cap = c.createLinearGradient(x - rInner, y - rInner, x + rInner, y + rInner);
    cap.addColorStop(0, '#f8fafc');
    cap.addColorStop(0.55, '#9ea5ae');
    cap.addColorStop(1, '#dfe4ea');
    c.fillStyle = cap;
    c.beginPath();
    c.arc(x, y, rInner, 0, Math.PI * 2);
    c.fill();
  }

  function renderCanvas2DFallback() {
    if (!ctx2d) return;
    const c = ctx2d;
    c.save();
    c.scale(pixelRatio, pixelRatio);

    const hasRealBg = Boolean(backdrop && backdrop.draw2DBackground(c, viewWidth, viewHeight, false));
    if (!hasRealBg) {
      const bgGrad = c.createRadialGradient(
        viewWidth * 0.48, viewHeight * 0.44, viewHeight * 0.06,
        viewWidth * 0.5, viewHeight * 0.5, Math.max(viewWidth, viewHeight) * 0.76
      );
      bgGrad.addColorStop(0, '#dad4ca');
      bgGrad.addColorStop(1, '#a39d93');
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, viewWidth, viewHeight);
    } else {
      const pose = backdrop.getPose();
      c.translate(viewWidth * (0.5 + pose.objX), viewHeight * (0.5 + pose.objY));
      c.scale(pose.objScale, pose.objScale);
      c.translate(-viewWidth * 0.5, -viewHeight * 0.5);
    }

    const jp = jointPositions();

    // 1. Rear Layer: Tapered Dark-Anodized Tower & Walnut Plinth
    const [towTopX, towTopY, towSc] = worldToScreen(0, PIVOT1_Y, Z_TOWER);
    const [towBotX, towBotY] = worldToScreen(0, -0.62, Z_TOWER);
    const topW = 0.056 * towSc;
    const botW = 0.104 * towSc;
    const towGrad = c.createLinearGradient(towTopX - botW, towTopY, towTopX + botW, towTopY);
    towGrad.addColorStop(0, '#2c2f33');
    towGrad.addColorStop(0.38, '#5e646c');
    towGrad.addColorStop(1, '#232629');
    c.fillStyle = towGrad;
    c.beginPath();
    c.moveTo(towTopX - topW, towTopY);
    c.lineTo(towTopX + topW, towTopY);
    c.lineTo(towBotX + botW, towBotY);
    c.lineTo(towBotX - botW, towBotY);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(towTopX, towTopY, 0.068 * towSc, 0, Math.PI * 2);
    c.fill();

    const [bL, bT] = worldToScreen(-0.82, -0.62, 0.36);
    const [bR, bB] = worldToScreen(0.82, -0.80, 0.36);
    c.fillStyle = 'rgba(20, 18, 16, 0.25)';
    c.beginPath();
    c.roundRect(bL - 10, bT + 10, (bR - bL) + 20, Math.max(24, bB - bT + 10), 14);
    c.fill();

    const woodGrad = c.createLinearGradient(bL, bT, bL, bB);
    woodGrad.addColorStop(0, '#5c3c28');
    woodGrad.addColorStop(0.38, '#432a1b');
    woodGrad.addColorStop(1, '#29180e');
    c.fillStyle = woodGrad;
    c.beginPath();
    c.roundRect(bL, bT, bR - bL, Math.max(22, bB - bT), 10);
    c.fill();

    // 2. Middle Layer: Primary CNC Brushed Arm 1
    const [p1x, p1y, sc1] = worldToScreen(jp.p1x, jp.p1y, Z_ARM1);
    const [cwx, cwy] = worldToScreen(jp.cw1x, jp.cw1y, Z_ARM1);
    const [p2x1, p2y1] = worldToScreen(jp.p2x, jp.p2y, Z_ARM1);
    const ang1 = Math.atan2(p2y1 - cwy, p2x1 - cwx);
    const len1 = Math.hypot(p2x1 - cwx, p2y1 - cwy);

    c.save();
    c.translate(cwx, cwy);
    c.rotate(ang1);
    const arm1Grad = c.createLinearGradient(0, -0.08 * sc1, len1, 0.08 * sc1);
    arm1Grad.addColorStop(0, '#bfc5cc');
    arm1Grad.addColorStop(0.45, '#eef1f4');
    arm1Grad.addColorStop(1, '#9fa6ae');
    c.fillStyle = arm1Grad;
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(-0.08 * sc1, -0.062 * sc1, len1 + 0.14 * sc1, 0.124 * sc1, 0.062 * sc1);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 0.086 * sc1, 0, Math.PI * 2);
    c.fill();
    c.restore();

    drawBearingCollar2D(c, p1x, p1y, 0.058 * sc1, 0.026 * sc1);

    // 3. Front Layer: Secondary CNC Brushed Arm 2
    const [p2x2, p2y2, sc2] = worldToScreen(jp.p2x, jp.p2y, Z_ARM2);
    const [t2x, t2y] = worldToScreen(jp.tail2x, jp.tail2y, Z_ARM2);
    const [tipx, tipy] = worldToScreen(jp.tip2x, jp.tip2y, Z_ARM2);
    const ang2 = Math.atan2(tipy - t2y, tipx - t2x);
    const len2 = Math.hypot(tipx - t2x, tipy - t2y);

    // Drop shadow of Arm 2
    c.save();
    c.translate(t2x + 5, t2y + 7);
    c.rotate(ang2);
    c.fillStyle = 'rgba(22, 24, 26, 0.22)';
    c.beginPath();
    c.roundRect(-0.04 * sc2, -0.044 * sc2, len2 + 0.088 * sc2, 0.088 * sc2, 0.044 * sc2);
    c.fill();
    c.restore();

    c.save();
    c.translate(t2x, t2y);
    c.rotate(ang2);
    const arm2Grad = c.createLinearGradient(0, -0.05 * sc2, len2, 0.05 * sc2);
    arm2Grad.addColorStop(0, '#c6ccd3');
    arm2Grad.addColorStop(0.5, '#f4f6f9');
    arm2Grad.addColorStop(1, '#a7aeb6');
    c.fillStyle = arm2Grad;
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(-0.042 * sc2, -0.043 * sc2, len2 + 0.090 * sc2, 0.086 * sc2, 0.043 * sc2);
    c.fill();
    c.stroke();
    c.restore();

    // Brass tip inertia weight plug + Pivot 2 brass bearing collar
    c.fillStyle = '#d7ad56';
    c.beginPath();
    c.arc(tipx, tipy, 0.024 * sc2, 0, Math.PI * 2);
    c.fill();

    drawBearingCollar2D(c, p2x2, p2y2, 0.045 * sc2, 0.020 * sc2);

    c.restore();
  }

  function drawScene() {
    if (gl && glProg) renderWebGL();
    else renderCanvas2DFallback();
  }

  // --- Animation Loop with True Idle Power Sleep (0% CPU/GPU at Rest) ---
  let rafId = 0;
  let lastFrameMs = 0;

  function tick(nowMs) {
    rafId = 0;
    if (document.visibilityState === 'hidden') {
      lastFrameMs = 0;
      return;
    }
    const dt = lastFrameMs > 0 ? (nowMs - lastFrameMs) * 0.001 : 1 / 60;
    lastFrameMs = nowMs;

    stepPhysics(dt);
    drawScene();

    if (isMotionActive()) {
      rafId = __scheduleNextTick(tick);
    } else {
      lastFrameMs = 0;
      scheduleAudioIdleSuspend();
    }
  }

  function requestFrame() {
    if (rafId || document.visibilityState === 'hidden') return;
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', () => {
    resizeStage();
    drawScene();
    requestFrame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastFrameMs = 0;
      silenceBearingAudio();
      if (audioCtx && audioCtx.state === 'running') {
        audioCtx.suspend().catch(() => {});
      }
    } else {
      resizeStage();
      drawScene();
      if (soundEnabled && audioUnlocked && isMotionActive() && audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => updateBearingAudio(omega1, omega2)).catch(() => {});
      }
      requestFrame();
    }
  });

  window.addEventListener('pagehide', () => {
    clearTimeout(chromeTimer);
    clearTimeout(toastTimer);
    clearTimeout(audioSuspendTimer);
    clearTimeout(openingReleaseTimer);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      audioRig = null;
    }
  });

  // Boot sequence
  translate();
  initRenderer();
  resizeStage();
  drawScene();
  scheduleChromeHide(3200);
  requestFrame();
})();
