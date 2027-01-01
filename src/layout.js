// Susun atur kampung. Data tulen sahaja (tiada three.js) supaya boleh diuji dengan Node.
// Paksi: +x = timur (kanan skrin), +z = selatan (bawah skrin). Unit = meter.

export const HALF = 34; // pemain boleh bergerak dalam ±HALF

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Air ----------
export const riverX = (z) => 11 + 2.6 * Math.sin(z * 0.085 + 0.6);
export const RIVER_HALF = 2.3;
export const BRIDGES = [
  { z: 3, half: 1.15 },
  { z: -20, half: 1.0 },
];
export const PADDIES = [
  { x0: 18.5, x1: 25.3, z0: -31, z1: -21.2 },
  { x0: 27.2, x1: 34, z0: -31, z1: -21.2 },
  { x0: 18.5, x1: 25.3, z0: -18.9, z1: -10.5 },
  { x0: 27.2, x1: 34, z0: -18.9, z1: -10.5 },
];
export const onBridge = (x, z) =>
  Math.abs(x - riverX(z)) < 3.6 && BRIDGES.some((b) => Math.abs(z - b.z) < b.half);
export const inRiver = (x, z, pad = 0) =>
  Math.abs(x - riverX(z)) < RIVER_HALF + pad && !BRIDGES.some((b) => Math.abs(z - b.z) < b.half - pad);
export const inPaddy = (x, z, pad = 0) =>
  PADDIES.some((p) => x > p.x0 - pad && x < p.x1 + pad && z > p.z0 - pad && z < p.z1 + pad);

// ---------- Bangunan ----------
export const HOUSES = [
  { id: 'mak', x: -4, z: 15.5, w: 9, d: 7, floor: 2, stairX: -1.6, style: 'biru' },
  { id: 'tokwan', x: -23, z: 3.5, w: 10, d: 8, floor: 2.15, stairX: 2.4, style: 'kayu' },
  { id: 'kiah', x: -2, z: -9.5, w: 8.5, d: 6.6, floor: 2, stairX: 2.2, style: 'kuning' },
];
export const STAIR = { w: 1.7, len: 2.3 };
export const HOME = { x: -5.6, z: 22.4, r: 2.3 }; // kaki tangga rumah Mak
export const SPAWN = { x: -3.1, z: 24.2 };
export const SURAU = { x: 25, z: 11, w: 8, d: 7.4 };
export const WELL = { x: -11.5, z: 6.5, r: 1.05 };
export const MANGO = { x: 4.2, z: 8.2, r: 0.6 };
export const PANGKIN = { x: 1.4, z: 9.2, w: 2.4, d: 1.5 };
export const REBAN = { x: -17.5, z: 20.5, w: 2.8, d: 1.7 };
export const PONDOK = { x: 30, z: -6, w: 3, d: 2.4 };
export const SAMPAN = { x: 7.6, z: 17.5, w: 1.3, d: 3.6 };

export function stilts(h) {
  const out = [];
  const nx = h.w > 9.5 ? 4 : 4;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < 3; j++)
      out.push([h.x - h.w / 2 + 0.35 + (i * (h.w - 0.7)) / (nx - 1), h.z - h.d / 2 + 0.35 + (j * (h.d - 0.7)) / 2]);
  return out;
}

// ---------- Laluan tanah ----------
export const PATHS = [
  [[-5.6, 24], [-10, 22.5], [-11.8, 15], [-9.2, 8], [-8.6, 0], [-8.6, -10], [-7.4, -17], [-3, -20], [4, -20], [18, -20], [33, -20]],
  [[-5.6, 24], [1, 22], [4.5, 15], [6.5, 8], [7, 3]],
  [[-8.8, 2.5], [0, 2.6], [7, 3], [17, 3], [20, 4.5], [22.5, 17], [25, 24], [29, 27]],
  [[-9, 6], [-15, 10.5], [-20.6, 10.5]],
  [[-8.6, -12], [-15, -14.5], [-23, -18.5], [-28, -24]],
  [[17, 3], [17, -7.5], [26.2, -8], [29, -8.5]],
  [[26.2, -8], [26.2, -31]],
  [[-3, -20], [-1, -25], [1, -28]],
  [[-10, 22.5], [-15.5, 23]],
  [[0.2, -3.4], [0.2, 2.6]],
];
export function pathDist(x, z) {
  let best = 1e9;
  for (const p of PATHS)
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1];
      const [bx, bz] = p[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
  return best;
}

