// Perjalanan cahaya dari petang keemasan ke senja.
import * as THREE from 'three';
import { U } from './materials.js';

const c = (h) => new THREE.Color(h);
const KEYS = [
  { t: 0.0, el: 40, sun: c('#ffe3b0'), I: 3.5, sky: c('#a9cfe6'), gnd: c('#a3a063'), H: 1.45, fog: c('#d8dfc8'), top: c('#4d8fc4'), mid: c('#a9cfe0'), low: c('#f6e2b4'), glow: 0, exp: 0.98 },
  { t: 0.4, el: 27, sun: c('#ffce85'), I: 3.6, sky: c('#a8bfd2'), gnd: c('#a98f58'), H: 1.25, fog: c('#ebd3a4'), top: c('#4a7fb5'), mid: c('#f0cf9c'), low: c('#ffc566'), glow: 0, exp: 1.0 },
  { t: 0.68, el: 16, sun: c('#ff9f4f'), I: 3.5, sky: c('#9a92b8'), gnd: c('#a06f4a'), H: 1.45, fog: c('#eaa56c'), top: c('#4a67a8'), mid: c('#f59c66'), low: c('#ffa53a'), glow: 0.35, exp: 1.02 },
  { t: 0.88, el: 9, sun: c('#ff6a35'), I: 3.1, sky: c('#9a92d8'), gnd: c('#8a5f74'), H: 1.9, fog: c('#b76a6e'), top: c('#2f3c7a'), mid: c('#b8657f'), low: c('#ff8048'), glow: 0.85, exp: 1.12 },
  { t: 1.0, el: 6, sun: c('#e0607c'), I: 1.5, sky: c('#7480d6'), gnd: c('#55508a'), H: 2.3, fog: c('#4b4a7c'), top: c('#1a2256'), mid: c('#56407c'), low: c('#c4566a'), glow: 1, exp: 1.18 },
];
const S = { sun: c('#fff'), sky: c('#fff'), gnd: c('#fff'), fog: c('#fff') };

export class Daylight {
  constructor(scene, renderer, lite) {
    this.scene = scene;
    this.renderer = renderer;
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.setScalar(lite ? 1024 : 2048);
    s.bias = -0.0006;
    s.normalBias = 0.035;
    s.radius = 3;
    const cam = s.camera;
    cam.left = -21; cam.right = 21; cam.top = 19; cam.bottom = -19; cam.near = 1; cam.far = 130;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888866, 1);
    scene.add(this.sun, this.sun.target, this.hemi);
    scene.fog = new THREE.Fog(0xffffff, 30, 110);
    this.dir = new THREE.Vector3();
    this.az = 0.62; // arah matahari: barat, sedikit selatan
  }
  set(t, focus) {
    t = Math.max(0, Math.min(1, t));
    let i = 0;
    while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const k = (t - a.t) / (b.t - a.t);
    const n = (p) => a[p] + (b[p] - a[p]) * k;
    for (const p of ['sun', 'sky', 'gnd', 'fog']) S[p].copy(a[p]).lerp(b[p], k);
    U.uSkyTop.value.copy(a.top).lerp(b.top, k);
    U.uSkyMid.value.copy(a.mid).lerp(b.mid, k);
    U.uSkyLow.value.copy(a.low).lerp(b.low, k);
    U.uSunCol.value.copy(S.sun);
    U.uRim.value.copy(S.sun).multiplyScalar(1.1 * Math.min(1, n('I') / 2));
    const el = THREE.MathUtils.degToRad(n('el'));
    this.dir.set(-Math.cos(el) * Math.cos(this.az), Math.sin(el), Math.cos(el) * Math.sin(this.az));
    U.uSunDir.value.copy(this.dir);
    if (this.disc) U.uSunDir.value.set(-Math.cos(this.disc[1]) * Math.cos(this.disc[0]), Math.sin(this.disc[1]), Math.cos(this.disc[1]) * Math.sin(this.disc[0]));
    this.sun.color.copy(S.sun);
    this.sun.intensity = n('I');
    this.hemi.color.copy(S.sky);
    this.hemi.groundColor.copy(S.gnd);
    this.hemi.intensity = n('H');
    this.scene.fog.color.copy(S.fog);
    this.renderer.toneMappingExposure = n('exp');
    // elak bayang berkelip: snap pada grid teksel
    const step = 42 / this.sun.shadow.mapSize.x * 4;
    const fx = Math.round(focus.x / step) * step;
    const fz = Math.round(focus.z / step) * step;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.copy(this.dir).multiplyScalar(62).add(this.sun.target.position);
    return n('glow');
  }
}
