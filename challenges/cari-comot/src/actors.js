// Watak, haiwan, zarah dan penanda dalam dunia.
import * as THREE from 'three';
import { Kit, mat4 } from './kit.js';
import { makeMat, softTex, U } from './materials.js';
import { rng, walkY, resolve, REBAN } from './layout.js';

const skinMat = makeMat({ hole: false, rim: 0.55, lift: 0.14 });
const leafMat = makeMat({ hole: false, double: true, rim: 0.3 });
const part = (fn) => {
  const k = new Kit();
  fn(k);
  const m = new THREE.Mesh(k.geo(), skinMat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
const pivot = (parent, x, y, z, mesh) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(mesh); parent.add(g); return g; };

const LOOKS = {
  awang: { skin: '#c98d5e', top: '#e9482f', stripe: '#fff3dc', bottom: '#2f4f8f', hair: '#231812', style: 'boy', s: 1 },
  melur: { skin: '#d39a6a', top: '#e9608a', stripe: '#ffd9e6', bottom: '#f2b93b', hair: '#2a1a14', style: 'girl', s: 1 },
  mak: { skin: '#cc9263', top: '#2f8f83', stripe: '#f4d98a', bottom: '#8d3b4f', hair: '#f6e7c8', style: 'tudung', s: 1.3 },
  tokwan: { skin: '#b67d52', top: '#f4efe0', stripe: '#d9d0b8', bottom: '#3f6b57', hair: '#e9e6df', style: 'semutar', s: 1.28 },
  kiah: { skin: '#c68b5d', top: '#8b5fbf', stripe: '#e8d2ff', bottom: '#e08a2d', hair: '#e2607a', style: 'tudung', s: 1.25 },
  mail: { skin: '#b9824f', top: '#3f7fbf', stripe: '#dcecff', bottom: '#6b3f2a', hair: '#1d1a18', style: 'songkok', s: 1.32 },
};

export function person(id) {
  const L = LOOKS[id];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const gown = ['girl', 'tudung'].includes(L.style);
  const sarong = gown || ['semutar', 'songkok'].includes(L.style);
  const legH = 0.42;
  const leg = () => part((k) => {
    k.cyl(0, -0.2, 0, 0.055, 0.075, 0.4, L.skin, { seg: 10 });
    if (!sarong) k.cyl(0, -0.08, 0, 0.11, 0.115, 0.22, L.bottom, { seg: 12, ao: 0.15 });
    k.ball(0, -0.395, 0.035, 0.075, L.skin, { sx: 0.8, sy: 0.5, sz: 1.35, seg: 10 });
    k.box(0, -0.425, 0.035, 0.13, 0.025, 0.24, L.style === 'girl' ? '#e9608a' : '#3a78b8');
    k.rod([-0.05, -0.385, 0.05], [0, -0.36, 0.11], 0.012, '#fff3dc', { seg: 4 });
    k.rod([0.05, -0.385, 0.05], [0, -0.36, 0.11], 0.012, '#fff3dc', { seg: 4 });
  });
  const lL = pivot(body, -0.095, legH, 0, leg());
  const lR = pivot(body, 0.095, legH, 0, leg());
  const torso = new THREE.Group();
  torso.position.y = legH;
  body.add(torso);
  torso.add(part((k) => {
    if (sarong) k.cyl(0, -0.12, 0, gown ? 0.255 : 0.2, 0.17, 0.42, L.bottom, { seg: 18, ao: 0.25 });
    if (gown) { k.cyl(0, 0.17, 0, 0.245, 0.14, 0.42, L.top, { seg: 18, ao: 0.15 }); k.cyl(0, -0.03, 0, 0.25, 0.243, 0.035, L.stripe, { seg: 18 }); } else {
      k.cyl(0, 0.17, 0, 0.19, 0.15, 0.36, L.top, { seg: 18, ao: 0.12 });
      if (L.style === 'boy') for (const y of [0.07, 0.17, 0.27]) k.cyl(0, y, 0, 0.19 - y * 0.085, 0.187 - y * 0.085, 0.045, L.stripe, { seg: 18 });
      k.ball(0, 0.02, 0, 0.187, L.top, { sy: 0.5 });
    }
    if (sarong && !gown) for (let i = 0; i < 6; i++) { const a = i * 1.047; k.rod([Math.cos(a) * 0.177, 0.06, Math.sin(a) * 0.177], [Math.cos(a) * 0.203, -0.32, Math.sin(a) * 0.203], 0.009, L.stripe, { seg: 4 }); }
    if (gown) for (let i = 0; i < 14; i++) { const a = i * 2.4; const y = 0.02 + (i % 5) * 0.06; const rr = 0.226 - y * 0.2; k.ball(Math.cos(a) * rr, y + 0.02, Math.sin(a) * rr, 0.021, i % 2 ? L.stripe : '#fff7e2', { seg: 6 }); }
    k.ball(0, 0.35, 0, 0.145, L.top, { sy: 0.45 });
    k.cyl(0, 0.4, 0, 0.065, 0.06, 0.1, L.skin);
  }));
  const arm = (q) => part((k) => {
    k.rod([0, 0.01, 0], [q * 0.06, -0.15, 0], 0.062, L.top, { r1: 0.068, seg: 10 });
    k.ball(0, 0, 0, 0.066, L.top, { seg: 10 });
    k.rod([q * 0.05, gown ? -0.2 : -0.12, 0], [q * 0.085, -0.29, 0.01], 0.042, gown ? L.top : L.skin, { r1: 0.046, seg: 8 });
    k.ball(q * 0.09, -0.32, 0.012, 0.052, L.skin, { seg: 10 });
  });
  const aL = pivot(torso, -0.165, 0.31, 0, arm(-1));
  const aR = pivot(torso, 0.165, 0.31, 0, arm(1));
  const head = new THREE.Group();
  head.position.y = 0.44;
  torso.add(head);
  head.add(part((k) => {
    const R = 0.25;
    k.ball(0, 0.2, 0, R, L.skin, { sy: 0.95, sz: 0.94, seg: 24 });
    for (const q of [-1, 1]) {
      k.ball(q * 0.092, 0.2, 0.213, 0.031, '#1d1310', { sy: 1.35, sz: 0.5, seg: 10 });
      k.ball(q * 0.092 + 0.01, 0.217, 0.226, 0.0105, '#ffffff', { seg: 6 });
      k.ball(q * 0.155, 0.135, 0.178, 0.04, '#e8745c', { sz: 0.35, sy: 0.7, seg: 10 });
      k.rod([q * 0.06, 0.262, 0.222], [q * 0.125, 0.268, 0.2], 0.009, L.style === 'semutar' ? '#e9e6df' : '#2a1a14', { seg: 4 });
      if (!['tudung'].includes(L.style)) k.ball(q * 0.245, 0.185, 0, 0.045, L.skin, { sx: 0.6, seg: 8 });
    }
    k.ball(0, 0.16, 0.238, 0.02, new THREE.Color(L.skin).multiplyScalar(0.85), { seg: 8 });
    k.ball(0, 0.098, 0.21, 0.034, '#8c3a33', { sy: 0.42, sz: 0.5, seg: 10 });
    if (L.style === 'boy' || L.style === 'girl' || L.style === 'songkok') {
      k.ball(0, 0.245, -0.03, 0.262, L.hair, { sy: 0.9, seg: 22 });
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; k.ball(Math.sin(a) * 0.19, 0.365 - Math.abs(a) * 0.045, 0.14 + Math.cos(a) * 0.045, 0.066, L.hair, { sy: 0.75, seg: 8 }); }
      if (L.style === 'boy') for (const [x, z] of [[0.02, -0.02], [-0.05, 0.02], [0.06, 0.03]]) k.rod([x, 0.44, z], [x * 2.2, 0.53, z - 0.03], 0.03, L.hair, { r1: 0.004, seg: 6 });
    }
    if (L.style === 'girl') for (const q of [-1, 1]) {
      k.ball(q * 0.25, 0.3, -0.06, 0.05, '#ffd24a', { seg: 8 });
      k.ball(q * 0.31, 0.24, -0.07, 0.083, L.hair, { sy: 1.15, seg: 10 });
      k.ball(q * 0.33, 0.13, -0.07, 0.062, L.hair, { sy: 1.25, seg: 10 });
      k.ball(q * 0.335, 0.05, -0.065, 0.035, L.hair, { sy: 1.2, seg: 8 });
    }
    if (L.style === 'tudung') {
      k.ball(0, 0.215, -0.035, 0.283, L.hair, { seg: 22 });
      k.ball(0, 0.02, 0.01, 0.215, L.hair, { sy: 0.62, seg: 18 });
      k.cyl(0, -0.06, -0.01, 0.25, 0.17, 0.2, L.hair, { seg: 18 });
      k.ball(0, 0.18, 0.045, 0.23, L.skin, { seg: 20 });
    }
    if (L.style === 'semutar') { k.ball(0, 0.25, -0.03, 0.258, '#d9d4c8', { sy: 0.85 }); for (let i = 0; i < 3; i++) k.add(new THREE.TorusGeometry(0.235 - i * 0.03, 0.05, 8, 22), ['#c8413a', '#f4ead2', '#c8413a'][i], mat4(0, 0.33 + i * 0.05, -0.02, Math.PI / 2 - 0.12)); k.ball(0, 0.08, 0.19, 0.075, '#f1eee6', { sy: 0.9, sz: 0.6 }); }
    if (L.style === 'songkok') { k.cyl(0, 0.41, -0.02, 0.222, 0.2, 0.17, '#15131a', { seg: 22 }); k.ball(0, 0.15, 0.232, 0.05, '#1d1a18', { sy: 0.3, sz: 0.4 }); }
  }));
  const hold = new THREE.Group();
  hold.position.set(0, 0.16, 0.24);
  torso.add(hold);
  root.scale.setScalar(L.s);
  let ph = Math.random() * 6;
  let amp = 0;
  return {
    root, head, hold, callT: 0, carry: false, bend: 0, sit: false, wave: 0,
    animate(dt, speed, t) {
      amp += ((speed > 0.2 ? Math.min(1, speed / 4) : 0) - amp) * Math.min(1, dt * 12);
      ph += dt * (4 + speed * 2.1);
      const s = Math.sin(ph) * amp;
      lL.rotation.x = s * 0.95;
      lR.rotation.x = -s * 0.95;
      body.position.y = Math.abs(Math.cos(ph)) * 0.05 * amp;
      torso.rotation.z = Math.cos(ph) * 0.04 * amp;
      torso.scale.y = 1 + Math.sin(t * 2.2 + L.s * 9) * 0.008;
      this.callT = Math.max(0, this.callT - dt);
      const call = Math.min(1, this.callT * 4);
      const bend = this.bend;
      torso.rotation.x = 0.07 * amp + bend * 0.75 - call * 0.1;
      if (this.carry) { aL.rotation.set(-1.25, 0, 0.5); aR.rotation.set(-1.25, 0, -0.5); } else {
        aL.rotation.set(-s * 0.85 - call * 2.25 - bend * 1.2 + Math.sin(t * 18) * bend * 0.3, 0, -0.08 + call * 0.55);
        aR.rotation.set(s * 0.85 - call * 2.25 - bend * 1.2 - Math.sin(t * 18) * bend * 0.3 - this.wave * 2.4, 0, 0.08 - call * 0.55 + this.wave * Math.sin(t * 9) * 0.35);
      }
      head.rotation.x = -call * 0.22 + bend * 0.1 + Math.sin(t * 1.6 + L.s * 5) * 0.02;
      head.rotation.z = Math.sin(t * 0.9 + L.s * 7) * 0.03 * (1 - amp);
    },
  };
}

