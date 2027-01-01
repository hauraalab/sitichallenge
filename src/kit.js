// Kit pembinaan geometri: semua objek dibina daripada bentuk asas dengan warna verteks, kemudian digabung.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = new THREE.Color();
const M = new THREE.Matrix4();
const E = new THREE.Euler();
const Q = new THREE.Quaternion();
const P = new THREE.Vector3();
const S = new THREE.Vector3();

export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

export class Kit {
  constructor() { this.list = []; this.root = new THREE.Matrix4(); }
  /** opt: ao (gelap bawah 0..1), sway (fungsi|nombor), top (warna atas), flat */
  add(geo, color, m, opt = {}) {
    let g = geo.index ? geo : geo.clone();
    if (!geo.index) { const n = geo.attributes.position.count; g.setIndex([...Array(n).keys()]); } else g = geo.clone();
    const pos = g.attributes.position;
    const n = pos.count;
    const col = new Float32Array(n * 3);
    const sw = new Float32Array(n);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const h = max.y - min.y || 1;
    const bot = new THREE.Color(color);
    const top = opt.top !== undefined ? new THREE.Color(opt.top) : bot;
    for (let i = 0; i < n; i++) {
      const t = (pos.getY(i) - min.y) / h;
      C.copy(bot).lerp(top, t).multiplyScalar(1 - (opt.ao || 0) * (1 - t));
      col.set([C.r, C.g, C.b], i * 3);
      sw[i] = typeof opt.sway === 'function' ? opt.sway(t, pos.getX(i), pos.getY(i), pos.getZ(i)) : opt.sway || 0;
    }
    g.deleteAttribute('uv');
    if (g.attributes.uv1) g.deleteAttribute('uv1');
    if (g.attributes.color && opt.keepColor) { /* kekal */ } else g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!(g.attributes.aSway && opt.keepSway)) g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
    if (m) g.applyMatrix4(m);
    g.applyMatrix4(this.root);
    this.list.push(g);
    return this;
  }
  box(x, y, z, w, h, d, color, opt = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, mat4(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0), opt);
  }
  cyl(x, y, z, r0, r1, h, color, opt = {}) {
    return this.add(new THREE.CylinderGeometry(r1, r0, h, opt.seg || 10, 1, !!opt.open), color, mat4(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0), opt);
  }
  ball(x, y, z, r, color, opt = {}) {
    return this.add(new THREE.SphereGeometry(1, opt.seg || 16, opt.seg2 || Math.ceil((opt.seg || 16) * 0.7)), color, mat4(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, r * (opt.sx || 1), r * (opt.sy || 1), r * (opt.sz || 1)), opt);
  }
  /** Batang antara dua titik. */
  rod(a, b, r, color, opt = {}) {
    P.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = P.length();
    Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P.normalize());
    M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(1, 1, 1));
    return this.add(new THREE.CylinderGeometry(opt.r1 ?? r, r, len, opt.seg || 6), color, M.clone(), opt);
  }
  poly(points, color, opt = {}) { // kipas segi tiga rata
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points.flat()), 3));
    const idx = [];
    for (let i = 1; i < points.length - 1; i++) idx.push(0, i, i + 1);
    g.setIndex(idx);
    g.computeVertexNormals();
    return this.add(g, color, null, opt);
  }
  at(m, fn) { const keep = this.root.clone(); this.root.multiply(m); fn(this); this.root.copy(keep); return this; }
  geo() {
    const g = mergeGeometries(this.list.map((l) => { for (const k of Object.keys(l.attributes)) if (!['position', 'normal', 'color', 'aSway'].includes(k)) l.deleteAttribute(k); return l; }));
    this.list = [];
    return g;
  }
}

/** Bilah daun melengkung, tumbuh dari asal ke arah +x. */
export function blade(len, wid, { rise = 0.6, droop = 1.2, seg = 7, fold = 0.25, tatter = 0, rand = Math.random } = {}) {
  const pos = [];
  const idx = [];
  const sway = [];
  const shade = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const x = len * t * (1 - 0.12 * t * droop);
    const y = rise * len * t - droop * len * 0.55 * t * t;
    let w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)), 0.6) * (t > 0.97 ? 0.1 : 1);
    if (i === 0) w = wid * 0.1;
    const a = w * (1 - tatter * rand() * 0.6);
    const b = w * (1 - tatter * rand() * 0.6);
    pos.push(x, y + fold * a, -a, x, y, 0, x, y + fold * b, b);
    const s = t * t;
    sway.push(s, s, s);
    shade.push(0.82 + 0.18 * t, 1.18, 1);
    if (i) {
      const k = (i - 1) * 3;
      idx.push(k, k + 1, k + 3, k + 3, k + 1, k + 4, k + 1, k + 2, k + 4, k + 4, k + 2, k + 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData = { sway, shade };
  return g;
}
export function addBlade(kit, g, color, m, k = 1) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = g.userData.shade[i]; col.set([c.r * s, c.g * s, c.b * s], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(g.userData.sway.map((s) => s * k)), 1));
  kit.add(g, color, m, { keepColor: true, keepSway: true });
}

