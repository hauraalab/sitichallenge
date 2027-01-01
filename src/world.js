// Membina kampung: tanah, sungai, sawah, rumah bertiang, kebun pisang, semak dan hutan.
import * as THREE from 'three';
import * as L from './layout.js';
import { makeMat, makeDepth, skyMat, waterMat, softTex, U } from './materials.js';
import { Kit, mat4, blade, addBlade, fluff, instanced } from './kit.js';

const WOOD = ['#8a5a36', '#7d4f2f', '#94633d', '#855433'];
const DARK = ['#5b3a26', '#64412b', '#523321', '#6b4730'];
const pick = (a, r) => a[(r() * a.length) | 0];

// ------------------------------------------------------------------ tanah
const EXT = 48;
function paintGround(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const k = size / (EXT * 2);
  const X = (x) => (x + EXT) * k;
  const r = L.rng(77);
  g.fillStyle = '#6f9a3c';
  g.fillRect(0, 0, size, size);
  const blob = (x, z, rad, col, a) => {
    const gr = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), rad * k);
    gr.addColorStop(0, col);
    gr.addColorStop(1, col + '00');
    g.globalAlpha = a;
    g.fillStyle = gr;
    g.fillRect(X(x - rad), X(z - rad), rad * 2 * k, rad * 2 * k);
    g.globalAlpha = 1;
  };
  // tompok rumput
  for (let i = 0; i < 520; i++) blob((r() - 0.5) * 96, (r() - 0.5) * 96, 1.5 + r() * 5, pick(['#4f8232', '#8fb548', '#a9bd52', '#3f7332', '#7ba63f'], r), 0.32 + r() * 0.3);
  // lantai kebun & semak
  for (let i = 0; i < 150; i++) blob(-33 + r() * 19, -33 + r() * 21, 1 + r() * 2.4, pick(['#6b5330', '#58491f', '#4d6b2a'], r), 0.4);
  for (let i = 0; i < 90; i++) blob(-13 + r() * 21, -33 + r() * 11, 1 + r() * 3, '#3e6a2b', 0.45);
  for (let i = 0; i < 90; i++) blob(17 + r() * 17, 18 + r() * 15, 1 + r() * 3, '#3e6a2b', 0.45);
  // halaman berpasir yang disapu
  const yard = (x, z, w, d) => {
    for (let a = -w / 2; a <= w / 2; a += 0.8) for (let b = -d / 2; b <= d / 2; b += 0.8) blob(x + a + (r() - 0.5) * 0.7, z + b + (r() - 0.5) * 0.7, 1.5 + r() * 0.8, pick(['#d3b27a', '#c9a568', '#dcbf8b', '#cfab70'], r), 0.42);
  };
  for (const h of L.HOUSES) { yard(h.x, h.z + 1.4, h.w * 0.95, h.d + 3.2); yard(h.x + h.stairX, h.z + h.d / 2 + 2.6, 4.5, 3); }
  yard(L.SURAU.x, L.SURAU.z + 0.6, 7.5, 8);
  yard(L.REBAN.x + 0.5, L.REBAN.z + 1.5, 4, 3);
  yard(L.PANGKIN.x + 1, L.PANGKIN.z, 3, 2);
  yard(-4, 23.5, 8, 3);
  // laluan: titik lembut bertindih supaya tepinya tak nampak keras
  const along = (step, w, jig, cols, a) => {
    for (const p of L.PATHS) for (let i = 1; i < p.length; i++) {
      const n = Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / step);
      for (let q = 0; q <= n; q++) blob(p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * q) / n + (r() - 0.5) * jig, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * q) / n + (r() - 0.5) * jig, w * (0.75 + r() * 0.5), pick(cols, r), a);
    }
  };
  along(0.3, 1.9, 0.9, ['#9a9450', '#a8954f'], 0.28);
  along(0.22, 1.35, 0.7, ['#bf9a5f', '#c8a368', '#b58f54'], 0.42);
  along(0.25, 0.95, 0.5, ['#dcbd86', '#d3b178', '#e4c995'], 0.42);
  // tebing & lumpur
  for (let z = -48; z < 48; z += 0.35)
    for (const s of [-1, 1]) {
      blob(L.riverX(z) + s * (2.9 + r() * 0.7), z, 0.9 + r() * 0.5, pick(['#9c7a49', '#a98a58', '#7c6a3a'], r), 0.55);
      if (r() < 0.3) blob(L.riverX(z) + s * (2.4 + r() * 1.2), z, 0.25 + r() * 0.25, '#cdbb92', 0.8);
    }
  for (const p of L.PADDIES) {
    g.fillStyle = '#5b4a2b';
    g.globalAlpha = 0.85;
    g.fillRect(X(p.x0 - 0.1), X(p.z0 - 0.1), (p.x1 - p.x0 + 0.2) * k, (p.z1 - p.z0 + 0.2) * k);
    g.globalAlpha = 0.4;
    g.strokeStyle = '#a9854f';
    g.lineWidth = 0.5 * k;
    g.strokeRect(X(p.x0 - 0.35), X(p.z0 - 0.35), (p.x1 - p.x0 + 0.7) * k, (p.z1 - p.z0 + 0.7) * k);
    g.globalAlpha = 1;
  }
  // bayang sentuhan (AO) di bawah objek
  const ao = (x, z, rad, a) => blob(x, z, rad, '#1c2410', a);
  for (const h of L.HOUSES) {
    for (let i = 0; i < 34; i++) ao(h.x + (r() - 0.5) * h.w * 0.8, h.z - 0.4 + (r() - 0.5) * h.d * 0.7, 1.5, 0.1);
    for (const [x, z] of L.stilts(h)) ao(x, z, 0.6, 0.6);
  }
  for (const b of L.BUSHES) ao(b[0], b[1], 1.25 * b[2], 0.6);
  for (const b of L.BANANAS) ao(b[0], b[1], 1.3, 0.5);
  for (const b of L.PALMS) ao(b[0], b[1], 0.9, 0.55);
  for (const b of L.TREES) ao(b[0], b[1], 3, 0.5);
  for (const s of L.SPOTS) ao(s.x, s.z, 1, 0.45);
  for (const n of L.NPCS) ao(n.x, n.z, 0.6, 0.35);
  ao(L.MANGO.x, L.MANGO.z, 2.4, 0.5); ao(L.WELL.x, L.WELL.z, 1.8, 0.5);
  for (const b of [L.SURAU, L.PANGKIN, L.REBAN, L.PONDOK, L.SAMPAN]) for (let i = 0; i < 9; i++) ao(b.x + (r() - 0.5) * b.w, b.z + (r() - 0.5) * b.d, Math.min(b.w, b.d) * 0.6, 0.25);
  // butiran halus: rumput, kerikil, daun kering
  for (let i = 0; i < 26000; i++) {
    const x = r() * size;
    const y = r() * size;
    const q = r();
    g.globalAlpha = 0.16 + r() * 0.2;
    g.strokeStyle = q < 0.45 ? '#2f5d22' : q < 0.85 ? '#b8cf63' : '#f0dca4';
    g.lineWidth = Math.max(1, 0.035 * k);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 0.16 * k, y - (0.05 + r() * 0.16) * k);
    g.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    const p = pick(L.PATHS, r);
    const s = 1 + ((r() * (p.length - 1)) | 0);
    const t = r();
    const x = p[s - 1][0] + (p[s][0] - p[s - 1][0]) * t + (r() - 0.5) * 2.2;
    const z = p[s - 1][1] + (p[s][1] - p[s - 1][1]) * t + (r() - 0.5) * 2.2;
    g.globalAlpha = 0.5;
    g.fillStyle = pick(['#a08253', '#efdcb0', '#8d7145', '#b9a27a'], r);
    g.beginPath();
    g.ellipse(X(x), X(z), (0.03 + r() * 0.06) * k, (0.02 + r() * 0.04) * k, r() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 900; i++) { // daun pisang kering
    const x = -33 + r() * 19;
    const z = -33 + r() * 21;
    g.globalAlpha = 0.55;
    g.fillStyle = pick(['#a87b3c', '#8a5f2c', '#c79a4e'], r);
    g.beginPath();
    g.ellipse(X(x), X(z), (0.1 + r() * 0.16) * k, 0.035 * k, r() * 3, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  return c;
}

function buildGround(scene, mat, lite) {
  const canvas = paintGround(lite ? 2048 : 4096);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const seg = lite ? 128 : 170;
  const g = new THREE.PlaneGeometry(EXT * 2, EXT * 2, seg, seg).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, L.terrainY(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const n = p.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.Mesh(g, makeMat({ map: tex, hole: false, rim: 0 }));
  m.receiveShadow = true;
  scene.add(m);
  const k = new Kit();
  const ring = new THREE.RingGeometry(EXT * 0.98, 230, 48, 1).rotateX(-Math.PI / 2);
  k.add(ring, '#4f7a33', mat4(0, -0.06, 0));
  const r = L.rng(5);
  for (let i = 0; i < 26; i++) { // bukit di ufuk
    const a = (i / 26) * 6.283;
    const d = 120 + r() * 60;
    k.ball(Math.cos(a) * d, -6, Math.sin(a) * d, 1, '#3d6b45', { sx: 38 + r() * 24, sy: 15 + r() * 19, sz: 38, seg: 18 });
  }
  const far = new THREE.Mesh(k.geo(), mat);
  scene.add(far);
  return canvas;
}

function ribbon(z0, z1) {
  const pos = [];
  const uv = [];
  const edge = [];
  const idx = [];
  const cols = 9;
  let row = 0;
  for (let z = z0; z <= z1; z += 0.5, row++) {
    for (let i = 0; i < cols; i++) {
      const t = (i / (cols - 1)) * 2 - 1;
      pos.push(L.riverX(z) + t * 2.75, -0.34, z);
      uv.push(t, z);
      edge.push(Math.min(1, Math.abs(t) * 1.02));
    }
    if (row) for (let i = 0; i < cols - 1; i++) { const a = (row - 1) * cols + i; const b = row * cols + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  return g;
}

function buildWater(scene) {
  const river = new THREE.Mesh(ribbon(-90, 90), waterMat());
  scene.add(river);
  const pm = waterMat();
  pm.uniforms.uFlow.value = 0.12;
  pm.uniforms.uShallow.value.set('#86a06a');
  pm.uniforms.uDeep.value.set('#4c6b4c');
  for (const p of L.PADDIES) {
    const g = new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0).rotateX(-Math.PI / 2);
    g.setAttribute('aEdge', new THREE.Float32BufferAttribute([0.5, 0.5, 0.5, 0.5], 1));
    const m = new THREE.Mesh(g, pm);
    m.position.set((p.x0 + p.x1) / 2, -0.2, (p.z0 + p.z1) / 2);
    scene.add(m);
  }
}

// ------------------------------------------------------------------ rumah
const STYLES = {
  biru: { wall: ['#4fa3a5', '#479a9e', '#58abab', '#4a9fa0'], trim: '#f4ead2', roof: ['#a9472f', '#b85236', '#9c3f2b', '#b04b31'], ridge: '#7d3020', zinc: true, post: '#f0e3c6', shutter: '#e7b84b' },
  kayu: { wall: ['#7a4d2e', '#6e4428', '#845535', '#754a2c'], trim: '#c89b62', roof: ['#8a744f', '#7c6744', '#96805a', '#6f5b3b'], ridge: '#5b4a30', zinc: false, post: '#5b3a26', shutter: '#9d6a3d' },
  kuning: { wall: ['#e5b44c', '#dcaa42', '#ecbd58', '#e0af47'], trim: '#fff5dd', roof: ['#3f7f63', '#478a6c', '#38745a', '#4b8f70'], ridge: '#2c5b46', zinc: true, post: '#fff0d0', shutter: '#3a7d8c' },
};

function house(k, glow, h, r) {
  const s = STYLES[h.style];
  const { x, z, w, d, floor: f } = h;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  for (const [sx, sz] of L.stilts(h)) {
    k.box(sx, 0.1, sz, 0.52, 0.24, 0.52, '#b9b2a0', { ao: 0.4 });
    k.box(sx, f / 2, sz, 0.27, f, 0.27, s.post, { ao: 0.45 });
  }
  // gelegar + lantai papan
  for (const bz of [z0 + 0.35, z, z1 - 0.35]) k.box(x, f - 0.16, bz, w, 0.2, 0.18, '#5b3a26');
  const planks = Math.round(w / 0.42);
  for (let i = 0; i < planks; i++) k.box(x0 + ((i + 0.5) * w) / planks, f, z, w / planks - 0.02, 0.12, d + 0.1, pick(WOOD, r));
  const vz = z1 - 1.75; // garis dinding depan; selebihnya serambi
  const H = 2.35;
  const wall = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(2, Math.round(len / 0.34));
    const ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      k.box(ax + (bx - ax) * t, f + H / 2, az + (bz - az) * t, len / n - 0.015, H, 0.1, pick(s.wall, r), { ry, ao: 0.25 });
    }
    k.box((ax + bx) / 2, f + H, (az + bz) / 2, len + 0.1, 0.16, 0.18, s.trim, { ry });
    k.box((ax + bx) / 2, f + 0.12, (az + bz) / 2, len + 0.1, 0.16, 0.18, s.trim, { ry });
  };
  wall(x0 + 0.1, vz, x1 - 0.1, vz);
  wall(x0 + 0.1, z0 + 0.1, x1 - 0.1, z0 + 0.1);
  wall(x0 + 0.1, z0 + 0.1, x0 + 0.1, vz);
  wall(x1 - 0.1, z0 + 0.1, x1 - 0.1, vz);
  // pintu + tingkap berbingkai, cahaya dari dalam
  const sx = x + h.stairX;
  const opening = (ox, ww, hh, oy) => {
    glow.box(ox, oy, vz + 0.06, ww, hh, 0.04, '#ffb04d');
    k.box(ox - ww / 2 - 0.06, oy, vz + 0.1, 0.11, hh + 0.2, 0.1, s.trim);
    k.box(ox + ww / 2 + 0.06, oy, vz + 0.1, 0.11, hh + 0.2, 0.1, s.trim);
    k.box(ox, oy + hh / 2 + 0.07, vz + 0.1, ww + 0.34, 0.13, 0.14, s.trim);
  };
  opening(sx, 0.95, 1.9, f + 1);
  k.box(sx - 0.82, f + 1, vz + 0.36, 0.07, 1.86, 0.62, s.shutter, { ry: 0.35 });
  for (const wx of [x0 + 1.25, x1 - 1.25, x - h.stairX * 0.9]) {
    if (Math.abs(wx - sx) < 1.5) continue;
    opening(wx, 0.95, 1.15, f + 1.3);
    for (const q of [-1, 1]) k.box(wx + q * 0.74, f + 1.3, vz + 0.27, 0.06, 1.1, 0.46, s.shutter, { ry: q * -0.5 });
    for (let b = -1; b <= 1; b++) k.box(wx + b * 0.28, f + 0.98, vz + 0.1, 0.05, 0.5, 0.05, s.trim);
  }
  // serambi: tiang + pagar berukir
  const posts = [x0 + 0.15, x0 + w * 0.32, x1 - w * 0.32, x1 - 0.15];
  for (const px of posts) k.box(px, f + 1.05, z1 - 0.12, 0.17, 2.1, 0.17, s.post);
  const rail = (ax, bx) => {
    if (bx - ax < 0.3) return;
    k.box((ax + bx) / 2, f + 0.86, z1 - 0.12, bx - ax, 0.1, 0.13, s.trim);
    k.box((ax + bx) / 2, f + 0.2, z1 - 0.12, bx - ax, 0.07, 0.09, s.trim);
    const n = Math.round((bx - ax) / 0.24);
    for (let i = 0; i <= n; i++) k.box(ax + ((bx - ax) * i) / n, f + 0.53, z1 - 0.12, 0.09, 0.6, 0.045, i % 2 ? s.shutter : s.trim);
  };
  rail(x0 + 0.1, sx - 0.75);
  rail(sx + 0.75, x1 - 0.1);
  for (const q of [x0 + 0.1, x1 - 0.1]) { k.box(q, f + 0.86, z1 - 0.9, 0.12, 0.1, 1.6, s.trim); for (let i = 0; i < 6; i++) k.box(q, f + 0.5, z1 - 0.3 - i * 0.26, 0.045, 0.66, 0.09, s.trim); }
  // tangga
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    k.box(sx, f * (1 - t), z1 + 0.1 + t * (L.STAIR.len - 0.3), 1.35, 0.1, 0.36, pick(WOOD, r), { ao: 0.1 });
  }
  for (const q of [-0.72, 0.72]) {
    k.rod([sx + q, f, z1], [sx + q, 0.05, z1 + L.STAIR.len - 0.1], 0.07, '#6b4529');
    k.rod([sx + q, f + 0.85, z1], [sx + q, 0.85, z1 + L.STAIR.len - 0.3], 0.05, s.trim);
    k.box(sx + q, 0.45, z1 + L.STAIR.len - 0.3, 0.12, 0.95, 0.12, s.trim);
  }
  k.box(sx, 0.07, z1 + L.STAIR.len + 0.15, 1.6, 0.16, 0.7, '#b3aa96');
  // bumbung panjang dua tingkat
  const ov = 0.75;
  const ridgeY = f + H + 2.35;
  const mainZ = (z0 + vz) / 2;
  const half = (vz - z0) / 2 + 0.5;
  const slope = (zr, yr, ze, ye, L0, rows, ext = 0) => {
    const dz = ze - zr;
    const dy = ye - yr;
    const len = Math.hypot(dz, dy);
    const ang = Math.atan2(-dy, Math.abs(dz)) * Math.sign(dz);
    for (let i = 0; i < rows; i++) {
      const t = (i + 0.5) / rows;
      const seg = s.zinc ? 1 : 19;
      for (let q = 0; q < seg; q++) {
        const ww = (w + 2 * ov + ext) / seg;
        k.box(x - (w + 2 * ov + ext) / 2 + ww * (q + 0.5), yr + dy * t + 0.05 * (i % 2) + (s.zinc ? 0 : r() * 0.06), zr + dz * t + (s.zinc ? 0 : (r() - 0.5) * 0.1), ww + (s.zinc ? 0 : 0.04), 0.07, (len / rows) * (s.zinc ? 1.02 : 1.35), pick(s.roof, r), { rx: ang + (s.zinc ? 0 : 0.07 * Math.sign(dz)) });
      }
    }
    if (s.zinc) {
      const n = Math.round((w + 2 * ov + ext) / 0.36);
      for (let i = 0; i <= n; i++) k.box(x - (w + 2 * ov + ext) / 2 + ((w + 2 * ov + ext) * i) / n, yr + dy * 0.5 + 0.085, zr + dz * 0.5, 0.075, 0.05, len, s.roof[i % 4], { rx: ang, top: new THREE.Color(s.roof[1]).multiplyScalar(1.25) });
    }
    k.box(x, ye - 0.06, ze + Math.sign(dz) * 0.02, w + 2 * ov + ext, 0.2, 0.07, s.trim);
  };
  slope(mainZ, ridgeY, mainZ - half, f + H + 0.05, w, s.zinc ? 3 : 13);
  slope(mainZ, ridgeY, mainZ + half, f + H + 0.05, w, s.zinc ? 3 : 13);
  slope(vz + 0.1, f + H + 0.34, z1 + 0.75, f + H - 0.5, w, s.zinc ? 2 : 8, -0.3);
  k.box(x, ridgeY + 0.06, mainZ, w + 2 * ov + 0.15, 0.16, 0.34, s.ridge);
  // tebar layar + tunjuk langit
  for (const q of [-1, 1]) {
    const gx = x + q * (w / 2 + 0.25);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * 2 - 1;
      const hh = (ridgeY - f - H) * (1 - Math.abs(t)) - 0.05;
      if (hh > 0.1) k.box(gx, f + H + hh / 2, mainZ + t * half, 0.08, hh, (2 * half) / n - 0.03, i % 2 ? s.trim : s.wall[0]);
    }
    for (const e of [-1, 1]) k.rod([x + q * (w / 2 + ov), ridgeY + 0.55, mainZ - e * 0.38], [x + q * (w / 2 + ov), f + H + 0.05, mainZ + e * half], 0.065, s.trim);
  }
  // pelita di serambi
  const lampX = sx + (h.stairX > 0 ? -1.25 : 1.25);
  k.rod([lampX, f + 2.05, z1 - 0.4], [lampX, f + 1.72, z1 - 0.4], 0.018, '#3b2a1c');
  k.cyl(lampX, f + 1.48, z1 - 0.4, 0.1, 0.12, 0.07, '#b3862f');
  glow.cyl(lampX, f + 1.6, z1 - 0.4, 0.07, 0.09, 0.2, '#ffcf7a');
  return { x: lampX, y: f + 1.6, z: z1 - 0.4 };
}