export function cat(tom = false) {
  const root = new THREE.Group();
  const W = tom ? '#e8943c' : '#fbf3e4';
  const O = tom ? '#c46f22' : '#e9963f';
  const G = tom ? '#fff0d8' : '#6d6259';
  const body = part((k) => {
    k.ball(0, 0.2, 0, 0.13, W, { sz: 1.55, sy: 0.95, seg: 18 });
    k.ball(0.035, 0.245, -0.07, 0.11, O, { sx: 0.95, sy: 0.72, sz: 0.95, seg: 14 });
    k.ball(-0.06, 0.25, 0.07, 0.085, G, { sx: 0.8, sy: 0.72, sz: 0.9, seg: 12 });
    if (tom) for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.125, 0.014, 5, 16, Math.PI), O, mat4(0, 0.215, -0.13 + i * 0.085));
  });
  root.add(body);
  const head = new THREE.Group();
  head.position.set(0, 0.3, 0.2);
  root.add(head);
  head.add(part((k) => {
    k.ball(0, 0.04, 0, 0.13, W, { sx: 1.08, sy: 0.92, seg: 20 });
    k.ball(0.06, 0.085, -0.012, 0.096, O, { sy: 0.85, seg: 14 });
    k.ball(-0.065, 0.085, -0.02, 0.09, G, { sy: 0.85, seg: 14 });
    for (const q of [-1, 1]) {
      k.cyl(q * 0.082, 0.165, -0.01, 0.055, 0.004, 0.11, q > 0 ? O : G, { seg: 8, rz: -q * 0.22 });
      k.cyl(q * 0.08, 0.158, 0.014, 0.035, 0.003, 0.08, '#f2a0a0', { seg: 8, rz: -q * 0.22 });
      k.ball(q * 0.054, 0.045, 0.108, 0.027, '#2c3a1a', { sy: 1.2, sz: 0.55, seg: 12 });
      k.ball(q * 0.054 + 0.008, 0.058, 0.121, 0.009, '#ffffff', { seg: 6 });
      for (let i = -1; i <= 1; i++) k.rod([q * 0.05, -0.002, 0.118], [q * 0.17, 0.002 + i * 0.022, 0.1], 0.0022, '#fffaf0', { seg: 3 });
    }
    k.ball(0, 0, 0.115, 0.04, '#fffaf0', { sx: 1.3, sy: 0.75, sz: 0.6, seg: 10 });
    k.ball(0, 0.016, 0.139, 0.014, '#e2737a', { sy: 0.75, seg: 8 });
    k.add(new THREE.TorusGeometry(0.088, 0.017, 6, 20), '#d9303e', mat4(0, -0.055, -0.03, Math.PI / 2 - 0.4));
    k.ball(0, -0.09, 0.066, 0.028, '#f4c33c', { seg: 10 });
  }));
  const legs = [[-0.065, 0.13], [0.065, 0.13], [-0.065, -0.13], [0.065, -0.13]].map(([x, z], i) => pivot(root, x, 0.15, z, part((k) => { k.cyl(0, -0.065, 0, 0.032, 0.04, 0.14, i === 1 ? O : W, { seg: 8 }); k.ball(0, -0.13, 0.012, 0.04, '#fffaf0', { sy: 0.6, seg: 8 }); })));
  const tail = [];
  let p = root;
  for (let i = 0; i < 6; i++) {
    const s = pivot(p, 0, i ? 0.062 : 0.23, i ? 0 : -0.19, part((k) => k.ball(0, 0.03, 0, 0.034 - i * 0.0025, i > 3 ? O : W, { sy: 1.5, seg: 8 })));
    tail.push(s);
    p = s;
  }
  root.scale.setScalar(tom ? 1.75 : 1.15);
  return {
    root, head, mode: 'sit',
    animate(t, run = 0) {
      const sit = this.mode === 'sit';
      const held = this.mode === 'held';
      body.rotation.x = sit ? -0.55 : 0;
      body.position.y = sit ? 0.03 : run ? Math.abs(Math.sin(t * 16)) * 0.06 : 0;
      head.position.set(0, sit ? 0.4 : 0.3, sit ? 0.13 : 0.2);
      head.rotation.set(Math.sin(t * 1.3) * 0.08, Math.sin(t * 0.7) * 0.35 * (held ? 0.5 : 1), Math.sin(t * 0.9) * 0.1);
      legs.forEach((l, i) => { l.rotation.x = run ? Math.sin(t * 20 + (i > 1 ? 2.4 : 0) + (i % 2) * 0.5) * 0.95 : held ? 0.9 : sit && i > 1 ? -0.5 : 0; });
      tail.forEach((s, i) => { s.rotation.x = (i ? 0.16 : sit ? -1.2 : -0.7) + Math.sin(t * 2 - i * 0.5) * 0.08; s.rotation.z = Math.sin(t * 2.4 - i * 0.6) * 0.18; });
    },
  };
}

