// Fully procedural soundscape (no audio files): ambience beds, wildlife,
// crowd murmur, tanpura drone, bells, traffic and UI sounds via WebAudio.
import { safeStorage, isTouchDevice } from './util.js';

const store = safeStorage();

function makeNoiseBuffer(ctx, type, seconds = 4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (type === 'white') d[i] = w;
    else if (type === 'pink') {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    } else {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
  }
  // crossfade loop seam
  const f = Math.floor(ctx.sampleRate * 0.05);
  for (let i = 0; i < f; i++) {
    const k = i / f;
    d[len - f + i] = d[len - f + i] * (1 - k) + d[i] * k;
  }
  return buf;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = store.get('ctb.sound', true);
    this.bed = null;
    this.timers = [];
    this.params = { water: 0, crowd: 0 };
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.noise = {
      white: makeNoiseBuffer(ctx, 'white'),
      pink: makeNoiseBuffer(ctx, 'pink'),
      brown: makeNoiseBuffer(ctx, 'brown'),
    };
    // simple generated reverb
    this.reverb = ctx.createConvolver();
    const irLen = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.2);
    }
    this.reverb.buffer = ir;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.35;
    this.reverbSend.connect(this.reverb).connect(this.master);
    this.ui = ctx.createGain();
    this.ui.gain.value = 0.55;
    this.ui.connect(this.master);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setEnabled(on) {
    this.enabled = on;
    store.set('ctb.sound', on);
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.15);
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  _noiseSrc(type) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise[type];
    s.loop = true;
    s.loopStart = Math.random() * 2;
    s.start(this.now, Math.random() * 3);
    return s;
  }

  _lfo(freq, depth, target, offset = 0) {
    const o = this.ctx.createOscillator();
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start(this.now + offset);
    return o;
  }

  _every(minS, maxS, fn) {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      const id = setTimeout(() => {
        if (!alive) return;
        if (this.enabled && this.ctx && this.ctx.state === 'running' && !document.hidden) fn();
        loop();
      }, (minS + Math.random() * (maxS - minS)) * 1000);
      this.timers.push(id);
    };
    loop();
    return () => (alive = false);
  }

  /** Crossfade to an ambience profile. */
  setScene(p = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const old = this.bed;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (old) {
      old.alive.forEach((stop) => stop());
      old.gain.gain.setTargetAtTime(0, this.now, 0.6);
      setTimeout(() => old.nodes.forEach((n) => { try { n.stop ? n.stop() : null; n.disconnect(); } catch { /* */ } }), 3500);
    }
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(this.master);
    bus.gain.setTargetAtTime(1, this.now + 0.2, 0.9);
    const bed = { gain: bus, nodes: [bus], alive: [], dyn: {} };
    this.bed = bed;
    const keep = (...n) => bed.nodes.push(...n);

    if (p.wind) {
      const s = this._noiseSrc('brown');
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
      const g = ctx.createGain(); g.gain.value = 0.16 * p.wind;
      s.connect(f).connect(g).connect(bus);
      const l = this._lfo(0.06, 0.08 * p.wind, g.gain);
      const l2 = this._lfo(0.11, 160, f.frequency);
      keep(s, f, g, l, l2);
    }
    if (p.water != null) {
      const s = this._noiseSrc('white');
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.7;
      const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 2200;
      const g = ctx.createGain(); g.gain.value = 0;
      const lg = ctx.createGain(); lg.gain.value = 1;
      s.connect(f).connect(f2).connect(lg).connect(g).connect(bus);
      const l = this._lfo(0.33, 0.35, lg.gain);
      const l2 = this._lfo(0.21, 260, f.frequency, 0.3);
      bed.dyn.water = { gain: g, base: 0.11 * (p.water || 0.6) };
      keep(s, f, f2, g, lg, l, l2);
    }
    if (p.crowd) {
      const s = this._noiseSrc('pink');
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.value = 0;
      const lg = ctx.createGain(); lg.gain.value = 0.8;
      s.connect(f).connect(lg).connect(g).connect(bus);
      const l = this._lfo(0.7, 0.25, lg.gain), l2 = this._lfo(1.9, 0.15, lg.gain, 0.2);
      bed.dyn.crowd = { gain: g, base: 0.22 * p.crowd };
      keep(s, f, g, lg, l, l2);
      bed.alive.push(this._every(0.25, 1.1, () => this._babble(bus, p.crowd)));
    }
    if (p.drone) this._tanpura(bus, p.drone, bed);
    if (p.pad) this._pad(bus, p.pad, bed);
    if (p.chant) {
      const g = ctx.createGain(); g.gain.value = 0.0;
      const fA = ctx.createBiquadFilter(); fA.type = 'bandpass'; fA.frequency.value = 420; fA.Q.value = 6;
      const fB = ctx.createBiquadFilter(); fB.type = 'bandpass'; fB.frequency.value = 780; fB.Q.value = 7;
      [98, 98.6, 147, 196.4].forEach((fr, i) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
        const og = ctx.createGain(); og.gain.value = i === 3 ? 0.12 : 0.25;
        o.connect(og); og.connect(fA); og.connect(fB); o.start(); keep(o, og);
      });
      fA.connect(g); fB.connect(g); g.connect(bus); g.connect(this.reverbSend);
      g.gain.setTargetAtTime(0.05 * p.chant, this.now + 1, 2);
      const l = this._lfo(0.08, 0.03 * p.chant, g.gain);
      keep(g, fA, fB, l);
    }
    if (p.birds) bed.alive.push(this._every(1.8 / p.birds, 6 / p.birds, () => this._chirp(bus)));
    if (p.koel) bed.alive.push(this._every(9, 22, () => this._koel(bus)));
    if (p.crows) bed.alive.push(this._every(3, 9, () => this._crow(bus)));
    if (p.bells) bed.alive.push(this._every(6, 14, () => this.bell(bus, 0.12 * p.bells)));
    if (p.traffic) {
      const s = this._noiseSrc('brown');
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240;
      const g = ctx.createGain(); g.gain.value = 0.2 * p.traffic;
      s.connect(f).connect(g).connect(bus);
      keep(s, f, g);
      bed.alive.push(this._every(0.8, 3.5, () => this._rickshawBell(bus)));
      bed.alive.push(this._every(2.5, 8, () => this._horn(bus)));
    }
    if (p.bellsRickshaw) bed.alive.push(this._every(2, 6, () => this._rickshawBell(bus)));
    if (p.steamer) bed.alive.push(this._every(18, 40, () => this._steamHorn(bus)));
    if (p.hooves) bed.alive.push(this._every(7, 16, () => this._hooves(bus)));
  }

  /** Per-frame dynamic mixing. */
  update(water = 0, crowd = 0) {
    if (!this.ctx || !this.bed) return;
    const d = this.bed.dyn;
    if (d.water) d.water.gain.gain.setTargetAtTime(d.water.base * water, this.now, 0.4);
    if (d.crowd) d.crowd.gain.gain.setTargetAtTime(d.crowd.base * (0.25 + crowd), this.now, 0.5);
  }

  _env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }

  _chirp(bus) {
    // a short warbled bird call: frequency-modulated sine, band-passed, soft
    const ctx = this.ctx, t = this.now;
    const notes = 1 + Math.floor(Math.random() * 3);
    const base = 2200 + Math.random() * 1800;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = base * 1.1; bp.Q.value = 0.9;
    const out = ctx.createGain(); out.gain.value = 0.55;
    bp.connect(out).connect(pan);
    pan.connect(bus); pan.connect(this.reverbSend);
    for (let i = 0; i < notes; i++) {
      const st = t + i * (0.13 + Math.random() * 0.12);
      const dur = 0.09 + Math.random() * 0.12;
      const o = ctx.createOscillator(); o.type = 'sine';
      const mod = ctx.createOscillator(); mod.type = 'sine';
      mod.frequency.value = 22 + Math.random() * 30;
      const depth = ctx.createGain(); depth.gain.value = base * (0.06 + Math.random() * 0.08);
      mod.connect(depth).connect(o.frequency);
      const f0 = base * (0.85 + Math.random() * 0.3);
      o.frequency.setValueAtTime(f0, st);
      o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 0.78 : 1.18), st + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(0.012, st + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g).connect(bp);
      o.start(st); o.stop(st + dur + 0.02);
      mod.start(st); mod.stop(st + dur + 0.02);
    }
  }

  _koel(bus) {
    const ctx = this.ctx;
    const reps = 3 + Math.floor(Math.random() * 3);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
    const out = ctx.createGain(); out.gain.value = 0.5;
    out.connect(pan); pan.connect(bus); pan.connect(this.reverbSend);
    let t = this.now;
    for (let i = 0; i < reps; i++) {
      const lift = 1 + i * 0.07;
      [[620, 0.16], [930, 0.32]].forEach(([f, d], k) => {
        const o = ctx.createOscillator(); o.type = 'sine';
        const g = ctx.createGain();
        const st = t + k * 0.2;
        o.frequency.setValueAtTime(f * lift * 0.92, st);
        o.frequency.linearRampToValueAtTime(f * lift, st + d * 0.6);
        this._env(g, st, 0.03, 0.06, d);
        o.connect(g).connect(out);
        o.start(st); o.stop(st + d + 0.1);
      });
      t += 0.75;
    }
  }

  _crow(bus) {
    const ctx = this.ctx, t = this.now;
    const n = 1 + Math.floor(Math.random() * 3);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1;
    pan.connect(bus);
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.34;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(560, st);
      o.frequency.exponentialRampToValueAtTime(380, st + 0.24);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2.5;
      const g = ctx.createGain();
      this._env(g, st, 0.02, 0.05, 0.22);
      o.connect(f).connect(g).connect(pan);
      o.start(st); o.stop(st + 0.3);
    }
  }

  _babble(bus, amt) {
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const base = 105 + Math.random() * 120;
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * (0.85 + Math.random() * 0.35), t + 0.35);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.setValueAtTime(500 + Math.random() * 700, t);
    f.frequency.linearRampToValueAtTime(400 + Math.random() * 900, t + 0.3);
    f.Q.value = 4;
    const g = ctx.createGain();
    const lvl = 0.012 * amt * (0.4 + this.params.crowd);
    this._env(g, t, 0.05, Math.max(lvl, 0.0002), 0.32);
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8;
    o.connect(f).connect(g).connect(pan).connect(bus);
    o.start(t); o.stop(t + 0.45);
  }

  bell(bus = this.ui, level = 0.12, f0 = 520) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.now;
    const out = ctx.createGain(); out.gain.value = level;
    out.connect(bus); out.connect(this.reverbSend);
    [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.12], [0.5, 0.4]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * m;
      const g = ctx.createGain();
      this._env(g, t, 0.005, a, 3.5 / Math.sqrt(m));
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 4);
    });
  }

  _tanpura(bus, amt, bed) {
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0.09 * amt;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.8;
    out.connect(lp).connect(bus); lp.connect(this.reverbSend);
    bed.nodes.push(out, lp);
    const strings = [110, 146.83, 146.83, 73.42];
    let i = 0;
    const pluck = () => {
      const t = this.now, f = strings[i++ % 4];
      [1, 1.003].forEach((det) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * det;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
        bp.frequency.setValueAtTime(f * 14, t);
        bp.frequency.exponentialRampToValueAtTime(f * 4, t + 3.5);
        const g = ctx.createGain();
        this._env(g, t, 0.03, 0.5, 4.2);
        o.connect(bp).connect(g).connect(out);
        o.start(t); o.stop(t + 4.5);
      });
    };
    pluck();
    bed.alive.push(this._every(1.1, 1.3, pluck));
  }

  _pad(bus, amt, bed) {
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0.05 * amt;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    out.connect(lp).connect(bus); lp.connect(this.reverbSend);
    bed.nodes.push(out, lp);
    const chords = [
      [146.83, 220, 293.66, 349.23],
      [116.54, 233.08, 293.66, 349.23],
      [174.61, 220, 261.63, 349.23],
      [130.81, 196, 261.63, 329.63],
    ];
    let c = 0;
    const play = () => {
      const t = this.now;
      chords[c++ % chords.length].forEach((f) => {
        [1, 1.004].forEach((d) => {
          const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * d;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.25, t + 2.5);
          g.gain.setValueAtTime(0.25, t + 6);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 9.5);
          o.connect(g).connect(out);
          o.start(t); o.stop(t + 10);
        });
      });
    };
    play();
    bed.alive.push(this._every(7.5, 7.5, play));
  }

  _rickshawBell(bus) {
    const ctx = this.ctx, t = this.now;
    const out = ctx.createGain(); out.gain.value = 0.05;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1;
    out.connect(pan).connect(bus);
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.09;
      [2150, 2730].forEach((f) => {
        const o = ctx.createOscillator(); o.frequency.value = f;
        const g = ctx.createGain();
        this._env(g, st, 0.003, 0.4, 0.22);
        o.connect(g).connect(out);
        o.start(st); o.stop(st + 0.3);
      });
    }
  }

  _horn(bus) {
    const ctx = this.ctx, t = this.now;
    const d = 0.18 + Math.random() * 0.5;
    const out = ctx.createGain();
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    out.connect(f).connect(pan).connect(bus);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.025, t + 0.02);
    out.gain.setValueAtTime(0.025, t + d);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
    const base = 330 + Math.random() * 160;
    [base, base * 1.26].forEach((fr) => {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr;
      o.connect(out); o.start(t); o.stop(t + d + 0.1);
    });
  }

  _steamHorn(bus) {
    const ctx = this.ctx, t = this.now;
    const out = ctx.createGain();
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    out.connect(f).connect(bus); f.connect(this.reverbSend);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.06, t + 0.3);
    out.gain.setValueAtTime(0.06, t + 1.6);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    [110, 138.6, 165].forEach((fr) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      o.connect(out); o.start(t); o.stop(t + 2.5);
    });
  }

  _hooves(bus) {
    const ctx = this.ctx;
    const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1;
    pan.connect(bus);
    for (let i = 0; i < 14; i++) {
      const st = this.now + i * 0.28 + (i % 2) * 0.09;
      const s = ctx.createBufferSource(); s.buffer = this.noise.white;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600 + Math.random() * 600; f.Q.value = 3;
      const g = ctx.createGain();
      this._env(g, st, 0.002, 0.08 * (0.6 + 0.4 * Math.sin(i / 3)), 0.05);
      s.connect(f).connect(g).connect(pan);
      s.start(st, Math.random() * 2, 0.08);
    }
  }

  footstep(surface = 'dirt', run = false) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = this.now;
    const s = ctx.createBufferSource(); s.buffer = this.noise.white;
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    if (surface === 'stone') { f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.5; }
    else if (surface === 'wood') { f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2; }
    else if (surface === 'water') { f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; }
    else { f.type = 'lowpass'; f.frequency.value = 900 + Math.random() * 400; }
    this._env(g, t, 0.004, run ? 0.09 : 0.06, surface === 'water' ? 0.2 : 0.07);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random() * 3, 0.25);
  }

  // ---------------- UI sounds ----------------
  hover() {
    if (!this.ctx || !this.enabled || isTouchDevice()) return;
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 1320;
    const g = ctx.createGain();
    this._env(g, t, 0.004, 0.05, 0.05);
    o.connect(g).connect(this.ui); o.start(t); o.stop(t + 0.08);
  }

  click() {
    // soft wooden "tok" rather than a beep
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.07);
    const g = ctx.createGain();
    this._env(g, t, 0.003, 0.09, 0.08);
    o.connect(g).connect(this.ui); o.start(t); o.stop(t + 0.12);
  }

  whoosh(dur = 1.4) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = this.now;
    const s = ctx.createBufferSource(); s.buffer = this.noise.pink;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.7);
    f.frequency.exponentialRampToValueAtTime(600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.ui); g.connect(this.reverbSend);
    s.start(t); s.stop(t + dur + 0.1);
  }

  chime() {
    if (!this.ctx || !this.enabled) return;
    this.bell(this.ui, 0.1, 392);
  }

  discover() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      const t = this.now + i * 0.09;
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const g = ctx.createGain();
      this._env(g, t, 0.01, 0.12, 0.9);
      o.connect(g); g.connect(this.ui); g.connect(this.reverbSend);
      o.start(t); o.stop(t + 1);
    });
  }
}

export const audio = new AudioEngine();