// ---------- Tempat menyorok ----------
export const SPOTS = [
  { id: 'tw1', x: -25.8, z: 5.6, kind: 'kolong', zone: 'tokwan', prop: 'kayu', name: 'timbunan kayu api' },
  { id: 'tw2', x: -20.8, z: 2.2, kind: 'kolong', zone: 'tokwan', prop: 'raga', name: 'raga rotan' },
  { id: 'ki1', x: -4.2, z: -8.2, kind: 'kolong', zone: 'kiah', prop: 'tempayan', name: 'belakang tempayan' },
  { id: 'ki2', x: 0.4, z: -10.9, kind: 'kolong', zone: 'kiah', prop: 'guni', name: 'celah guni padi' },
  { id: 'pi1', x: -29, z: -15.5, kind: 'pisang', zone: 'pisang', prop: 'pisang', name: 'celah pokok pisang' },
  { id: 'pi2', x: -20.5, z: -22.5, kind: 'pisang', zone: 'pisang', prop: 'pisang', name: 'celah pokok pisang' },
  { id: 'pi3', x: -31, z: -27.5, kind: 'pisang', zone: 'pisang', prop: 'pisang', name: 'celah pokok pisang' },
  { id: 'pi4', x: -16.5, z: -29, kind: 'pisang', zone: 'pisang', prop: 'pisang', name: 'celah pokok pisang' },
  { id: 'se1', x: -7, z: -27, kind: 'semak', zone: 'semakU', prop: 'semak', name: 'semak tebal' },
  { id: 'se2', x: 4, z: -30.5, kind: 'semak', zone: 'semakU', prop: 'semak', name: 'semak tebal' },
  { id: 'se3', x: 4.2, z: -24.5, kind: 'semak', zone: 'semakU', prop: 'semak', name: 'semak tebal' },
  { id: 'se4', x: 20, z: 23.5, kind: 'semak', zone: 'semakS', prop: 'semak', name: 'semak tebal' },
  { id: 'se5', x: 31, z: 30, kind: 'semak', zone: 'semakS', prop: 'semak', name: 'semak tebal' },
  { id: 'se6', x: 31, z: 21.5, kind: 'semak', zone: 'semakS', prop: 'semak', name: 'semak tebal' },
  { id: 'sam', x: 7.6, z: 17.5, kind: 'lain', zone: 'sungai', prop: null, name: 'bawah sampan', reach: 2.8 },
  { id: 'pon', x: 30, z: -6, kind: 'lain', zone: 'sawah', prop: null, name: 'bawah pondok sawah', reach: 2.6 },
  { id: 'reb', x: -17.5, z: 20.5, kind: 'lain', zone: 'reban', prop: null, name: 'bawah reban ayam', reach: 2.4 },
];