function chickenMesh(c) {
  return part((k) => {
    k.ball(0, 0.24, 0, 0.14, c[0], { sz: 1.3, seg: 14, top: c[1] });
    for (let i = -2; i <= 2; i++) k.ball(i * 0.03, 0.36, -0.2, 0.05, c[2], { sy: 2.2, sz: 1, rx: -0.5, seg: 8 });
    k.ball(0, 0.4, 0.14, 0.075, c[1], { seg: 12 });
    k.rod([0, 0.28, 0.09], [0, 0.4, 0.13], 0.07, c[1], { r1: 0.055 });
    k.ball(0, 0.475, 0.14, 0.035, '#d9303e', { sz: 1.5, seg: 8 });
    k.ball(0, 0.345, 0.2, 0.022, '#d9303e', { sy: 1.3, seg: 8 });
    k.cyl(0, 0.4, 0.225, 0.022, 0.002, 0.06, '#eaa63a', { rx: Math.PI / 2, seg: 6 });
    for (const q of [-1, 1]) { k.ball(q * 0.055, 0.415, 0.175, 0.012, '#15100c', { seg: 6 }); k.ball(q * 0.12, 0.25, -0.01, 0.085, c[2], { sx: 0.4, sz: 1.4, seg: 10 }); k.rod([q * 0.05, 0.12, 0], [q * 0.05, 0, 0.02], 0.012, '#eaa63a', { seg: 4 }); k.box(q * 0.05, 0.008, 0.035, 0.05, 0.012, 0.08, '#eaa63a'); }
  });
}
export class Flock {
  constructor(scene, audio) {
    const r = rng(31);
    const cols = [['#b5532a', '#e0822f', '#1f4b42'], ['#f5efe0', '#ffffff', '#d8cbb0'], ['#7a4a2c', '#a8683a', '#54301d'], ['#33302e', '#54504c', '#1c1a19'], ['#c98a46', '#e6b06a', '#8a5a2c'], ['#f5efe0', '#fffaf0', '#c9b89a']];
    this.audio = audio;
    this.birds = cols.map((c, i) => {
      const m = chickenMesh(c);
      m.scale.setScalar(i ? 1 : 1.3);
      scene.add(m);
      const x = REBAN.x + 2.5 + r() * 5;
      const z = REBAN.z + 1.5 + (r() - 0.5) * 5;
      return { m, x, z, a: r() * 6, tx: x, tz: z, wait: r() * 3, hop: 0, peck: 0, flee: 0 };
    });
  }
  update(dt, t, pl) {
    for (const b of this.birds) {
      const d = Math.hypot(b.x - pl.x, b.z - pl.z);
      if (d < 1.7 && b.flee <= 0) {
        b.flee = 1.1;
        const a = Math.atan2(b.z - pl.z, b.x - pl.x) + (Math.random() - 0.5);
        b.tx = b.x + Math.cos(a) * 4;
        b.tz = b.z + Math.sin(a) * 4;
        this.audio.cluck(b.x, b.z, true);
      }
      b.flee -= dt;
      const dx = b.tx - b.x;
      const dz = b.tz - b.z;
      const l = Math.hypot(dx, dz);
      const sp = b.flee > 0 ? 4.6 : 0.9;
      let hop = 0;
      if (l > 0.12) {
        const [nx, nz] = resolve(b.x + (dx / l) * sp * dt, b.z + (dz / l) * sp * dt, b.x, b.z, 0.2);
        if (Math.hypot(nx - b.x, nz - b.z) < sp * dt * 0.3) b.tx = b.x, b.tz = b.z;
        b.x = nx; b.z = nz;
        b.a = Math.atan2(dx, dz);
        hop = Math.abs(Math.sin(t * sp * 7)) * (b.flee > 0 ? 0.16 : 0.03);
        b.peck = 0;
      } else if ((b.wait -= dt) < 0) {
        b.wait = 1 + Math.random() * 3.5;
        if (Math.random() < 0.5) { b.tx = REBAN.x + 1 + Math.random() * 7; b.tz = REBAN.z - 2 + Math.random() * 7; } else b.peck = 1;
        if (Math.random() < 0.25 && d < 14) this.audio.cluck(b.x, b.z);
      }
      b.m.position.set(b.x, hop, b.z);
      b.m.rotation.set(b.peck ? Math.max(0, Math.sin(t * 9)) * 0.55 : 0, b.a, 0);
    }
  }
}