function surau(k, glow, r) {
  const { x, z, w, d } = L.SURAU;
  k.box(x, 0.25, z, w, 0.5, d, '#cfc6b0', { ao: 0.35 });
  k.box(x, 0.55, z, w - 0.25, 0.12, d - 0.25, '#8a5a36');
  const f = 0.6;
  const H = 2.5;
  const ww = w - 2;
  const dd = d - 2.6;
  const cz = z - 0.7;
  const white = ['#f7f0dc', '#f1e8d0', '#fbf5e4'];
  const wall = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.round(len / 0.4);
    const ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.box(ax + (bx - ax) * t, f + H / 2, az + (bz - az) * t, len / n - 0.012, H, 0.12, pick(white, r), { ry, ao: 0.2 }); }
  };
  wall(x - ww / 2, cz + dd / 2, x + ww / 2, cz + dd / 2);
  wall(x - ww / 2, cz - dd / 2, x + ww / 2, cz - dd / 2);
  wall(x - ww / 2, cz - dd / 2, x - ww / 2, cz + dd / 2);
  wall(x + ww / 2, cz - dd / 2, x + ww / 2, cz + dd / 2);
  for (const q of [-1.9, 0, 1.9]) {
    const hh = q ? 1.3 : 1.9;
    glow.box(x + q, f + (q ? 1.35 : 1), cz + dd / 2 + 0.07, 0.85, hh, 0.04, '#ffc069');
    for (const e of [-1, 1]) k.box(x + q + e * 0.5, f + (q ? 1.35 : 1), cz + dd / 2 + 0.1, 0.1, hh + 0.15, 0.1, '#2f7a5a');
    k.cyl(x + q, f + (q ? 2 : 1.95), cz + dd / 2 + 0.1, 0.55, 0.55, 0.1, '#2f7a5a', { rx: Math.PI / 2, seg: 20 });
  }
  for (const px of [-w / 2 + 0.35, -w / 6, w / 6, w / 2 - 0.35]) k.box(x + px, f + H / 2, z + d / 2 - 0.35, 0.2, H, 0.2, '#f7f0dc');
  // bumbung tajug dua tingkat
  const tier = (y, half, hgt, topHalf) => {
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const a = half + (topHalf - half) * (i / rows);
      const b = half + (topHalf - half) * ((i + 1.15) / rows);
      const g = new THREE.CylinderGeometry(Math.max(0.02, b) * Math.SQRT2, a * Math.SQRT2, hgt / rows + 0.06, 4, 1).toNonIndexed();
      g.computeVertexNormals();
      k.add(g, pick(['#2f7a5a', '#358564', '#2a7052'], r), mat4(x, y + (hgt * (i + 0.5)) / rows, z, 0, Math.PI / 4, 0, 1, 1, 1));
    }
    k.box(x, y - 0.05, z, half * 2, 0.14, half * 2, '#f7f0dc');
  };
  tier(f + H, 4.5, 1.5, 2.1);
  k.box(x, f + H + 1.75, z, 3.4, 0.6, 3.4, '#f7f0dc');
  tier(f + H + 2, 2.5, 2, 0);
  k.cyl(x, f + H + 4.1, z, 0.12, 0.05, 0.5, '#e7b84b');
  k.ball(x, f + H + 4.4, z, 0.15, '#f4cf6a');
  // beduk
  const bx = x - 2.55;
  const bz = z + d / 2 - 0.95;
  k.cyl(bx, f + 1.05, bz, 0.42, 0.42, 1.5, '#7b3f22', { rz: Math.PI / 2, seg: 18 });
  for (const q of [-1, 1]) { k.cyl(bx + q * 0.76, f + 1.05, bz, 0.43, 0.43, 0.05, '#efe0bd', { rz: Math.PI / 2, seg: 18 }); k.box(bx + q * 0.45, f + 0.5, bz, 0.1, 1, 0.5, '#5b3a26'); }
  return { x, y: f + 2.1, z: z + d / 2 - 0.5 };
}