export const ZONES = {
  mak: { name: 'Halaman rumah', hint: 'halaman rumah kita' },
  tokwan: { name: 'Rumah Tok Wan', hint: 'bawah rumah Tok Wan' },
  kiah: { name: 'Rumah Mak Cik Kiah', hint: 'bawah rumah Mak Cik Kiah' },
  pisang: { name: 'Kebun pisang', hint: 'kebun pisang' },
  semakU: { name: 'Semak-samun utara', hint: 'semak-samun sebelah utara' },
  semakS: { name: 'Semak-samun selatan', hint: 'semak-samun belakang surau' },
  sungai: { name: 'Tebing sungai', hint: 'tebing sungai' },
  sawah: { name: 'Sawah padi', hint: 'tepi sawah padi' },
  surau: { name: 'Surau kampung', hint: 'kawasan surau' },
  reban: { name: 'Reban ayam', hint: 'sekitar reban ayam' },
};
export function zoneAt(x, z) {
  if (x > -36 && x < -14 && z < -11.5) return 'pisang';
  if (x >= -14 && x < 9 && z < -21) return 'semakU';
  if (x > 15 && z > 17.5) return 'semakS';
  if (x > 15.5 && z < -3.5) return 'sawah';
  if (x > 18 && z > 5) return 'surau';
  if (x < -16 && z > -3 && z < 10) return 'tokwan';
  if (x < -13 && z > 15) return 'reban';
  if (x > -8 && x < 4.5 && z < -4 && z > -15) return 'kiah';
  if (x > -10 && x < 4 && z > 11) return 'mak';
  if (x > 5.5 && x < 17) return 'sungai';
  return null;
}

// ---------- Orang kampung ----------
export const NPCS = [
  { id: 'mak', name: 'Mak', x: -8.4, z: 21.4, face: 0.5 },
  { id: 'tokwan', name: 'Tok Wan', x: -18.6, z: 10.9, face: 0.3 },
  { id: 'kiah', name: 'Mak Cik Kiah', x: 3.6, z: -5.4, face: -0.4 },
  { id: 'mail', name: 'Pak Mail', x: 20.2, z: 9.4, face: -0.9 },
];

export const MARBLES = [
  [-13.5, 3.2], [-32, 9.5], [6.2, -6.5], [-26.5, -30.8], [-11.5, -32], [26.2, -31.5], [32.2, 3], [15.9, 29], [-27, 28], [5.5, 29.5],
];

// ---------- Tumbuhan (deterministik) ----------
const R = rng(20260731);
const clear = (x, z, pad) => {
  if (pathDist(x, z) < 1.1 + pad) return false;
  if (inRiver(x, z, pad + 0.9) || inPaddy(x, z, pad + 0.6) || onBridge(x, z)) return false;
  for (const h of HOUSES) if (Math.abs(x - h.x) < h.w / 2 + 1 + pad && z > h.z - h.d / 2 - 1 - pad && z < h.z + h.d / 2 + 3.4 + pad) return false;
  for (const b of [SURAU, PANGKIN, REBAN, PONDOK, SAMPAN])
    if (Math.abs(x - b.x) < b.w / 2 + 1 + pad && Math.abs(z - b.z) < b.d / 2 + 1 + pad) return false;
  if (Math.hypot(x - WELL.x, z - WELL.z) < 2 + pad || Math.hypot(x - MANGO.x, z - MANGO.z) < 1.6 + pad) return false;
  if (Math.hypot(x - HOME.x, z - HOME.z) < 4.5 || Math.hypot(x - SPAWN.x, z - SPAWN.z) < 3) return false;
  for (const n of NPCS) if (Math.hypot(x - n.x, z - n.z) < 1.5 + pad) return false;
  for (const m of MARBLES) if (Math.hypot(x - m[0], z - m[1]) < 0.9 + pad) return false;
  return true;
};
export const isClear = clear;
const farFromSpots = (x, z, r) => SPOTS.every((s) => Math.hypot(x - s.x, z - s.z) > r);

export const BANANAS = [];
for (let gx = -33; gx <= -14.5; gx += 3.7)
  for (let gz = -32; gz <= -12; gz += 3.5) {
    const x = gx + (R() - 0.5) * 1.3;
    const z = gz + (R() - 0.5) * 1.3;
    if (clear(x, z, 0.1) && farFromSpots(x, z, 1.5)) BANANAS.push([x, z, 0.85 + R() * 0.4, R() * 6.28]);
  }