/** Serpihan daun / debu / hati. */
export class Bits {
  constructor(scene, n = 130) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.09, 0, 0.05, 0, 0, 0, 0.11, 0.02, -0.05, 0, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array(12).fill(1), 3));
    g.setAttribute('aSway', new THREE.Float32BufferAttribute([0, 0, 0, 0], 1));
    this.im = new THREE.InstancedMesh(g, leafMat, n);
    this.im.frustumCulled = false;
    this.p = Array.from({ length: n }, () => ({ life: 0 }));
    this.i = 0;
    this.o = new THREE.Object3D();
    const c = new THREE.Color('#fff');
    for (let i = 0; i < n; i++) this.im.setColorAt(i, c);
    scene.add(this.im);
  }
  burst(x, y, z, n, cols, power = 1) {
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const q = this.p[this.i];
      const a = Math.random() * 6.28;
      const v = (0.8 + Math.random() * 2) * power;
      Object.assign(q, { x, y: y + Math.random() * 0.4, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (1.6 + Math.random() * 2.4) * power, life: 1.1 + Math.random() * 0.8, r: Math.random() * 6, s: 0.7 + Math.random() * 0.8 });
      this.im.setColorAt(this.i, c.set(cols[(Math.random() * cols.length) | 0]));
      this.i = (this.i + 1) % this.p.length;
    }
    this.im.instanceColor.needsUpdate = true;
  }
  update(dt) {
    this.p.forEach((q, i) => {
      if (q.life > 0) {
        q.life -= dt;
        q.vy -= 6.5 * dt;
        q.vx *= 1 - 2 * dt; q.vz *= 1 - 2 * dt; q.vy = Math.max(q.vy, -1.1);
        q.x += q.vx * dt; q.y = Math.max(0.03, q.y + q.vy * dt); q.z += q.vz * dt; q.r += dt * 5;
        this.o.position.set(q.x, q.y, q.z);
        this.o.rotation.set(q.r, q.r * 0.7, q.r * 1.3);
        this.o.scale.setScalar(q.s * Math.min(1, q.life * 2));
      } else this.o.scale.setScalar(0);
      this.o.updateMatrix();
      this.im.setMatrixAt(i, this.o.matrix);
    });
    this.im.instanceMatrix.needsUpdate = true;
  }
}

