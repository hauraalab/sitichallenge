// Enjin audio. Semua bunyi dan lagu ialah rakaman stock CC0 dalam public/audio (kredit penuh: CREDITS.md).
import { riverX } from './layout.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const seq = (n, k) => Array.from({ length: k }, (_, i) => `${n}${i + 1}`);

const MEOW = seq('meow', 4);
const OYEN = seq('oyen', 2);
const STEPS = { tanah: seq('tapak', 5), kayu: seq('titi', 5), semak: ['semak1', 'semak2'] };
const SFX = [...MEOW, 'meow-manja', ...OYEN, 'kokok', 'ayam1', 'ayam2', 'ayam-takut', ...STEPS.tanah, ...STEPS.kayu, ...STEPS.semak, 'selongkar-daun', 'selongkar-kayu', 'ketuk', 'loceng', 'beduk', 'jumpa', 'guli', 'kosong', 'menang', 'sapa', 'ui', 'buku', 'pspsps', 'purr'];
const AMBIENCE = { burung: 1, sungai: 0.7, angin: 1, cengkerik: 1, katak: 1 }; // saat bertindih bila loop
const MUSIC = { mula: ['lagu-mula', 1.5], cari: ['lagu-cari', 2], senja: ['lagu-senja', 2] };

/** Loop dengan dua sumber bertindih, jadi sambungan rakaman tak kedengaran. */
class Loop {
  constructor(ctx, buf, fade, out) {
    Object.assign(this, { ctx, buf, fade, on: true });
    this.g = ctx.createGain();
    this.g.gain.value = 0;
    this.g.connect(out);
    this.next = ctx.currentTime + 0.02;
    this.fill();
  }
  fill() {
    while (this.on && this.next < this.ctx.currentTime + 3) {
      const { ctx, buf, fade } = this;
      const t = this.next;
      const s = ctx.createBufferSource();
      const e = ctx.createGain();
      s.buffer = buf;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(1, t + fade);
      e.gain.setValueAtTime(1, t + buf.duration - fade);
      e.gain.linearRampToValueAtTime(0, t + buf.duration);
      s.connect(e).connect(this.g);
      s.start(t);
      s.stop(t + buf.duration);
      this.last = s;
      this.next = t + buf.duration - fade;
    }
  }
  to(v, k = 0.8) { this.g.gain.setTargetAtTime(v, this.ctx.currentTime, k); }
  stop() { if (!this.on) return; this.on = false; this.to(0, 0.5); const { g } = this; setTimeout(() => g.disconnect(), 3000); }
}

