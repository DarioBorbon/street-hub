/* =========================================================
   STREET HUB — Split-Flap board
   Vanilla JS · Web Animations API · Web Audio API (opcional)
   ========================================================= */
(() => {
  'use strict';

  /* ---------- Configuración editable ---------- */

  // Mensajes del bucle (máx. 11 caracteres: A–Z, 0–9 y espacios).
  // El primero se forma en la intro; tras el último vuelve al primero.
  const MESSAGES = [
    'COMING SOON',
    'STREET HUB',
    'MUY PRONTO',
    'NEW TALENT',
    'DISCOVER',
    'ZARAGOZA',
    'NEXT DROP',
  ];

  const CELLS = 11;             // número fijo de módulos
  const HOLD_MS = 3600;         // tiempo visible tras formarse cada mensaje
  const STEP_MS = 88;           // duración media de un volteo de solapa
  const INTRO_START_MS = 1150;  // cuándo empiezan a girar los módulos al entrar
  const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; // orden físico del tambor

  /* ---------- Utilidades ---------- */

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const glyph = (c) => (c === ' ' ? ' ' : c);

  const pad = (msg) => {
    const m = msg.toUpperCase().slice(0, CELLS);
    const left = Math.floor((CELLS - m.length) / 2);
    return (' '.repeat(left) + m).padEnd(CELLS, ' ');
  };

  /* ---------- Sonido mecánico sintetizado ---------- */

  const Sound = {
    ctx: null,
    master: null,
    noise: null,
    enabled: false,
    last: 0,

    init() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 380;
      this.master.connect(hp).connect(this.ctx.destination);

      // Ruido blanco corto reutilizable
      const len = Math.floor(this.ctx.sampleRate * 0.04);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    },

    async toggle() {
      if (!this.ctx && !this.init()) return false;
      this.enabled = !this.enabled;
      if (this.enabled && this.ctx.state === 'suspended') await this.ctx.resume();
      return this.enabled;
    },

    click() {
      if (!this.enabled || !this.ctx || document.hidden) return;
      const t = this.ctx.currentTime;
      if (t - this.last < 0.016) return;   // limita la densidad de clics simultáneos
      this.last = t;

      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rand(2100, 3600);
      bp.Q.value = rand(0.8, 1.6);
      const g = this.ctx.createGain();
      const peak = rand(0.1, 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0005, t + rand(0.018, 0.03));
      src.connect(bp).connect(g).connect(this.master);
      src.start(t);
      src.stop(t + 0.04);
      src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); };

      // Pequeño golpe grave del tope de la solapa
      if (Math.random() < 0.5) {
        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(rand(150, 190), t);
        o.frequency.exponentialRampToValueAtTime(80, t + 0.03);
        og.gain.setValueAtTime(0.0001, t);
        og.gain.exponentialRampToValueAtTime(0.05, t + 0.002);
        og.gain.exponentialRampToValueAtTime(0.0005, t + 0.035);
        o.connect(og).connect(this.master);
        o.start(t);
        o.stop(t + 0.04);
        o.onended = () => { o.disconnect(); og.disconnect(); };
      }
    },
  };

  /* ---------- Módulo mecánico ---------- */

  class Flap {
    constructor(index) {
      this.cur = ' ';
      const el = document.createElement('span');
      el.className = 'flap';
      el.style.setProperty('--i', index);

      const part = (cls) => {
        const p = document.createElement('span');
        p.className = cls;
        const ch = document.createElement('span');
        ch.className = 'flap__ch';
        ch.textContent = glyph(' ');
        const sh = document.createElement('span');
        sh.className = 'flap__shade';
        p.append(ch, sh);
        el.append(p);
        return { box: p, ch, shade: sh };
      };

      this.top = part('flap__half flap__half--top');
      this.bottom = part('flap__half flap__half--bottom');
      this.leafTop = part('flap__leaf flap__leaf--top');
      this.leafBottom = part('flap__leaf flap__leaf--bottom');
      this.el = el;
    }

    set(c) {
      this.cur = c;
      const g = glyph(c);
      this.top.ch.textContent = g;
      this.bottom.ch.textContent = g;
    }

    /* Un volteo: la solapa superior (carácter actual) cae hacia delante
       descubriendo la mitad superior del siguiente; la solapa inferior
       (siguiente) baja y cubre la mitad inferior antigua. */
    async step(next) {
      const cur = this.cur;
      const d = STEP_MS * rand(0.88, 1.14);

      this.top.ch.textContent = glyph(next);
      this.bottom.ch.textContent = glyph(cur);
      this.leafTop.ch.textContent = glyph(cur);
      this.leafBottom.ch.textContent = glyph(next);
      this.el.classList.add('is-flipping');

      const fall = { duration: d * 0.52, easing: 'cubic-bezier(.45, 0, .9, .45)', fill: 'forwards' };
      const a1 = this.leafTop.box.animate(
        [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], fall);
      this.leafTop.shade.animate([{ opacity: 0 }, { opacity: 0.6 }], fall);
      this.top.shade.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: d, easing: 'ease-out' });

      await a1.finished;

      const land = { duration: d * 0.62, fill: 'forwards' };
      const a2 = this.leafBottom.box.animate([
        { transform: 'rotateX(90deg)', easing: 'cubic-bezier(.5, 0, 1, .55)' },
        { transform: 'rotateX(0deg)', offset: 0.76, easing: 'ease-out' },
        { transform: 'rotateX(5deg)', offset: 0.88, easing: 'ease-in' },
        { transform: 'rotateX(0deg)' },
      ], land);
      this.leafBottom.shade.animate([{ opacity: 0.55 }, { opacity: 0, offset: 0.76 }, { opacity: 0 }], land);
      this.bottom.shade.animate([{ opacity: 0 }, { opacity: 0.35, offset: 0.7 }, { opacity: 0 }], land);
      setTimeout(() => Sound.click(), d * 0.62 * 0.76);

      await a2.finished;

      // Estado final sin parpadeos: todo en el mismo frame
      this.bottom.ch.textContent = glyph(next);
      this.cur = next;
      this.el.classList.remove('is-flipping');
      a1.cancel();
      a2.cancel();
    }

    /* Recorrido por el tambor hasta el carácter final */
    path(target) {
      const L = DRUM.length;
      const ci = Math.max(0, DRUM.indexOf(this.cur));
      const ti = Math.max(0, DRUM.indexOf(target));
      const dist = (ti - ci + L) % L;
      const n = dist <= 12 ? dist : randInt(7, 11);
      const out = [];
      for (let k = n - 1; k >= 0; k--) out.push(DRUM[(ti - k + L) % L]);
      return out;
    }

    async flipTo(target, delay) {
      if (target === this.cur) return;
      await wait(delay);
      for (const c of this.path(target)) await this.step(c);
    }
  }

  /* ---------- Panel y secuenciador ---------- */

  const root = document.documentElement;
  const row = document.getElementById('board-row');
  const live = document.getElementById('board-live');
  const btnPause = document.getElementById('btn-pause');
  const btnSound = document.getElementById('btn-sound');
  if (!row) return;

  const flaps = Array.from({ length: CELLS }, (_, i) => new Flap(i));
  row.append(...flaps.map((f) => f.el));

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = typeof Element.prototype.animate === 'function';
  const reduced = () => motionQuery.matches || !canAnimate;

  const state = { index: 0, busy: false, paused: false, timer: 0, introDone: false };

  const announce = (msg) => { if (live) live.textContent = msg; };

  async function show(msg) {
    state.busy = true;
    const text = pad(msg);
    if (reduced()) {
      flaps.forEach((f, i) => f.set(text[i]));
    } else {
      await Promise.all(flaps.map((f, i) => f.flipTo(text[i], i * 28 + rand(0, 120))));
    }
    announce(msg);
    state.busy = false;
  }

  function schedule(ms) {
    clearTimeout(state.timer);
    if (state.paused || document.hidden) return;
    state.timer = setTimeout(next, ms);
  }

  async function next() {
    if (state.busy || state.paused || document.hidden) return;
    state.index = (state.index + 1) % MESSAGES.length;
    await show(MESSAGES[state.index]);
    schedule(reduced() ? HOLD_MS + 900 : HOLD_MS);
  }

  async function intro() {
    if (!reduced()) await wait(INTRO_START_MS);
    await show(MESSAGES[0]);
    state.introDone = true;
    root.classList.add('is-intro-done');
    schedule(HOLD_MS);
  }

  /* ---------- Controles ---------- */

  btnPause?.addEventListener('click', () => {
    state.paused = !state.paused;
    btnPause.setAttribute('aria-pressed', String(state.paused));
    btnPause.textContent = state.paused ? 'Play' : 'Pause';
    if (state.paused) clearTimeout(state.timer);
    else if (state.introDone && !state.busy) schedule(700);
  });

  btnSound?.addEventListener('click', async () => {
    const on = await Sound.toggle();
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.textContent = on ? 'Sound: on' : 'Sound: off';
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(state.timer);
    else if (state.introDone && !state.busy) schedule(1200);
  });

  // Si cambia la preferencia de movimiento mientras la página está abierta
  motionQuery.addEventListener?.('change', () => {
    if (reduced() && !state.busy) flaps.forEach((f, i) => f.set(pad(MESSAGES[state.index])[i]));
  });

  /* ---------- Arranque ---------- */

  requestAnimationFrame(() => {
    root.classList.add('is-ready');
    intro();
  });
})();