/** Kunang-kunang (senja) dan debu cahaya (petang). */
export class Motes {
  constructor(scene, lite) {
    this.n = lite ? 70 : 140;
    this.seed = Array.from({ length: this.n }, (_, i) => [Math.random() * 6.28, Math.random() * 24 - 12, Math.random() * 20 - 10, 0.5 + Math.random() * 2.2, Math.random()]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.n * 3), 3));
    this.m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.34, map: softTex(), vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    this.m.frustumCulled = false;
    scene.add(this.m);
    this.day = new THREE.Color('#ffdf9a');
    this.night = new THREE.Color('#d8ff5a');
  }
  update(t, f, dusk) {
    const p = this.m.geometry.attributes.position;
    const c = this.m.geometry.attributes.color;
    this.m.material.size = 0.1 + dusk * 0.28;
    for (let i = 0; i < this.n; i++) {
      const [a, sx, sz, sp, q] = this.seed[i];
      const wrap = (v, r) => ((((v % r) + r) % r) - r / 2);
      const x = f.x + wrap(sx + Math.sin(t * 0.3 * sp + a) * 1.5 + t * 0.12 - f.x, 24);
      const z = f.z + wrap(sz + Math.cos(t * 0.23 * sp + a * 2) * 1.5 - f.z, 22);
      p.setXYZ(i, x, 0.5 + q * 1.8 + Math.sin(t * sp + a) * 0.3, z);
      const blink = dusk > 0.05 ? Math.pow(Math.max(0, Math.sin(t * (0.9 + sp * 0.5) + a * 3)), 3) * dusk * 1.5 : 0;
      const d = (1 - dusk) * 0.28 * (0.5 + 0.5 * Math.sin(t * sp + a));
      c.setXYZ(i, this.day.r * d + this.night.r * blink, this.day.g * d + this.night.g * blink, this.day.b * d + this.night.b * blink);
    }
    p.needsUpdate = c.needsUpdate = true;
  }
}