/** Gumpalan daun gebu: kad daun kecil di permukaan sfera dengan normal sfera (pencahayaan lembut). */
export function fluff(kit, { x = 0, y = 0, z = 0, r = 1, sy = 0.85, n = 260, leaf = 0.16, dark = '#2c5b2b', light = '#7fae3f', rand, sway = 0.5, core = true, flowers = null }) {
  const pos = new Float32Array(n * 12);
  const nor = new Float32Array(n * 12);
  const col = new Float32Array(n * 12);
  const sw = new Float32Array(n * 4);
  const idx = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const c = new THREE.Color();
  const d = new THREE.Vector3();
  const t1 = new THREE.Vector3();
  const t2 = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = 1 - (2 * (i + 0.5)) / n;
    const th = i * 2.39996 + rand() * 0.5;
    const s = Math.sqrt(1 - u * u);
    d.set(s * Math.cos(th), u, s * Math.sin(th));
    const rr = r * (0.86 + rand() * 0.26);
    t1.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).cross(d).normalize();
    t2.copy(d).cross(t1).addScaledVector(d, (rand() - 0.35) * 0.9).normalize();
    const isF = flowers && u > -0.2 && rand() < 0.075;
    const L = leaf * (0.75 + rand() * 0.6) * (isF ? 1.0 : 1);
    const px = x + d.x * rr;
    const py = y + d.y * rr * sy;
    const pz = z + d.z * rr;
    const quad = [[0, -1], [0.55, 0], [0, 1.15], [-0.55, 0]];
    const br = Math.min(1, Math.max(0, d.y * 0.5 + 0.42 + (rand() - 0.5) * 0.42));
    if (isF) c.set(flowers[(rand() * flowers.length) | 0]); else c.copy(a).lerp(b, br);
    for (let k = 0; k < 4; k++) {
      const wd = isF ? 1.5 : 1;
      v.set(px, py, pz).addScaledVector(t1, quad[k][0] * L * wd).addScaledVector(t2, quad[k][1] * L).addScaledVector(d, isF ? 0.07 * r : 0);
      const j = i * 4 + k;
      pos.set([v.x, v.y, v.z], j * 3);
      nor.set([d.x, d.y * 0.9 + 0.25, d.z], j * 3);
      col.set([c.r, c.g, c.b], j * 3);
      sw[j] = sway * (0.5 + 0.5 * d.y + 0.25 * rand());
    }
    const o = i * 4;
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
  g.setIndex(idx);
  kit.add(g, dark, null, { keepColor: true, keepSway: true });
  if (core) kit.ball(x, y, z, r * 0.88, new THREE.Color(dark).multiplyScalar(0.72), { top: c.copy(a).lerp(b, 0.3).clone(), sy, seg: 10, sway: sway * 0.4 });
}

const culled = [];
/** Simpan hanya instance berhampiran kamera. Pokok di barat dikekalkan lebih jauh kerana bayangnya panjang. */
export function cull(cx, cz, wide) {
  for (const im of culled) {
    const { items, m, c, tall } = im.userData.all;
    const w = wide ? (tall ? 36 : 21) : tall ? 34 : 17;
    const e = wide ? (tall ? 16 : 13) : tall ? 20 : 17;
    const n = wide ? (tall ? 46 : 24) : tall ? 19 : 15;
    const s = wide ? (tall ? 13 : 11) : tall ? 17 : 11;
    let k = 0;
    for (let i = 0; i < items.length; i++) {
      const dx = items[i][0] - cx;
      const dz = items[i][1] - cz;
      if (dx < -w || dx > e || dz < -n || dz > s) continue;
      im.instanceMatrix.array.set(m.subarray(i * 16, i * 16 + 16), k * 16);
      im.instanceColor.array.set(c.subarray(i * 3, i * 3 + 3), k * 3);
      k++;
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
  }
}

export function instanced(geo, mat, items, { cast = true, receive = true, depth = null, tint = 0.12, rand = Math.random } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, items.length);
  const c = new THREE.Color();
  items.forEach(([x, z, s = 1, r = 0, y = 0, sy = s], i) => {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, r, 0)), S.set(s, sy, s));
    im.setMatrixAt(i, M);
    const k = 1 + (rand() - 0.5) * 2 * tint;
    c.setRGB(k * (1 + (rand() - 0.5) * tint), k, k * (1 - rand() * tint));
    im.setColorAt(i, c);
  });
  im.userData.all = { items, m: im.instanceMatrix.array.slice(), c: im.instanceColor.array.slice(), tall: cast };
  culled.push(im);
  im.castShadow = cast;
  im.receiveShadow = receive;
  im.frustumCulled = false;
  if (depth) im.customDepthMaterial = depth;
  return im;
}