export class GameAudio {
  constructor() { this.ctx = null; this.vol = { bunyi: 1, muzik: 0.7 }; this.dusk = 0; this.scene = 'mula'; this.raw = {}; this.buf = {}; this.amb = {}; }
  /** Muat turun awal; decode hanya selepas user menyentuh skrin. */
  preload() { for (const n of [...SFX, ...Object.keys(AMBIENCE), 'lagu-mula']) this.grab(n); }
  grab(n) { return (this.raw[n] ||= fetch(`audio/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { delete this.raw[n]; return null; })); }
  async load(n) {
    if (this.buf[n]) return this.buf[n];
    const a = await this.grab(n);
    if (!a || !a.byteLength) return this.buf[n] || null;
    try { this.buf[n] = await this.ctx.decodeAudioData(a); } catch { /* sudah di-decode atau rosak */ }
    return this.buf[n] || null;
  }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC({ latencyHint: 'interactive' }));
    this.master = c.createDynamicsCompressor();
    this.master.threshold.value = -12;
    this.master.ratio.value = 3;
    this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.vol.bunyi; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.vol.muzik; this.mus.connect(this.master);
    this.duckG = c.createGain(); this.duckG.connect(this.mus);
    for (const n of SFX) this.load(n);
    for (const [n, fade] of Object.entries(AMBIENCE)) this.load(n).then((b) => { if (!b) return; const pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); pan.connect(this.sfx); this.amb[n] = new Loop(c, b, fade, pan); this.amb[n].pan = pan.pan; });
    this.timer = setInterval(() => this.tick(), 200);
  }
  setVol(k, v) { this.vol[k] = v; if (this.ctx) (k === 'bunyi' ? this.sfx : this.mus).gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  suspend(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }
  listener(x, z) { this.lx = x; this.lz = z; }

  play(n, { out = this.sfx, gain = 1, rate = 1, at = 0 } = {}) {
    const b = this.ctx && this.buf[n];
    if (!b) return 0;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    s.connect(g).connect(out);
    s.start(this.ctx.currentTime + at);
    return b.duration / rate;
  }
  /** Nod ruang: pan HRTF ikut arah sebenar, gain & lowpass ikut jarak. Utara = depan pendengar. */
  place(x, z, { gain = 1, cutoff = 16000, range = 0 } = {}) {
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
    const sp = Math.min(1, d / 2.5); // jarak dekat kurang dipan supaya tak melompat kiri-kanan
    const X = (dx / q) * sp * 2;
    const Z = (dz / q) * sp * 2 - (1 - sp);
    if (p.positionX) { p.positionX.value = X; p.positionY.value = 0.1; p.positionZ.value = Z; } else p.setPosition(X, 0.1, Z);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = Math.max(500, Math.min(cutoff, 16000) * (dz > 0 && d > 1 ? 1 - 0.8 * (dz / q) : 1)); // belakang lebih malap
    f.Q.value = 0.3;
    const g = c.createGain();
    g.gain.value = gain;
    g.connect(f).connect(p);
    // HRTF sahaja lemah untuk bunyi jauh dan speaker phone, jadi kuatkan beza kiri-kanan
    if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = (dx / q) * sp * 0.62; p.connect(s).connect(this.sfx); } else p.connect(this.sfx);
    return g;
  }

  meow(x, z, h, { tom = false, soft = false } = {}) {
    if (!this.ctx) return;
    const out = this.place(x, z, { gain: h.gain * (soft ? 0.5 : 1), cutoff: h.cutoff });
    if (soft) { this.play('meow-manja', { out, rate: rand(0.97, 1.05) }); return; }
    const set = tom ? OYEN : MEOW;
    const a = pick(set);
    const d = this.play(a, { out, rate: rand(0.98, 1.04) });
    if (!tom && Math.random() < 0.5) this.play(pick(set.filter((n) => n !== a)), { out, gain: 0.8, at: d + rand(0.2, 0.4) });
  }
  /** Panggilan budak: "pss pss pss" dua kali. Melur tinggi sikit daripada Awang. */
  callOut(girl) { for (const [at, gain] of [[0, 0.75], [0.62, 0.9]]) this.play('pspsps', { at, gain, rate: (girl ? 1.1 : 1) * rand(0.98, 1.02) }); }
  purr(at = 0) { this.play('purr', { at, gain: 0.55 }); }
  bell(x, z, range = 13) { if (this.ctx) this.play('loceng', { out: this.place(x, z, { gain: 0.9, range }), rate: rand(0.97, 1.05) }); }
  step(s) { this.play(pick(STEPS[s] || STEPS.tanah), { gain: s === 'kayu' ? 0.45 : 0.3, rate: rand(0.92, 1.1) }); }
  rustle(kind) {
    if (kind === 'semak' || kind === 'pisang') this.play('selongkar-daun', { gain: 0.95, rate: rand(0.95, 1.08) });
    else { this.play('selongkar-kayu', { gain: 0.8 }); for (const t of [0.12, 0.42, 0.7]) this.play('ketuk', { gain: rand(0.3, 0.5), at: t, rate: rand(0.8, 1.1) }); }
  }
  cluck(x, z, scared) { if (this.ctx) this.play(scared ? 'ayam-takut' : pick(['ayam1', 'ayam2']), { out: this.place(x, z, { gain: scared ? 0.5 : 0.35, range: 20 }), rate: rand(0.95, 1.1) }); }
  rooster(x, z) { if (!this.ctx) return; const go = () => this.play('kokok', { out: this.place(x, z, { gain: 0.8, range: 70 }) }); if (!go()) setTimeout(go, 700); }
  pick(big) { this.play(big ? 'jumpa' : 'guli', { gain: 0.5 }); }
  win() { this.play('menang', { gain: 0.7 }); }
  nope() { this.play('kosong', { gain: 0.35, rate: 0.84 }); }
  ui() { this.play('ui', { gain: 0.4 }); }
  book() { this.play('buku', { gain: 0.6 }); }
  talk() { this.play('sapa', { gain: 0.3 }); }
  beduk(n = 3, v = 1) { for (let i = 0; i < n; i++) this.play('beduk', { gain: v, at: i * 0.78, rate: rand(0.99, 1.01) }); }

  tick() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    // lagu ikut babak; senja ada lagu sendiri
    const want = this.scene === 'mula' ? 'mula' : this.dusk > 0.7 ? 'senja' : 'cari';
    if (want !== this.want) {
      this.want = want;
      const [file, fade] = MUSIC[want];
      this.load(file).then((b) => { if (!b) { this.want = null; return; } if (this.want !== want) return; this.song?.stop(); this.song = new Loop(c, b, fade, this.duckG); this.song.to(0.9, 0.9); });
      if (want === 'mula') this.grab(MUSIC.cari[0]);
      if (want === 'cari') this.grab(MUSIC.senja[0]);
    }
    this.song?.fill();
    const A = this.amb;
    for (const k in A) A[k].fill();
    const late = Math.max(0, (this.dusk - 0.45) / 0.55);
    A.burung?.to(0.28 * Math.max(0, 1 - this.dusk * 1.15));
    A.angin?.to(0.07);
    A.cengkerik?.to(0.3 * late);
    const dx = riverX(this.lz || 0) - (this.lx || 0);
    const near = Math.max(0, 1 - Math.abs(dx) / 15);
    const side = Math.max(-0.8, Math.min(0.8, dx / 8));
    A.sungai?.to(near * near * 0.45, 0.3);
    A.katak?.to(near * late * 0.32, 0.5);
    for (const k of ['sungai', 'katak']) A[k]?.pan?.setTargetAtTime(side, c.currentTime, 0.3);
  }
  /** Turunkan muzik dan ambience seketika supaya sahutan kucing jelas. */
  duck(sec = 2.6) { if (!this.ctx) return; const g = this.duckG.gain; const t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.18, t, 0.12); g.setTargetAtTime(1, t + sec, 0.7); }
}