for (const [x, z] of [[-10.5, 12.5], [-13.6, -4], [6.4, -12.5], [-31.5, 0], [-31.8, 15]]) BANANAS.push([x, z, 1, R() * 6.28]);
// rumpun rapat di sekeliling setiap tempat menyorok pisang
for (const s of SPOTS.filter((s) => s.kind === 'pisang'))
  for (const a of [0.5, 2.3, 4.2]) BANANAS.push([s.x + Math.cos(a) * 1.5, s.z - Math.abs(Math.sin(a)) * 0.9 - 0.2, 0.9 + R() * 0.3, R() * 6.28]);

export const PALMS = [];
for (const [x, z] of [
  [-13, 27], [-9.2, 29.5], [1.5, 27.5], [8.5, 23.5], [-20, 27], [-14.5, 13.5], [-30, 21], [-33, 6], [-15.5, -7], [-30.5, -6],
  [6.6, -2.2], [7.2, -16], [7.5, -28.5], [16.8, 9.5], [18, 15.5], [16.6, -2], [33, 9], [32.5, 0], [16.2, -12], [15.9, -27], [33, 15.5], [16.5, 21], [23, 31.5], [5.3, 1],
]) PALMS.push([x, z, 0.9 + R() * 0.35, R() * 6.28]);

export const BUSHES = []; // [x,z,skala,putaran,bunga?]
const scatter = (n, x0, x1, z0, z1, s0, s1, flower, gap = 1.7) => {
  for (let i = 0, t = 0; i < n && t < n * 14; t++) {
    const x = x0 + R() * (x1 - x0);
    const z = z0 + R() * (z1 - z0);
    const s = s0 + R() * (s1 - s0);
    if (!clear(x, z, 0.25) || !farFromSpots(x, z, 2)) continue;
    if (BUSHES.some((b) => Math.hypot(b[0] - x, b[1] - z) < gap) || PALMS.some((b) => Math.hypot(b[0] - x, b[1] - z) < 1.6)) continue;
    BUSHES.push([x, z, s, R() * 6.28, flower]);
    i++;
  }
};
scatter(24, -14, 8, -33, -22, 0.8, 1.25, false, 2.5);
scatter(26, 17, 33.5, 18.5, 33, 0.8, 1.25, false, 2.5);
scatter(14, -33, 7, 24, 33, 0.7, 1, false, 3);
scatter(16, -33, 33, -33, 33, 0.6, 0.9, true, 3);
for (const [x, z] of [[1.9, 18.9], [2.2, 20.7], [-10.6, 18.5], [3.4, -7.4], [-7.5, -7], [-29.5, 7], [-16.4, 7.4]]) BUSHES.push([x, z, 0.75, R() * 6.28, true]);
for (const s of SPOTS.filter((s) => s.kind === 'semak'))
  for (const a of [0.1, 1.55, 3.05]) BUSHES.push([s.x + Math.cos(a) * 1.35, s.z - Math.sin(a) * 0.9 - 0.25, 1 + R() * 0.3, R() * 6.28, false]);

export const TREES = []; // hutan keliling + beberapa pokok rendang
for (let a = 0; a < 6.283; a += 0.078) {
  const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  for (const ring of [36.3, 40.5]) {
    const r = (ring + R() * 2.4) * Math.min(k, 1.32);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x - riverX(z)) < 4.2) continue;
    TREES.push([x, z, 0.85 + R() * 0.75, R() * 6.28]);
  }
}
for (const [x, z, s] of [[-32, -9.5, 0.95], [-13.5, -10.5, 0.8], [9, 32, 0.9], [-24, 15.5, 0.95], [18, 32.5, 0.8]]) TREES.push([x, z, s, R() * 6.28]);