export class Butterflies {
  constructor(scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0.16, 0, 0.13, 0.12, 0, 0, 0, 0, -0.03, 0.12, 0, 0, 0.11, 0, -0.12], 3));
    this.list = Array.from({ length: 9 }, (_, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: ['#ffd84a', '#fff4dc', '#ff8a3c', '#7fc6ff'][i % 4], side: THREE.DoubleSide });
      const o = new THREE.Group();
      const a = new THREE.Mesh(g, mat);
      const b = new THREE.Mesh(g, mat);
      b.scale.x = -1;
      o.add(a, b);
      scene.add(o);
      return { o, a, b, s: i * 1.7 };
    });
    this.home = [[-7, 20.5], [2, 19.5], [3, -7], [-10.6, 18.5], [-29, 7], [22, 20], [-5, -25], [1, -28], [8, 21]];
  }
  update(t, day) {
    this.list.forEach(({ o, a, b, s }, i) => {
      o.visible = day > 0.15;
      const [hx, hz] = this.home[i];
      const x = hx + Math.sin(t * 0.4 + s) * 2.4 + Math.sin(t * 1.3 + s) * 0.5;
      const z = hz + Math.cos(t * 0.33 + s * 2) * 1.8 + Math.cos(t * 1.1 + s) * 0.4;
      o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z) || 0;
      o.position.set(x, 1 + Math.sin(t * 2.1 + s) * 0.35, z);
      a.rotation.z = Math.sin(t * 17 + s) * 1.05;
      b.rotation.z = -a.rotation.z;
    });
  }
}