function props(k, glow, r) {
  // titi kayu
  for (const b of L.BRIDGES) {
    const cx = L.riverX(b.z);
    const n = 17;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * 2 - 1;
      const y = L.walkY(cx + t * 3.55, b.z);
      k.box(cx + t * 3.55, y - 0.07, b.z + (r() - 0.5) * 0.08, 0.38, 0.1, b.half * 2 + 0.25, pick(WOOD, r), { rz: -t * 0.11 });
    }
    for (const q of [-1, 1]) {
      const zz = b.z + q * (b.half + 0.1);
      for (const t of [-1, -0.34, 0.34, 1]) k.box(cx + t * 3.3, L.walkY(cx + t * 3.3, b.z) + 0.1, zz, 0.13, 1.5, 0.13, '#6b4529');
      for (let i = 0; i < 6; i++) {
        const a = -1 + i / 3;
        const c = a + 1 / 3;
        const y = (t) => L.walkY(cx + t * 3.3, b.z) + 0.72;
        k.rod([cx + a * 3.3, y(a), zz], [cx + c * 3.3, y(c), zz], 0.055, '#c9a466');
      }
    }
  }
  // perigi
  const W = L.WELL;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
    const a = ((i + j * 0.5) / 12) * 6.283;
    k.box(W.x + Math.cos(a) * 0.88, 0.16 + j * 0.27, W.z + Math.sin(a) * 0.88, 0.25, 0.25, 0.44, pick(['#a9a294', '#98917f', '#bbb4a4', '#8c8674'], r), { ry: -a, ao: j ? 0 : 0.35 });
  }
  k.cyl(W.x, 0.5, W.z, 0.78, 0.78, 0.05, '#163a3d', { seg: 20 });
  for (const q of [-1, 1]) k.box(W.x + q * 0.95, 1.15, W.z, 0.13, 2.3, 0.13, '#6b4529');
  k.rod([W.x - 1, 1.75, W.z], [W.x + 1, 1.75, W.z], 0.07, '#8a5a36');
  k.rod([W.x, 1.75, W.z], [W.x, 1.05, W.z], 0.015, '#d9c7a0');
  k.cyl(W.x, 0.95, W.z, 0.14, 0.18, 0.26, '#3b6fb5');
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.box(W.x, 2.62 - i * 0.14, W.z + q * (0.12 + i * 0.24), 2.5, 0.06, 0.34, pick(['#8a744f', '#7c6744', '#96805a'], r), { rx: q * 0.55 });
  // pangkin di bawah pokok mangga
  const A = L.PANGKIN;
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(A.x + a * (A.w / 2 - 0.12), 0.25, A.z + b * (A.d / 2 - 0.12), 0.12, 0.5, 0.12, '#5b3a26');
  for (let i = 0; i < 12; i++) k.rod([A.x - A.w / 2 + ((i + 0.5) * A.w) / 12, 0.53, A.z - A.d / 2], [A.x - A.w / 2 + ((i + 0.5) * A.w) / 12, 0.53, A.z + A.d / 2], 0.085, i % 2 ? '#cfae6c' : '#bf9b58');
  k.cyl(A.x + 0.6, 0.72, A.z - 0.2, 0.13, 0.16, 0.2, '#f6f2e6'); // teko enamel
  k.cyl(A.x + 0.6, 0.83, A.z - 0.2, 0.165, 0.165, 0.03, '#1f4fa3');
  k.cyl(A.x + 0.2, 0.67, A.z + 0.1, 0.07, 0.09, 0.12, '#f6f2e6');
  // reban ayam
  const B = L.REBAN;
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(B.x + a * 1.2, 0.35, B.z + b * 0.65, 0.12, 0.7, 0.12, '#5b3a26');
  k.box(B.x, 0.74, B.z, B.w, 0.1, B.d, '#7d4f2f');
  for (let i = 0; i < 15; i++) k.box(B.x - 1.32 + i * 0.1885, 1.2, B.z + 0.76, 0.07, 0.85, 0.06, '#b98f5a');
  for (const a of [-1, 1]) k.box(B.x + a * 1.34, 1.2, B.z, 0.07, 0.85, B.d - 0.12, '#94633d');
  k.box(B.x, 1.2, B.z - 0.78, B.w, 0.85, 0.07, '#855433');
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.box(B.x, 2.13 - i * 0.15, B.z + q * (0.13 + i * 0.27), B.w + 0.5, 0.06, 0.38, pick(['#9aa3a0', '#8b9491', '#a8b0ab'], r), { rx: q * 0.5 });
  k.box(B.x + 0.9, 0.38, B.z + 1.25, 0.36, 0.05, 1.15, '#94633d', { rx: 0.68 });
  // pondok sawah
  const D = L.PONDOK;
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(D.x + a * 1.3, 1.25, D.z + b * 1, 0.13, 2.5, 0.13, '#6b4529');
  for (let i = 0; i < 9; i++) k.box(D.x - 1.32 + i * 0.33, 0.8, D.z, 0.31, 0.08, D.d, pick(WOOD, r));
  k.box(D.x, 1.3, D.z - 1, 2.7, 0.08, 0.08, '#c89b62');
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) k.box(D.x, 3.3 - i * 0.2, D.z + q * (0.14 + i * 0.28), 3.7 - r() * 0.15, 0.08, 0.42, pick(['#a98f5f', '#97804f', '#b89d6b'], r), { rx: q * 0.62 });
  // sampan terbalik
  const S = L.SAMPAN;
  const hull = new THREE.SphereGeometry(1, 14, 10, 0, 6.283, 0, Math.PI / 2);
  k.add(hull, '#3f7fa8', mat4(S.x, 0.1, S.z, 0, 0.08, 0.06, 0.62, 0.62, 1.95), { ao: 0.45, top: '#5aa0c2' });
  k.box(S.x, 0.72, S.z, 0.09, 0.07, 3, '#f4ead2', { ry: 0.08 });
  for (const q of [-1, 1]) k.rod([S.x + q * 0.66, 0.12, S.z - 1.3], [S.x + q * 0.66, 0.12, S.z + 1.3], 0.05, '#f4ead2');
  k.rod([S.x - 1.05, 0.1, S.z + 1.1], [S.x - 0.35, 0.72, S.z - 0.9], 0.035, '#c9a466');
  // orang-orang sawah
  for (const [x, z] of [[21.6, -15], [30.8, -26]]) {
    k.box(x, 0.8, z, 0.09, 1.9, 0.09, '#7d4f2f');
    k.rod([x - 0.75, 1.3, z], [x + 0.75, 1.3, z], 0.04, '#7d4f2f');
    k.box(x, 1.15, z, 0.55, 0.65, 0.22, '#c8413a', { sway: 0.2 });
    for (const q of [-1, 1]) k.box(x + q * 0.48, 1.3, z, 0.45, 0.2, 0.18, '#c8413a', { sway: 0.4 });
    k.ball(x, 1.75, z, 0.19, '#e4c68a');
    k.cyl(x, 1.93, z, 0.4, 0.02, 0.26, '#cfae6c', { seg: 14 });
  }
  // ampaian kain batik
  const line = (x, z, n, cols) => {
    for (const q of [-1, 1]) k.box(x + q * n * 0.55, 0.95, z, 0.1, 1.9, 0.1, '#6b4529');
    k.rod([x - n * 0.55, 1.8, z], [x + n * 0.55, 1.8, z], 0.014, '#efe5cf');
    for (let i = 0; i < n; i++) {
      const cx = x - n * 0.5 + (i + 0.5) + 0.02;
      const g = new THREE.BoxGeometry(0.8, 1.05, 0.03, 4, 5, 1);
      k.add(g, cols[i % cols.length], mat4(cx, 1.27, z), { sway: (t) => (1 - t) * 1.2 });
      for (const b of [0.16, 0.3, 0.72]) k.add(new THREE.BoxGeometry(0.81, 0.07, 0.045, 4, 1, 1), ['#f6e3b0', '#f4ead2'][i % 2], mat4(cx, 0.75 + b, z), { sway: 1.2 * (1 - b) });
    }
  };
  line(3.1, 24.4, 4, ['#c43b4d', '#2b6fae', '#e08a2d', '#6a3f8f']);
  line(-27.5, 11.2, 3, ['#2f7a5a', '#b8452f', '#2b4f87']);
  // tempayan + rak di tangga rumah
  const jar = (x, z, s = 1) => { k.ball(x, 0.42 * s, z, 0.42 * s, '#8a4b2a', { top: '#b56b3d', sy: 1.05 }); k.cyl(x, 0.86 * s, z, 0.24 * s, 0.28 * s, 0.14 * s, '#7a4023'); k.cyl(x, 0.9 * s, z, 0.21 * s, 0.21 * s, 0.08 * s, '#1f4447'); };
  jar(-7.3, 19.9); jar(-22.6, 8.2, 0.9); jar(2.1, -5.4, 0.85);
  // pasu bunga
  for (const [x, z] of [[-7.2, 20.8], [-3.6, 20.4], [-3.4, 21.3], [-18.7, 8.4], [1.9, -4.5], [-1.4, -5.2], [21.3, 15.5], [28.6, 15.5]]) {
    k.cyl(x, 0.17, z, 0.15, 0.22, 0.34, pick(['#c4633a', '#3b6fb5', '#e7b84b'], r));
    fluff(k, { x, y: 0.52, z, r: 0.27, n: 36, leaf: 0.11, rand: r, flowers: [pick(['#e23b57', '#ff8a3c', '#f6d04d', '#f49ac1'], r)], sway: 0.25 });
  }
  // basikal tua Tok Wan
  k.at(mat4(-28.6, 0, 7.4, 0, 0.5, 0.16), () => {
    for (const q of [-0.52, 0.52]) { k.add(new THREE.TorusGeometry(0.33, 0.032, 6, 22), '#2c2a28', mat4(q, 0.36, 0)); for (let i = 0; i < 5; i++) k.rod([q - Math.cos(i * 0.63) * 0.32, 0.36 - Math.sin(i * 0.63) * 0.32, 0], [q + Math.cos(i * 0.63) * 0.32, 0.36 + Math.sin(i * 0.63) * 0.32, 0], 0.007, '#d6d1c4', { seg: 3 }); }
    const c = '#1f6b52';
    k.rod([-0.52, 0.36, 0], [-0.16, 0.8, 0], 0.025, c); k.rod([-0.16, 0.8, 0], [0.38, 0.8, 0], 0.025, c); k.rod([0.52, 0.36, 0], [0.36, 0.95, 0], 0.025, c); k.rod([0.38, 0.75, 0], [-0.02, 0.33, 0], 0.025, c); k.rod([-0.02, 0.33, 0], [-0.18, 0.85, 0], 0.025, c); k.rod([-0.52, 0.36, 0], [-0.02, 0.33, 0], 0.02, c);
    k.box(-0.19, 0.9, 0, 0.26, 0.06, 0.13, '#3a2417'); k.rod([0.34, 0.97, -0.24], [0.34, 0.97, 0.24], 0.02, '#d6d1c4'); k.box(0.62, 0.8, 0, 0.26, 0.2, 0.3, '#c9a466');
  });
  // pagar kayu hutan, batu sungai, tunggul
  for (let i = 0; i < 70; i++) {
    const z = -33 + r() * 66;
    const q = r() < 0.5 ? -1 : 1;
    if (L.BRIDGES.some((b) => Math.abs(b.z - z) < 2)) continue;
    const s = 0.14 + r() * 0.3;
    k.ball(L.riverX(z) + q * (2.35 + r() * 0.5), -0.22, z, s, pick(['#a39b88', '#8d8674', '#b8b09c'], r), { sy: 0.7, seg: 7, ry: r() * 3, ao: 0.3 });
  }
  // pokok mangga besar + buaian tayar
  const G = L.MANGO;
  k.cyl(G.x, 1.1, G.z, 0.5, 0.32, 2.4, '#6b4a31', { ao: 0.35 });
  const br = [[1.5, 3.3, 0.5], [-1.3, 3.4, 0.4], [0.2, 3.6, -1.4], [-0.3, 3.2, 1.2]];
  for (const b of br) k.rod([G.x, 2, G.z], [G.x + b[0], b[1], G.z + b[2]], 0.2, '#6b4a31', { r1: 0.09 });
  for (const [x, y, z, s] of [[0, 4.5, 0, 1.7], [1.7, 3.9, 0.6, 1.3], [-1.6, 4, 0.4, 1.35], [0.3, 4, -1.6, 1.3], [-0.4, 3.7, 1.5, 1.1]]) fluff(k, { x: G.x + x, y, z: G.z + z, r: s, n: 300, leaf: 0.2, rand: r, dark: '#234f28', light: '#6f9f38', sway: 0.35, flowers: ['#f2b13c'] });
  for (const q of [-0.16, 0.16]) k.rod([G.x + 1.35, 3.2, G.z + 1 + q], [G.x + 1.35, 0.75, G.z + 1 + q], 0.014, '#e2d2a8', { sway: 0 });
  k.add(new THREE.TorusGeometry(0.3, 0.11, 8, 18), '#33302d', mat4(G.x + 1.35, 0.52, G.z + 1, 0, Math.PI / 2, 0));
  // papan tanda
  k.box(-9, 0.7, 24.6, 0.12, 1.4, 0.12, '#6b4529');
  k.box(-9, 1.2, 24.68, 1.3, 0.42, 0.07, '#f6f2e6', { rz: 0.03 });
  k.box(-9, 1.2, 24.67, 1.42, 0.54, 0.05, '#1f4fa3', { rz: 0.03 });
}

