import test from 'node:test';
import assert from 'node:assert/strict';
import { SPOTS, NPCS, MARBLES, HOME, SPAWN, HALF, blocked, resolve, rng, inRiver, inPaddy } from '../src/layout.js';
import { MODES, pickSpot, placeClues, clueText, compass, hearing, clock, goals, HEAR } from '../src/rounds.js';
import { isNewer } from '../src/semver.js';

// Flood fill dari tempat mula untuk pastikan semua benda penting boleh dicapai.
const STEP = 0.25;
const N = Math.round((HALF * 2) / STEP) + 1;
const idx = (v) => Math.round((v + HALF) / STEP);
const seen = new Uint8Array(N * N);
{
  const q = [[idx(SPAWN.x), idx(SPAWN.z)]];
  seen[q[0][1] * N + q[0][0]] = 1;
  while (q.length) {
    const [i, j] = q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a;
      const y = j + b;
      if (x < 0 || y < 0 || x >= N || y >= N || seen[y * N + x]) continue;
      if (blocked(x * STEP - HALF, y * STEP - HALF)) continue;
      seen[y * N + x] = 1;
      q.push([x, y]);
    }
  }
}
const reachable = (x, z, r) => {
  for (let i = idx(x - r); i <= idx(x + r); i++)
    for (let j = idx(z - r); j <= idx(z + r); j++) {
      if (i < 0 || j < 0 || i >= N || j >= N || !seen[j * N + i]) continue;
      if (Math.hypot(i * STEP - HALF - x, j * STEP - HALF - z) <= r) return true;
    }
  return false;
};

test('tempat mula tidak terhalang', () => assert.equal(blocked(SPAWN.x, SPAWN.z), false));
test('rumah boleh dicapai', () => assert.ok(reachable(HOME.x, HOME.z, 1)));
for (const s of SPOTS) test(`boleh sampai ke ${s.id}`, () => assert.ok(reachable(s.x, s.z, (s.reach || 1.9) - 0.1)));
for (const n of NPCS) test(`boleh sampai ke ${n.id}`, () => assert.ok(reachable(n.x, n.z, 1.8)));
MARBLES.forEach((m, i) => test(`guli ${i} boleh dikutip`, () => assert.ok(reachable(m[0], m[1], 0.7))));

test('petunjuk sentiasa dapat diletak di tempat yang boleh dicapai', () => {
  for (let seed = 0; seed < 300; seed++) {
    const r = rng(seed);
    const s = pickSpot(SPAWN, [], r);
    const cs = placeClues(SPAWN, s, 5, r);
    assert.ok(cs.length >= 4, `seed ${seed}: ${cs.length}`);
    for (const c of cs) assert.ok(reachable(c.x, c.z, 1.3), `seed ${seed} ${c.x},${c.z}`);
  }
});
test('tempat baharu tidak berulang', () => {
  const r = rng(5);
  const a = pickSpot(SPAWN, [], r);
  for (let i = 0; i < 50; i++) assert.notEqual(pickSpot(a, [a.id], r).id, a.id);
});
test('pemain tidak boleh masuk air', () => {
  const r = rng(9);
  let [x, z] = [SPAWN.x, SPAWN.z];
  for (let i = 0; i < 60000; i++) {
    const a = Math.floor(i / 90) * 2.4 + r() * 0.5;
    [x, z] = resolve(x + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, x, z);
    assert.ok(!inRiver(x, z) && !inPaddy(x, z));
  }
});
test('kompas', () => {
  const o = { x: 0, z: 0 };
  assert.equal(compass(o, { x: 0, z: -5 }), 'utara');
  assert.equal(compass(o, { x: 5, z: 0 }), 'timur');
  assert.equal(compass(o, { x: -5, z: 5 }), 'barat daya');
  assert.equal(compass(o, { x: -5, z: 0 }), 'barat');
});
test('petunjuk kedua tidak pernah menipu', () => {
  for (const s of SPOTS)
    for (const v of [0, 0.5, 0.99]) {
      const t = clueText({ kind: 'bulu', x: 0, z: 0 }, s, 1, () => v);
      if (s.kind === 'pisang') assert.doesNotMatch(t, /bukan di kebun/);
      if (s.kind === 'semak') assert.doesNotMatch(t, /bukan dalam semak/);
      if (s.kind === 'kolong') assert.doesNotMatch(t, /bukan kat kolong/);
    }
});
test('makin dekat makin kuat dan makin tepat', () => {
  const near = hearing({ x: 0, z: 0 }, { x: 4, z: 0 });
  const far = hearing({ x: 0, z: 0 }, { x: 35, z: 0 });
  assert.ok(near.gain > far.gain && near.cutoff > far.cutoff && near.spread < far.spread);
  assert.equal(hearing({ x: 0, z: 0 }, { x: HEAR + 1, z: 0 }).heard, false);
});
test('jam', () => { assert.equal(clock(0), '5:30'); assert.equal(clock(1), '7:15'); });
test('matlamat', () => {
  assert.equal(goals({ left: 100, total: 300, marbles: 5 }).filter((g) => g.ok).length, 3);
  assert.equal(goals({ left: 10, total: 300, marbles: 0 }).filter((g) => g.ok).length, 1);
});
test('setiap mod ada masa cukup untuk merentas kampung', () => {
  for (const m of Object.values(MODES)) assert.ok(m.secs > ((m.flee + 2) * 70) / 4.4);
});
test('perbandingan versi numerik', () => {
  assert.equal(isNewer('1.10.0', '1.9.0'), true);
  assert.equal(isNewer('1.9.0', '1.10.0'), false);
  assert.equal(isNewer('1.0.0', '1.0.0'), false);
});