/** Cakera atas tanah di kaki pemain: gelombang panggilan, arah sahutan dan anak panah pulang. */
export class Pulse {
  constructor(scene) {
    this.u = { uT: { value: 9 }, uR: { value: 9 }, uA: { value: 0 }, uS: { value: 0.3 }, uHome: { value: 0 }, uHA: { value: 0 }, uTime: U.uTime };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 p; uniform float uT,uR,uA,uS,uHome,uHA,uTime;
float band(float d,float r,float w){ return smoothstep(w,0.,abs(d-r)); }
float ad(float a,float b){ float d = mod(a-b+3.14159,6.28318)-3.14159; return abs(d); }
void main(){
  float d = length(p), a = atan(p.y,p.x); vec4 c = vec4(0.);
  float k = 0.;
  for(int i=0;i<3;i++){ float tt = uT-float(i)*.16; if(tt>0.) k += band(d, tt*6.4, .05+tt*.05)*max(0.,1.-tt/.95)*.75; }
  c = vec4(1.,.985,.94, k);
  float ar = 0.;
  if(uR < 2.6){
    float env = smoothstep(0.,.12,uR)*smoothstep(2.6,1.5,uR);
    float m = smoothstep(uS, uS*.55, ad(a,uA));
    for(int i=0;i<4;i++){ float r = 1.25+float(i)*.5; ar += band(d, r, .15)*smoothstep(float(i)*.14,float(i)*.14+.12,uR)*(.85+.15*sin(uR*11.-float(i)*1.5)); }
    ar *= m*env;
  }
  c = mix(c, vec4(1.,.78,.16,1.), clamp(ar*1.2,0.,1.));
  vec2 h = vec2(cos(uHome),sin(uHome)); float u = dot(p,h), v = abs(dot(p,vec2(-h.y,h.x)));
  float z = 1.42+.1*sin(uTime*4.);
  float ch = smoothstep(.17,.1,abs((u-z)+v*.95))*step(v,.5);
  c = mix(c, vec4(1.,.80,.25,1.), ch*uHA);
  if(c.a<.01) discard; gl_FragColor = c;
  #include <colorspace_fragment>
}` }));
    this.m.renderOrder = 5;
    scene.add(this.m);
  }
  call() { this.u.uT.value = 0; }
  reply(angle, spread) { this.u.uR.value = 0; this.u.uA.value = angle; this.u.uS.value = spread; }
  home(angle, k) { this.u.uHome.value = angle; this.u.uHA.value += (k - this.u.uHA.value) * 0.1; }
  update(dt, x, y, z) { this.u.uT.value += dt; this.u.uR.value += dt; this.m.position.set(x, y + 0.06, z); }
}

// ------------------------------------------------------------------ benda kecil
let pawTex;
function paw() {
  if (pawTex) return pawTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  const e = (x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  e(32, 42, 13, 11); e(13, 28, 6, 8, -0.4); e(25, 16, 6, 9, -0.1); e(40, 16, 6, 9, 0.1); e(52, 28, 6, 8, 0.4);
  return (pawTex = new THREE.CanvasTexture(c));
}
export function pawTrail(ax, az, bx, bz, steps) {
  const g = new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: paw(), color: '#3a2412', transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), steps);
  const a = Math.atan2(bx - ax, bz - az);
  const len = Math.hypot(bx - ax, bz - az);
  const o = new THREE.Object3D();
  for (let i = 0; i < steps; i++) {
    const d = (i + 0.5) * 0.46;
    const q = i % 2 ? 0.13 : -0.13;
    const x = ax + ((bx - ax) / len) * d + Math.cos(a) * q + Math.sin(i * 0.8) * 0.1;
    const z = az + ((bz - az) / len) * d - Math.sin(a) * q;
    const y = walkY(x, z);
    o.position.set(x, y + 0.025, z);
    o.rotation.y = a + Math.PI + Math.sin(i) * 0.15;
    o.scale.setScalar(y < -0.1 ? 0 : 1 - (i / steps) * 0.45);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.frustumCulled = false;
  return m;
}

function glint(color, s) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  sp.scale.setScalar(s);
  return sp;
}
export function clueItem(kind) {
  const o = new THREE.Group();
  o.add(part((k) => {
    if (kind === 'tapak') { k.ball(0, 0.03, 0, 0.16, '#6b4a2c', { sy: 0.14 }); k.ball(0, 0.05, 0.03, 0.06, '#3a2412', { sy: 0.3 }); for (let i = 0; i < 4; i++) k.ball(-0.07 + i * 0.047, 0.05, -0.05 - (i % 3 ? 0.02 : 0), 0.024, '#3a2412', { sy: 0.5, seg: 8 }); }
    if (kind === 'bulu') for (let i = 0; i < 12; i++) { const a = i * 2.4; k.ball(Math.cos(a) * 0.08, 0.08 + (i % 4) * 0.03, Math.sin(a) * 0.08, 0.055, i % 3 ? '#fff8ea' : '#e9963f', { sx: 1.5, seg: 8, ry: a }); }
    if (kind === 'tulang') { k.rod([-0.18, 0.06, 0], [0.16, 0.06, 0], 0.016, '#fffaf0'); for (let i = 0; i < 5; i++) k.rod([-0.1 + i * 0.05, 0.06, -0.07 + i * 0.006], [-0.1 + i * 0.05, 0.06, 0.07 - i * 0.006], 0.01, '#fffaf0', { seg: 4 }); k.ball(-0.2, 0.06, 0, 0.065, '#f4ead2', { sz: 0.9, sy: 0.6, sx: 1.2 }); k.ball(-0.21, 0.1, 0.02, 0.014, '#2a1a14', { seg: 6 }); k.poly([[0.15, 0.06, 0], [0.26, 0.07, -0.08], [0.22, 0.07, 0], [0.26, 0.07, 0.08]], '#f4ead2'); }
    if (kind === 'benang') { k.ball(0, 0.13, 0, 0.13, '#2b62b8', { top: '#5a93e0' }); for (let i = 0; i < 5; i++) k.add(new THREE.TorusGeometry(0.13, 0.012, 5, 20), '#8fb9f2', mat4(0, 0.13, 0, i * 0.6, i * 1.1)); for (let i = 0; i < 9; i++) k.rod([0.1 + i * 0.05, 0.02, Math.sin(i) * 0.07], [0.15 + i * 0.05, 0.02, Math.sin(i + 1) * 0.07], 0.011, '#5a93e0', { seg: 4 }); }
    if (kind === 'susu') { k.cyl(0, 0.06, 0, 0.1, 0.17, 0.11, '#f8f4e8', { seg: 20 }); k.add(new THREE.TorusGeometry(0.17, 0.014, 6, 24), '#1f4fa3', mat4(0, 0.115, 0, Math.PI / 2)); k.cyl(0, 0.1, 0, 0.13, 0.13, 0.01, '#ffffff', { seg: 18 }); k.ball(0.22, 0.01, 0.1, 0.08, '#ffffff', { sy: 0.1 }); }
  }));
  o.scale.setScalar(1.5);
  const s = glint('#ffe28a', 0.9);
  s.position.y = 0.25;
  o.add(s);
  o.userData.s = s;
  return o;
}
export function marble(i) {
  const o = new THREE.Group();
  const cols = [['#2b8fd9', '#f4f0e0'], ['#e5484d', '#ffd84a'], ['#2fa36b', '#f4f0e0'], ['#f08a24', '#3b5fc4'], ['#9a5fd0', '#ffd84a']][i % 5];
  o.add(part((k) => { k.ball(0, 0.13, 0, 0.13, cols[0], { top: new THREE.Color(cols[0]).lerp(new THREE.Color('#fff'), 0.45) }); k.add(new THREE.TorusGeometry(0.127, 0.014, 6, 24), cols[1], mat4(0, 0.13, 0, 0.9, 0.5)); k.ball(-0.045, 0.215, 0.05, 0.026, '#ffffff', { seg: 8 }); }));
  const s = glint(cols[0], 0.8);
  s.position.y = 0.15;
  o.add(s);
  o.userData.s = s;
  return o;
}
export const ping = (o, t, near) => { o.userData.s.material.opacity = 0.35 + 0.3 * Math.sin(t * 4) + near * 0.3; o.userData.s.scale.setScalar(0.7 + 0.25 * Math.sin(t * 4) + near * 0.3); };