/** Objek pada tempat menyorok bawah rumah; dibuat berasingan supaya boleh bergegar. */
function spotProp(kind, r) {
  const k = new Kit();
  if (kind === 'kayu') {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) {
      const y = 0.13 + j * 0.21;
      const x = (i - (4 - j) / 2) * 0.24;
      k.cyl(x, y, 0, 0.115, 0.115, 0.95 + r() * 0.15, pick(DARK.concat(WOOD), r), { rx: Math.PI / 2, seg: 8 });
      k.cyl(x, y, 0.56, 0.09, 0.09, 0.02, '#e0bd85', { rx: Math.PI / 2, seg: 8 });
    }
  } else if (kind === 'raga') {
    for (let i = 0; i < 7; i++) k.cyl(0, 0.07 + i * 0.1, 0, 0.36 + i * 0.025, 0.375 + i * 0.025, 0.1, i % 2 ? '#d2a75e' : '#a97c3b', { seg: 18, open: true });
    k.cyl(0, 0.05, 0, 0.36, 0.36, 0.04, '#8a642e');
    k.add(new THREE.TorusGeometry(0.53, 0.04, 6, 22), '#8a642e', mat4(0, 0.72, 0, Math.PI / 2));
    k.cyl(0, 0.5, 0, 0.5, 0.5, 0.03, '#3b2a17');
    k.cyl(0.66, 0.12, 0.28, 0.26, 0.2, 0.24, '#c4984f', { rx: 0.2 });
  } else if (kind === 'tempayan') {
    for (const [x, z, s] of [[-0.3, 0, 1], [0.42, -0.15, 0.78], [0.2, 0.42, 0.5]]) {
      k.ball(x, 0.4 * s, z, 0.42 * s, '#8a4b2a', { top: '#b86f41', sy: 1.05 });
      k.cyl(x, 0.84 * s, z, 0.22 * s, 0.28 * s, 0.14 * s, '#7a4023');
      k.add(new THREE.TorusGeometry(0.4 * s, 0.025 * s, 6, 20), '#e0b071', mat4(x, 0.52 * s, z, Math.PI / 2));
    }
  } else if (kind === 'guni') {
    for (const [x, y, z, ry] of [[-0.36, 0.25, 0, 0.2], [0.38, 0.25, 0.05, -0.3], [0, 0.66, 0, 0.1], [0.05, 0.24, 0.5, 1.5]]) {
      k.ball(x, y, z, 0.3, '#c8a873', { top: '#e3c997', sx: 1.35, sy: 0.82, sz: 0.95, ry });
      k.ball(x + Math.cos(ry) * 0.42, y + 0.02, z - Math.sin(ry) * 0.42, 0.09, '#b39058');
    }
  } else if (kind === 'pisang') {
    for (let i = 0; i < 7; i++) addBlade(k, blade(1.05 + r() * 0.5, 0.24, { rise: 0.55, droop: 1.15, tatter: 0.5, rand: r }), pick(['#6fa23a', '#8b9a3c', '#a98b40', '#5d9438'], r), mat4(0, 0.05, 0, 0, (i / 7) * 6.28 + r() * 0.5, 0), 0.6);
  } else {
    fluff(k, { y: 0.5, r: 0.74, n: 210, leaf: 0.17, rand: r, dark: '#2b5a2a', light: '#8fbb45', sway: 0.45 });
    fluff(k, { x: 0.55, y: 0.32, z: 0.28, r: 0.45, n: 100, leaf: 0.15, rand: r, dark: '#2b5a2a', light: '#8fbb45', sway: 0.4 });
  }
  return k.geo();
}

