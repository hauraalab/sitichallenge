// Semua bunyi dijana terus dengan Web Audio: tiada fail audio, jadi boleh main offline.
import { riverX } from './layout.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class GameAudio {
  constructor() { this.ctx = null; this.vol = { bunyi: 1, muzik: 0.7 }; this.dusk = 0; this.inGame = false; }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC({ latencyHint: 'interactive' }));
    this.master = c.createDynamicsCompressor();
    this.master.threshold.value = -14;
    this.master.ratio.value = 4;
    this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.vol.bunyi; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.vol.muzik * 0.55; this.mus.connect(this.master);
    // gema lembut kawasan terbuka
    const len = c.sampleRate * 1.7;
    const ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.4;
    this.rev.connect(rg).connect(this.master);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const nd = n.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noise = n;
    this.ambience();
    this.next = c.currentTime + 0.4;
    this.beat = 0;
    this.timer = setInterval(() => this.tick(), 120);
  }
  setVol(k, v) { this.vol[k] = v; if (!this.ctx) return; (k === 'bunyi' ? this.sfx : this.mus).gain.setTargetAtTime(k === 'bunyi' ? v : v * 0.55, this.ctx.currentTime, 0.05); }
  suspend(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
  listener(x, z) { this.lx = x; this.lz = z; }

  /** Nod ruang: pan HRTF ikut arah sebenar, gain & lowpass ikut jarak. Utara = depan pendengar. */
  place(x, z, { gain = 1, cutoff = 14000, wet = 0.25, range = 0 } = {}) {
    const c = this.ctx;
    const dx = x - (this.lx || 0);
    const dz = z - (this.lz || 0);
    const d = Math.hypot(dx, dz);
    if (range) { const k = Math.max(0, 1 - d / range); gain *= k * k; cutoff *= 0.15 + 0.85 * k; }
    const p = c.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'linear';
    p.rolloffFactor = 0;
    const q = Math.max(d, 0.001);
    // jarak dekat kurang dipan supaya tak melompat kiri-kanan
    const sp = Math.min(1, d / 2.5);
    const set = (a, v) => (p[a] ? (p[a].value = v) : 0);
    if (p.positionX) { set('positionX', (dx / q) * sp * 2); set('positionY', 0.1); set('positionZ', (dz / q) * sp * 2 - (1 - sp)); } else p.setPosition((dx / q) * sp * 2, 0.1, (dz / q) * sp * 2);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.max(300, Math.min(cutoff, 14000) * (dz > 0 && d > 1 ? 1 - 0.8 * (dz / q) : 1)); // belakang lebih malap
    f.Q.value = 0.3;
    const g = c.createGain();
    g.gain.value = gain;
    // HRTF sahaja lemah untuk bunyi jauh dan speaker phone, jadi kuatkan beza kiri-kanan
    let out = p;
    if (c.createStereoPanner) { const sp2 = c.createStereoPanner(); sp2.pan.value = (dx / q) * sp * 0.62; p.connect(sp2); out = sp2; }
    g.connect(f).connect(p);
    out.connect(this.sfx);
    const w = c.createGain();
    w.gain.value = wet;
    f.connect(w).connect(this.rev);
    return g;
  }
  flat(gain = 1, wet = 0) { const g = this.ctx.createGain(); g.gain.value = gain; g.connect(this.sfx); if (wet) { const w = this.ctx.createGain(); w.gain.value = wet; g.connect(w).connect(this.rev); } return g; }
  env(g, t, pts) { g.gain.setValueAtTime(0.0001, t); for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(Math.max(0.0001, v), t + dt); }

  /** Sintesis vokal: sumber gergaji melalui tiga formant yang bergerak. */
  vocal(out, t, dur, { f0, f1, f2, f3, amp, breath = 0.05, rough = 0 }) {
    const c = this.ctx;
    const src = c.createOscillator();
    src.type = 'sawtooth';
    const sub = c.createOscillator();
    sub.type = 'triangle';
    const curve = (param, pts) => pts.forEach(([p, v], i) => (i ? param.linearRampToValueAtTime(v, t + p * dur) : param.setValueAtTime(v, t)));
    curve(src.frequency, f0);
    curve(sub.frequency, f0);
    const vib = c.createOscillator();
    vib.frequency.value = rough || 6.5;
    const vg = c.createGain();
    vg.gain.value = rough ? 16 : 7;
    vib.connect(vg);
    vg.connect(src.frequency);
    vg.connect(sub.frequency);
    const mix = c.createGain();
    mix.gain.value = 1;
    const sg = c.createGain();
    sg.gain.value = 0.16;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    amp.forEach(([p, v]) => env.gain.linearRampToValueAtTime(Math.max(0.0001, v), t + p * dur));
    const nz = c.createBufferSource();
    nz.buffer = this.noise;
    nz.loop = true;
    const ng = c.createGain();
    ng.gain.value = breath;
    nz.connect(ng).connect(mix);
    src.connect(mix);
    [[f1, 5, 1], [f2, 8, 0.75], [f3, 9, 0.3]].forEach(([pts, q, a]) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; curve(b.frequency, pts); const g = c.createGain(); g.gain.value = a * 1.7; mix.connect(b).connect(g).connect(env); });
    sub.connect(sg).connect(env);
    env.connect(out);
    for (const o of [src, sub, vib, nz]) { o.start(t); o.stop(t + dur + 0.05); }
  }
  meow(x, z, h, { tom = false, soft = false } = {}) {
    if (!this.ctx) return;
    const p = tom ? 0.52 : rand(0.97, 1.08);
    const out = this.place(x, z, { gain: h.gain * (soft ? 0.45 : 0.85), cutoff: h.cutoff, wet: 0.15 + 0.35 * (1 - h.gain) });
    const t = this.ctx.currentTime + 0.02;
    const one = (at, dur, a) => this.vocal(out, t + at, dur, {
      f0: [[0, 560 * p], [0.16, 760 * p], [0.42, 820 * p], [0.75, 640 * p], [1, 430 * p]],
      f1: [[0, 340], [0.14, 420], [0.45, 1050], [0.75, 820], [1, 420]],
      f2: [[0, 2500], [0.2, 2700], [0.5, 1750], [0.8, 1250], [1, 900]],
      f3: [[0, 3500], [0.5, 3300], [1, 2900]],
      amp: [[0.05, 0.25 * a], [0.18, 0.7 * a], [0.45, a], [0.75, 0.6 * a], [1, 0.0001]], breath: 0.1,
    });
    if (soft) one(0, 0.38, 0.7); else { one(0, rand(0.62, 0.78), 1); if (Math.random() < 0.55) one(rand(0.95, 1.1), 0.48, 0.75); }
  }
  /** "Co-moot!" suara budak. */
  callOut(girl) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const out = this.flat(0.5, 0.55);
    const p = girl ? 1.14 : 1;
    this.hiss(out, t, 0.045, 1700, 0.5);
    this.vocal(out, t + 0.035, 0.17, { f0: [[0, 330 * p], [1, 365 * p]], f1: [[0, 520], [1, 480]], f2: [[0, 1150], [1, 920]], f3: [[0, 2900], [1, 2800]], amp: [[0.15, 0.8], [0.7, 0.8], [1, 0.25]], breath: 0.03 });
    this.vocal(out, t + 0.2, 0.1, { f0: [[0, 365 * p], [1, 400 * p]], f1: [[0, 270], [1, 280]], f2: [[0, 1100], [1, 1050]], f3: [[0, 2300], [1, 2300]], amp: [[0.2, 0.32], [0.8, 0.35], [1, 0.3]], breath: 0.01 });
    this.vocal(out, t + 0.29, 0.56, { f0: [[0, 430 * p], [0.3, 505 * p], [0.7, 470 * p], [1, 380 * p]], f1: [[0, 480], [0.3, 580], [1, 500]], f2: [[0, 950], [0.4, 980], [1, 900]], f3: [[0, 2800], [1, 2800]], amp: [[0.08, 0.9], [0.5, 1], [0.85, 0.6], [0.97, 0.05], [1, 0.0001]], breath: 0.03 });
    this.hiss(out, t + 0.86, 0.03, 3600, 0.28);
  }
  hiss(out, t, dur, freq, v, q = 1.2) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }
  tone(out, t, f, dur, v, type = 'sine', f2 = 0) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  bell(x, z, range = 13) { if (!this.ctx) return; const o = this.place(x, z, { gain: 0.5, range, wet: 0.3 }); const t = this.ctx.currentTime; for (const [d, f] of [[0, 3150], [0.07, 3480], [0.15, 3100]]) { this.tone(o, t + d, f, 0.28, 0.25); this.tone(o, t + d, f * 1.51, 0.16, 0.1); } }
  step(surface) { if (!this.ctx) return; const o = this.flat(0.5); const t = this.ctx.currentTime; if (surface === 'kayu') { this.tone(o, t, rand(150, 185), 0.09, 0.3, 'triangle', 90); this.hiss(o, t, 0.04, 900, 0.16); } else if (surface === 'semak') { this.hiss(o, t, 0.16, rand(3200, 4600), 0.17, 0.7); } else { this.hiss(o, t, 0.07, rand(500, 800), 0.24, 0.8); } }
  rustle() { if (!this.ctx) return; const o = this.flat(0.8, 0.1); const t = this.ctx.currentTime; for (let i = 0; i < 7; i++) this.hiss(o, t + i * 0.085 + rand(0, 0.03), 0.13, rand(2400, 5200), 0.24, 0.8); }
  cluck(x, z, scared) { if (!this.ctx) return; const o = this.place(x, z, { gain: 0.4, range: 20 }); const t = this.ctx.currentTime; for (let i = 0; i < (scared ? 5 : 3); i++) this.vocal(o, t + i * (scared ? 0.1 : 0.19), scared ? 0.08 : 0.1, { f0: [[0, scared ? 620 : 420], [0.5, scared ? 820 : 520], [1, 380]], f1: [[0, 800], [1, 700]], f2: [[0, 1500], [1, 1300]], f3: [[0, 2600], [1, 2500]], amp: [[0.2, 0.7], [1, 0.0001]], rough: 45 }); }
  pick(big) { if (!this.ctx) return; const o = this.flat(0.28, 0.5); const t = this.ctx.currentTime; (big ? [587, 740, 880, 1175] : [880, 1175]).forEach((f, i) => { this.tone(o, t + i * 0.085, f, 0.5, 0.5); this.tone(o, t + i * 0.085, f * 2.76, 0.2, 0.12); }); }
  nope() { if (!this.ctx) return; const o = this.flat(0.2, 0.2); const t = this.ctx.currentTime; this.tone(o, t, 330, 0.18, 0.5, 'triangle'); this.tone(o, t + 0.13, 262, 0.28, 0.5, 'triangle'); }
  ui() { if (!this.ctx) return; const o = this.flat(0.16, 0.1); const t = this.ctx.currentTime; this.tone(o, t, 1480, 0.16, 0.5); this.tone(o, t, 2960, 0.07, 0.3); } // ketukan enamel
  talk(id) { if (!this.ctx) return; const o = this.flat(0.2, 0.1); const t = this.ctx.currentTime; const b = { mak: 260, kiah: 290, tokwan: 130, mail: 150 }[id] || 220; for (let i = 0; i < 6; i++) this.vocal(o, t + i * 0.115, 0.1, { f0: [[0, b * rand(0.95, 1.15)], [1, b * rand(0.9, 1.1)]], f1: [[0, rand(400, 800)], [1, rand(400, 800)]], f2: [[0, rand(1000, 2000)], [1, rand(1000, 1800)]], f3: [[0, 2700], [1, 2600]], amp: [[0.2, 0.7], [0.7, 0.6], [1, 0.0001]] }); }
  beduk(n = 3, v = 1) { if (!this.ctx) return; const o = this.flat(0.9 * v, 0.7); const t = this.ctx.currentTime; for (let i = 0; i < n; i++) { const a = t + i * 0.72; this.tone(o, a, 118, 0.85, 0.9, 'sine', 52); this.tone(o, a, 190, 0.22, 0.3, 'triangle', 80); this.hiss(o, a, 0.06, 420, 0.4); } }
  purr(t0 = 0) { if (!this.ctx) return; const c = this.ctx; const t = c.currentTime + t0; const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; const g = c.createGain(); g.gain.value = 0; const l = c.createOscillator(); l.frequency.value = 25; const lg = c.createGain(); lg.gain.value = 0.3; l.connect(lg).connect(g.gain); const e = c.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5, t + 0.4); e.gain.linearRampToValueAtTime(0, t + 2.6); s.connect(f).connect(g).connect(e).connect(this.sfx); s.start(t); l.start(t); s.stop(t + 2.7); l.stop(t + 2.7); }
  rooster(x, z) { if (!this.ctx) return; const o = this.place(x, z, { gain: 0.55, range: 70, wet: 0.5 }); const t = this.ctx.currentTime; [[0, 0.16, 620, 700], [0.22, 0.14, 760, 820], [0.42, 0.2, 940, 1000], [0.68, 0.75, 1080, 560]].forEach(([d, l, a, b]) => this.vocal(o, t + d, l, { f0: [[0, a], [0.35, b > a ? b : a * 1.05], [1, b]], f1: [[0, 900], [1, 700]], f2: [[0, 1700], [1, 1300]], f3: [[0, 2900], [1, 2700]], amp: [[0.1, 0.8], [0.7, 0.8], [1, 0.0001]], rough: 32 })); }

  // ---------------------------------------------------------------- suasana
  loopNoise(type, freq, q, gain) { const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = c.createGain(); g.gain.value = gain; s.connect(f).connect(g); s.start(0, Math.random()); return { f, g }; }
  ambience() {
    const c = this.ctx;
    const w = this.loopNoise('lowpass', 480, 0.4, 0.05);
    w.g.connect(this.sfx);
    const l = c.createOscillator(); l.frequency.value = 0.09; const lg = c.createGain(); lg.gain.value = 0.028; l.connect(lg).connect(w.g.gain); l.start();
    this.river = this.loopNoise('bandpass', 950, 0.5, 0);
    this.riverPan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    this.river.g.connect(this.riverPan).connect(this.sfx);
    // cengkerik: dua nada bermodulasi
    this.cr = c.createGain(); this.cr.gain.value = 0; this.cr.connect(this.sfx);
    for (const [f, r, p] of [[4350, 17, -0.5], [4820, 21, 0.55]]) { const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.5; const m = c.createOscillator(); m.type = 'square'; m.frequency.value = r; const mg = c.createGain(); mg.gain.value = 0.5; m.connect(mg).connect(g.gain); const sl = c.createOscillator(); sl.frequency.value = 0.31 + r * 0.01; const sg = c.createGain(); sg.gain.value = 0.5; const g2 = c.createGain(); g2.gain.value = 0.5; sl.connect(sg).connect(g2.gain); const pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (pan.pan) pan.pan.value = p; o.connect(g).connect(g2).connect(pan).connect(this.cr); o.start(); m.start(); sl.start(); }
    this.birdAt = c.currentTime + 1;
    this.frogAt = c.currentTime + 4;
  }
  bird(t) { const pan = rand(-14, 14); const o = this.place((this.lx || 0) + pan, (this.lz || 0) - 8, { gain: rand(0.05, 0.1), wet: 0.6 }); const b = rand(2100, 3300); const n = 2 + ((Math.random() * 4) | 0); const k = Math.random(); for (let i = 0; i < n; i++) this.tone(o, t + i * rand(0.12, 0.17), b * (k < 0.5 ? 1 + i * 0.07 : 1 - i * 0.05), 0.11, 0.8, 'sine', b * rand(0.85, 1.3)); }
  frog(t) { const z = (this.lz || 0) + rand(-10, 10); const o = this.place(riverX(z), z, { gain: 0.3, range: 30 }); const f = rand(105, 150); for (let i = 0; i < 3; i++) this.vocal(o, t + i * 0.28, 0.17, { f0: [[0, f], [1, f * 1.15]], f1: [[0, 420], [1, 520]], f2: [[0, 1100], [1, 1250]], f3: [[0, 2300], [1, 2300]], amp: [[0.2, 0.9], [0.8, 0.7], [1, 0.0001]], rough: 52 }); }

  // ---------------------------------------------------------------- muzik: gamelan kecil + seruling, D pentatonik
  note(t, f, v, dur = 1.5) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.mus); const w = this.ctx.createGain(); w.gain.value = 0.5; g.connect(w).connect(this.rev); this.tone(g, t, f, dur, 0.5); this.tone(g, t, f * 2.01, dur * 0.45, 0.16); this.tone(g, t, f * 2.76, dur * 0.3, 0.1); this.tone(g, t, f * 5.4, dur * 0.07, 0.08); }
  flute(t, f, v, dur) { const c = this.ctx; const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.07); const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2; const g2 = c.createGain(); g2.gain.value = 0.07; const vb = c.createOscillator(); vb.frequency.value = 5.2; const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(dur, 0.55)); vb.connect(vg).connect(o.frequency); const e = c.createGain(); this.env(e, t, [[0.09, v], [dur * 0.6, v * 0.85], [dur, 0]]); const n = c.createBufferSource(); n.buffer = this.noise; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 3; const ng = c.createGain(); ng.gain.value = 0.06; n.connect(nf).connect(ng).connect(e); o.connect(e); o2.connect(g2).connect(e); e.connect(this.mus); const w = c.createGain(); w.gain.value = 0.7; e.connect(w).connect(this.rev); for (const q of [o, o2, vb, n]) { q.start(t); q.stop(t + dur + 0.05); } }
  tick() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const S = [146.8, 164.8, 185, 220, 246.9, 293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740, 880];
    const A = [5, null, 7, 8, null, 7, 5, null, 6, null, 5, 4, null, 3, null, null];
    const B = [8, null, 9, 8, 7, null, 8, null, 7, 6, 5, null, 6, null, null, null];
    const C2 = [3, null, 5, 6, 7, null, 6, 5, 4, null, 5, null, 3, null, null, null];
    const bars = [A, B, A, C2];
    const FL = { 0: [10, 3], 4: [9, 1.5], 6: [8, 1.5], 8: [7, 5], 32: [8, 2], 35: [9, 1], 36: [10, 2.5], 40: [11, 1.5], 42: [10, 1.5], 44: [8, 6] };
    while (this.next < now + 0.35) {
      const late = Math.max(0, this.dusk - 0.6) / 0.4;
      const e8 = 60 / (76 + late * 22) / 2;
      const i = this.beat % 128;
      const quiet = i >= 64;
      const t = this.next;
      const n = bars[((i % 64) / 16) | 0][i % 16];
      if (n !== null && !(quiet && i % 4 === 2)) this.note(t, S[n], quiet ? 0.1 : 0.14);
      if (i % 2 === 0) this.note(t, S[[0, 3, 1, 3][((i / 2) | 0) % 4]], 0.075, 0.9);
      if (i % 16 === 0) { this.tone(this.mus, t, 73.4, 2.6, 0.28); this.tone(this.mus, t, 110.5, 1.6, 0.07); }
      if (late > 0 && i % 4 === 0) this.tone(this.mus, t, 92, 0.16, 0.2 * late, 'sine', 55);
      if (quiet && FL[i - 64]) { const [k, l] = FL[i - 64]; this.flute(t, S[k], 0.1, l * e8 * 1.9); }
      this.next += e8;
      this.beat++;
    }
    if (now > this.birdAt) { if (this.dusk < 0.75) this.bird(now + 0.05); this.birdAt = now + rand(1.5, 5) + this.dusk * 5; }
    if (now > this.frogAt) { if (this.dusk > 0.45) this.frog(now + 0.05); this.frogAt = now + rand(1.6, 5) * (1.7 - this.dusk); }
    this.cr.gain.setTargetAtTime(0.0025 + 0.02 * Math.max(0, this.dusk - 0.35), now, 0.8);
    const dx = riverX(this.lz || 0) - (this.lx || 0);
    const k = Math.max(0, 1 - Math.abs(dx) / 15);
    this.river.g.gain.setTargetAtTime(k * k * 0.13, now, 0.3);
    if (this.riverPan.pan) this.riverPan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, dx / 8)), now, 0.3);
  }
  /** Turunkan muzik seketika supaya sahutan kucing jelas. */
  duck(sec = 2.6) { if (!this.ctx) return; const g = this.mus.gain; const t = this.ctx.currentTime; const v = this.vol.muzik * 0.55; g.cancelScheduledValues(t); g.setTargetAtTime(v * 0.18, t, 0.12); g.setTargetAtTime(v, t + sec, 0.7); }
}