// ---------- Perlanggaran ----------
export const CIRCLES = [];
export const BOXES = [];
for (const h of HOUSES) {
  for (const [x, z] of stilts(h)) CIRCLES.push([x, z, 0.24]);
  BOXES.push([h.x + h.stairX - STAIR.w / 2, h.z + h.d / 2 - 0.2, h.x + h.stairX + STAIR.w / 2, h.z + h.d / 2 + STAIR.len]);
}
for (const b of [SURAU, PANGKIN, REBAN, PONDOK, SAMPAN]) BOXES.push([b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2]);
CIRCLES.push([WELL.x, WELL.z, WELL.r], [MANGO.x, MANGO.z, MANGO.r]);
for (const b of BANANAS) CIRCLES.push([b[0], b[1], 0.42 * b[2]]);
for (const p of PALMS) CIRCLES.push([p[0], p[1], 0.32]);
for (const b of BUSHES) CIRCLES.push([b[0], b[1], 0.62 * b[2]]);
for (const t of TREES) CIRCLES.push([t[0], t[1], 0.55]);
for (const s of SPOTS) if (s.kind === 'kolong') CIRCLES.push([s.x, s.z, 0.55]);
for (const n of NPCS) CIRCLES.push([n.x, n.z, 0.4]);

const CELL = 4;
const grid = new Map();
const key = (i, j) => i * 1000 + j;
CIRCLES.forEach((c) => {
  for (let i = Math.floor((c[0] - 2) / CELL); i <= Math.floor((c[0] + 2) / CELL); i++)
    for (let j = Math.floor((c[1] - 2) / CELL); j <= Math.floor((c[1] + 2) / CELL); j++) {
      const k = key(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(c);
    }
});
export const BODY = 0.34;

/** Betulkan kedudukan (x,z) supaya badan tidak menembusi halangan. */
export function resolve(x, z, px = x, pz = z, r = BODY) {
  x = Math.max(-HALF, Math.min(HALF, x));
  z = Math.max(-HALF, Math.min(HALF, z));
  for (let pass = 0; pass < 2; pass++) {
    for (const c of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
      const dx = x - c[0];
      const dz = z - c[1];
      const d = Math.hypot(dx, dz);
      const m = c[2] + r;
      if (d < m) {
        if (d < 1e-4) { x = px; z = pz; } else { x = c[0] + (dx / d) * m; z = c[1] + (dz / d) * m; }
      }
    }
    for (const [x0, z0, x1, z1] of BOXES) {
      const cx = Math.max(x0, Math.min(x1, x));
      const cz = Math.max(z0, Math.min(z1, z));
      const dx = x - cx;
      const dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-4) { x = cx + (dx / d) * r; z = cz + (dz / d) * r; }
      else {
        const e = [[x - x0, -1, 0], [x1 - x, 1, 0], [z - z0, 0, -1], [z1 - z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        x += e[1] * (e[0] + r);
        z += e[2] * (e[0] + r);
      }
    }
  }
  const wet = (a, b) => inRiver(a, b, 0.15) || inPaddy(a, b, 0.1);
  if (wet(x, z)) {
    if (!wet(x, pz)) z = pz;
    else if (!wet(px, z)) x = px;
    else { x = px; z = pz; }
  }
  return [x, z];
}
export const blocked = (x, z) => {
  const [a, b] = resolve(x, z);
  return Math.hypot(a - x, b - z) > 0.02 || inRiver(x, z, 0.15) || inPaddy(x, z, 0.1) || Math.abs(x) > HALF || Math.abs(z) > HALF;
};

export const underHouse = (x, z) =>
  HOUSES.find((h) => Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2) || null;

const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Ketinggian tanah (mesh). */
export function terrainY(x, z) {
  let y = -1.15 * (1 - smooth(1.5, 3.1, Math.abs(x - riverX(z))));
  for (const p of PADDIES) {
    const d = Math.min(x - p.x0, p.x1 - x, z - p.z0, p.z1 - z);
    y = Math.min(y, -0.34 * smooth(-0.35, 0.25, d));
  }
  return y;
}
/** Ketinggian tapak kaki pemain. */
export const walkY = (x, z) => {
  if (!onBridge(x, z)) return terrainY(x, z);
  const t = Math.abs(x - riverX(z)) / 3.6;
  return 0.12 + 0.34 * Math.cos(Math.min(1, t) * Math.PI * 0.5);
};