// ------------------------------------------------------------------ tumbuhan
function plants(scene, lite) {
  const r = L.rng(909);
  const leaf = makeMat({ double: true, cutY: 0.85 });
  const low = makeMat({ double: true, hole: false });
  const depth = makeDepth();
  const add = (geo, mat, items, o = {}) => items.length && scene.add(instanced(geo, mat, items, { depth, rand: r, ...o }));
  const split = (items, n) => Array.from({ length: n }, (_, i) => items.filter((_, j) => j % n === i));

  // pisang
  split(L.BANANAS, 3).forEach((items, v) => {
    const k = new Kit();
    const stem = (x, z, h, n, lean) => {
      k.rod([x, 0, z], [x + lean * 0.4, h, z], 0.17, '#8aa04a', { r1: 0.1, top: '#a9bf5d', ao: 0.45, seg: 9 });
      for (let i = 0; i < 3; i++) k.rod([x + (r() - 0.5) * 0.1, 0.05, z + 0.03], [x + lean * 0.3, h * (0.5 + i * 0.16), z + 0.02], 0.175 - i * 0.02, pick(['#9a8445', '#7f9a45', '#a38d4c'], r), { r1: 0.1, seg: 7 });
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + v;
        const up = i / n;
        addBlade(k, blade(1.75 + r() * 0.55, 0.27 + r() * 0.06, { rise: 0.85 + up * 0.8, droop: 1.6 - up * 0.65, tatter: 0.62, seg: 8, rand: r }), pick(['#5f9e35', '#72ae3e', '#4f8f33', '#86bb48'], r), mat4(x + lean * 0.4, h - 0.1 + up * 0.12, z, 0, a, 0), 1);
      }
    };
    stem(0, 0, 1.9, 8, 0.2);
    stem(0.5, 0.28, 1.15, 5, 0.6);
    if (v === 2) stem(-0.45, 0.2, 0.75, 4, -0.4);
    if (v === 0) { // setandan pisang + jantung
      k.rod([0.1, 1.85, 0.1], [0.42, 1.55, 0.35], 0.04, '#7f9a45');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; k.ball(0.42 + Math.cos(a) * 0.13, 1.5 - j * 0.14, 0.35 + Math.sin(a) * 0.13, 0.085, '#f0c63c', { sx: 0.55, sy: 1.25, sz: 0.55, seg: 6, rz: Math.cos(a) * 0.4 }); }
      k.ball(0.42, 0.82, 0.36, 0.11, '#8c2f4b', { sy: 1.5, seg: 8 });
    }
    add(k.geo(), leaf, items);
  });

  // kelapa
  split(L.PALMS, 2).forEach((items, v) => {
    const k = new Kit();
    const H = 6.4;
    const bend = (t) => [0.9 * t * t * (v ? 1 : -1), H * t, 0.35 * t * t];
    for (let i = 0; i < 11; i++) {
      const a = bend(i / 11);
      const b = bend((i + 1) / 11);
      k.rod(a, b, 0.22 - i * 0.009, i % 2 ? '#9b8466' : '#8a7356', { r1: 0.185 - i * 0.009, seg: 8, ao: i ? 0.12 : 0.5 });
    }
    const [tx, ty, tz] = bend(1);
    for (let f = 0; f < 13; f++) {
      const len = 2.7 + r() * 0.5;
      const up = f < 5 ? 0.95 : 0.35;
      const droop = f < 5 ? 1.1 : 1.35;
      const pos = [];
      const nor = [];
      const sway = [];
      const shade = [];
      const idx = [];
      const N = 17;
      const pt = (t) => [len * t * (1 - 0.15 * t), up * len * t * 0.8 - droop * len * 0.5 * t * t];
      for (let i = 1; i <= N; i++) {
        const t = i / N;
        const [px, py] = pt(t);
        const ll = 0.95 * Math.sin(Math.PI * (0.12 + t * 0.84)) + 0.1;
        for (const q of [-1, 1]) {
          const o = pos.length / 3;
          pos.push(px - 0.06, py, 0, px + 0.06, py, 0, px + 0.34 * ll + 0.1, py - 0.34 * ll, q * ll);
          nor.push(0, 1, 0, 0, 1, 0, 0.3, 0.8, q * 0.45);
          sway.push(t, t, t * 1.15 + 0.15);
          shade.push(0.75, 0.75, 1.15);
          idx.push(o, o + 1, o + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      g.userData = { sway, shade };
      addBlade(k, g, pick(['#5a8f35', '#6b9f3b', '#4b8232', '#86a63f'], r), mat4(tx, ty, tz, 0, f * 2.4, 0), 1.1);
      let prev = [0, 0];
      for (let i = 1; i <= 5; i++) { const c = pt(i / 5); k.at(mat4(tx, ty, tz, 0, f * 2.4, 0), () => k.rod([prev[0], prev[1], 0], [c[0], c[1], 0], 0.035, '#a8a04a', { seg: 4, sway: i / 5 })); prev = c; }
    }
    for (let i = 0; i < 6; i++) k.ball(tx + Math.cos(i * 1.05) * 0.24, ty - 0.18, tz + Math.sin(i * 1.05) * 0.24, 0.16, i % 2 ? '#a9843c' : '#7f9a3c', { sy: 1.15, seg: 8 });
    add(k.geo(), leaf, items, { tint: 0.08 });
  });

  // pokok hutan
  split(L.TREES, 3).forEach((items, v) => {
    const k = new Kit();
    k.cyl(0, 1, 0, 0.34, 0.2, 2.2, '#5d4430', { ao: 0.4, seg: 7 });
    const pal = [['#1f4a2a', '#5f943a'], ['#2a5427', '#86a93c'], ['#1c4632', '#4f8b4a']][v];
    for (const [x, y, z, s] of [[0, 3.6, 0, 1.55], [1, 2.8, 0.4, 1.1], [-0.95, 2.9, 0.3, 1.15], [0.1, 2.7, -0.95, 1.05], [0.1, 2.5, 0.95, 0.95]]) fluff(k, { x, y, z, r: s, n: lite ? 48 : 84, leaf: 0.37, rand: r, dark: pal[0], light: pal[1], sway: 0.35 });
    add(k.geo(), leaf, items);
  });

  // semak + bunga raya
  const bush = (flowers, seed) => {
    const rr = L.rng(seed);
    const k = new Kit();
    fluff(k, { y: 0.55, r: 0.78, n: 150, leaf: 0.195, rand: rr, dark: flowers ? '#245a33' : '#2f5f2a', light: flowers ? '#6fae48' : '#93b944', sway: 0.45, flowers });
    fluff(k, { x: 0.62, y: 0.36, z: 0.2, r: 0.5, n: 64, leaf: 0.19, rand: rr, dark: '#2a5a2c', light: '#82b043', sway: 0.4, flowers });
    fluff(k, { x: -0.55, y: 0.34, z: 0.32, r: 0.46, n: 58, leaf: 0.19, rand: rr, dark: '#2a5a2c', light: '#82b043', sway: 0.4, flowers });
    return k.geo();
  };
  add(bush(null, 3), low, L.BUSHES.filter((b) => !b[4]));
  add(bush(['#e5304d', '#f0506a', '#ff7f6b'], 4), low, L.BUSHES.filter((b) => b[4]));

  // rumput, lalang, padi, bunga liar
  const tuft = (n, h, w, cols, spread, bend = 0.35) => {
    const k = new Kit();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r();
      const d = spread * Math.sqrt(r());
      const hh = h * (0.65 + r() * 0.5);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const lx = Math.cos(a) * bend * hh;
      const lz = Math.sin(a) * bend * hh;
      const px = -Math.sin(a) * w;
      const pz = Math.cos(a) * w;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([x - px, 0, z - pz, x + px, 0, z + pz, x + lx * 0.4 + px * 0.8, hh * 0.6, z + lz * 0.4 + pz * 0.8, x + lx * 0.4 - px * 0.8, hh * 0.6, z + lz * 0.4 - pz * 0.8, x + lx, hh, z + lz], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
      const [b, t] = pick(cols, r);
      k.add(g, b, null, { top: t, sway: (q) => q * q });
    }
    return k.geo();
  };
  const many = (n, x0, x1, z0, z1, s0, s1, test) => {
    const out = [];
    for (let t = 0; out.length < n && t < n * 8; t++) {
      const x = x0 + r() * (x1 - x0);
      const z = z0 + r() * (z1 - z0);
      if (test(x, z)) out.push([x, z, s0 + r() * (s1 - s0), r() * 6.28]);
    }
    return out;
  };
  const q = lite ? 0.45 : 1;
  const no = { cast: false };
  const grass = (x, z) => L.isClear(x, z, -0.1) && Math.sin(x * 0.55) + Math.sin(z * 0.47 + x * 0.2) > -0.9 - r();
  add(tuft(7, 0.34, 0.036, [['#4f8232', '#a5c455'], ['#45782f', '#8fb548']], 0.24), low, many(6500 * q, -44, 44, -44, 44, 0.7, 1.35, grass), no);
  const semak = (x, z) => ['semakU', 'semakS'].includes(L.zoneAt(x, z)) && L.isClear(x, z, 0) && Math.sin(x * 0.9) * Math.cos(z * 0.8) > -0.5;
  add(tuft(13, 1.0, 0.03, [['#5a8a34', '#cdd07a'], ['#4d7d31', '#b7c765'], ['#6d8f3c', '#e5dca0']], 0.34, 0.3), low, many(1500 * q, -34, 34, -34, 34, 0.75, 1.15, semak), no);
  const rice = [[], []];
  L.PADDIES.forEach((p, i) => { for (let x = p.x0 + 0.35; x < p.x1 - 0.2; x += lite ? 0.62 : 0.46) for (let z = p.z0 + 0.3; z < p.z1 - 0.2; z += lite ? 0.55 : 0.42) rice[i === 1 || i === 2 ? 1 : 0].push([x + (r() - 0.5) * 0.1, z + (r() - 0.5) * 0.1, 0.85 + r() * 0.3, r() * 6.28, -0.3]); });
  add(tuft(8, 0.72, 0.026, [['#4b8a3a', '#9ccb55'], ['#55943c', '#b4d861']], 0.13, 0.4), low, rice[0], no);
  add(tuft(8, 0.82, 0.03, [['#7f8f38', '#f0c64e'], ['#8a8a36', '#e6b23e']], 0.13, 0.5), low, rice[1], no);
  const fl = (c) => { const k = new Kit(); for (let i = 0; i < 5; i++) { const a = i * 1.3; const x = Math.cos(a) * 0.18; const z = Math.sin(a) * 0.18; const h = 0.16 + r() * 0.12; k.rod([x, 0, z], [x, h, z], 0.01, '#4f8232', { seg: 3, sway: 0.2 }); for (let j = 0; j < 5; j++) k.ball(x + Math.cos(j * 1.256) * 0.035, h, z + Math.sin(j * 1.256) * 0.035, 0.03, c, { seg: 5, sway: 0.2, sy: 0.6 }); k.ball(x, h + 0.012, z, 0.02, '#f6c945', { seg: 5, sway: 0.2 }); } return k.geo(); };
  for (const c of ['#fff6e6', '#f6d04d', '#e98bb5']) add(fl(c), low, many(110 * q, -33, 33, -33, 33, 0.8, 1.3, (x, z) => L.isClear(x, z, 0.1)), no);
  // teratai di tepi sungai
  const pad = new Kit();
  pad.cyl(0, 0, 0, 0.3, 0.3, 0.015, '#4d8f4a', { seg: 14 }); pad.cyl(0.42, 0, 0.2, 0.2, 0.2, 0.015, '#5fa354', { seg: 12 });
  for (let j = 0; j < 8; j++) pad.ball(Math.cos(j * 0.785) * 0.07, 0.07, Math.sin(j * 0.785) * 0.07, 0.065, '#f49ac1', { sx: 0.5, sy: 1.2, sz: 0.5, seg: 6, rz: -Math.cos(j * 0.785) * 0.5, rx: Math.sin(j * 0.785) * 0.5 });
  const lily = [];
  for (let i = 0; i < 46; i++) { const z = -33 + r() * 66; const s = r() < 0.5 ? -1 : 1; if (!L.BRIDGES.some((b) => Math.abs(b.z - z) < 2)) lily.push([L.riverX(z) + s * (1.35 + r() * 0.6), z, 0.8 + r() * 0.6, r() * 6.28, -0.32]); }
  add(pad.geo(), low, lily, no);
}

// ------------------------------------------------------------------ gabungan
export function buildWorld(scene, lite) {
  const r = L.rng(4242);
  const solid = makeMat({});
  const plainFar = makeMat({ hole: false, rim: 0 });
  const mapCanvas = buildGround(scene, plainFar, lite);
  buildWater(scene);
  const k = new Kit();
  const glow = new Kit();
  const lamps = L.HOUSES.map((h) => house(k, glow, h, r));
  lamps.push(surau(k, glow, r));
  props(k, glow, r);
  const mesh = new THREE.Mesh(k.geo(), makeMat({ double: true }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = makeDepth();
  scene.add(mesh);
  scene.add(new THREE.Mesh(glow.geo(), makeMat({ glow: true, double: true })));
  plants(scene, lite);

  const spotMat = makeMat({ double: true, hole: false });
  const spots = {};
  for (const s of L.SPOTS) {
    if (!s.prop) continue;
    const m = new THREE.Mesh(spotProp(s.prop, r), spotMat);
    m.position.set(s.x, 0, s.z);
    m.castShadow = m.receiveShadow = true;
    m.customDepthMaterial = mesh.customDepthMaterial;
    scene.add(m);
    spots[s.id] = m;
  }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMat());
  sky.frustumCulled = false;
  scene.add(sky);

  // cahaya pelita: halo + tompok di tanah
  const halos = [];
  for (const l of lamps) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xff9d3c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    sp.scale.setScalar(3.4);
    sp.position.set(l.x, l.y, l.z + 0.2);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xff8a2c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    d.position.set(l.x, 0.04, l.z + 2.3);
    scene.add(sp, d);
    halos.push([sp, 0.85], [d, 0.42]);
  }
  return { mapCanvas, EXT, spots, sky, lamps, setGlow(g) { U.uGlow.value = g; halos.forEach(([o, a], i) => { o.material.opacity = a * g * (0.93 + 0.07 * Math.sin(U.uTime.value * 7 + i)); o.visible = g > 0.01; }); } };
}
