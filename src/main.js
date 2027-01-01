// Gelung utama dan aliran permainan.
import * as THREE from 'three';
import * as L from './layout.js';
import * as G from './rounds.js';
import { buildWorld } from './world.js';
import { Daylight } from './daylight.js';
import { person, cat as makeCat, Flock, Bits, Motes, Butterflies, Pulse, clueItem, marble, pawTrail, ping } from './actors.js';
import { U } from './materials.js';
import { cull } from './kit.js';
import { GameAudio } from './audio.js';
import { Input } from './input.js';
import * as UI from './ui.js';
import { initPwa } from './pwa.js';

const { $, store } = UI;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const opts = { kid: 'melur', mode: 'biasa', sfx: 1, mus: 0.7, wave: true, lite: coarse && (navigator.deviceMemory || 8) <= 4, ...store.get('opts', {}) };
const save = () => store.set('opts', opts);
const LEAVES = ['#6fa23a', '#8fbb45', '#4f8f33', '#c9a04a'];

const audio = new GameAudio();
let renderer, scene, camera, world, light, flock, bits, motes, flies, pulse, kitty, tom, npcs, kids, input;
const cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), mode: 'title', k: 1, from: null };
const V = new THREE.Vector3();
const V2 = new THREE.Vector3();

// ------------------------------------------------------------------ keadaan
const S = { screen: 'load', t: 0, phase: 'cari', elapsed: 0, frozen: false };
const P = { x: L.SPAWN.x, y: 0, z: L.SPAWN.z, a: 0, v: 0 };
const C = { x: 0, y: 0, z: 0, state: 'duduk', spot: null };
window.__comot = { S, P, C, opts, G, L };

const mode = () => G.MODES[opts.mode];
const playing = () => S.screen === 'play' && !S.frozen && !UI.anyOpen();
const kid = () => kids[opts.kid];

function screen(s) { delete document.body.dataset.end; S.screen = s; document.body.dataset.screen = s; audio.scene = s === 'play' ? 'cari' : 'mula'; }

function resetRound() {
  for (const c of S.clues || []) scene.remove(c.obj);
  for (const m of S.marbles || []) scene.remove(m.obj);
  for (const t of S.trails || []) scene.remove(t);
  Object.assign(S, { phase: 'cari', elapsed: 0, flee: mode().flee, used: [], clues: [], trails: [], notes: [], marks: [], marbles: [], nClue: 0, nTotal: 0, nSpot: 0, nMar: 0, calls: 0, cool: 0, search: null, zone: null, asked: {}, warned: 0, reply: null, idle: 9, near: null, stepD: 0, pendingEnd: 0, tried: {} });
  Object.assign(P, { x: L.SPAWN.x, y: 0, z: L.SPAWN.z, a: Math.PI * 0.95, v: 0 });
  L.MARBLES.forEach(([x, z], i) => { const obj = marble(i); obj.position.set(x, L.walkY(x, z), z); scene.add(obj); S.marbles.push({ x, z, obj }); });
  kid().carry = false;
}
function hide(from, n, minD = 20) {
  const spot = G.pickSpot(from, S.used, Math.random, minD, S.used.length ? 42 : 90);
  S.used.push(spot.id);
  Object.assign(C, { spot, state: 'sorok', x: spot.x, z: spot.z, y: 0 });
  S.nSpot = 0;
  const cs = G.placeClues(from, spot, n, Math.random, S.nTotal);
  S.nTotal += cs.length;
  for (const c of cs) {
    c.obj = clueItem(c.kind);
    c.obj.position.set(c.x, L.walkY(c.x, c.z), c.z);
    c.obj.rotation.y = Math.random() * 6;
    scene.add(c.obj);
    S.clues.push(c);
    if (c.kind === 'tapak') trail(c.x, c.z, spot.x, spot.z, 9);
  }
  UI.tally(S.nClue, S.nTotal, S.nMar);
}
function trail(ax, az, bx, bz, n) { const t = pawTrail(ax, az, bx, bz, n); scene.add(t); S.trails.push(t); }

// ------------------------------------------------------------------ aliran
function toTitle() {
  UI.clearBubbles();
  resetRound();
  for (const m of S.marbles) m.obj.visible = false;
  screen('title');
  S.frozen = true;
  cam.mode = 'title';
  cam.k = 1;
  U.uHole.value.z = 0;
  const h = L.HOUSES[0];
  Object.assign(C, { state: 'duduk', x: h.x + h.stairX + 0.1, y: 1.0, z: h.z + h.d / 2 + 1.16 });
  kitty.mode = 'sit';
  kitty.root.rotation.y = 0.5;
  Object.assign(P, { x: -3.7, z: 21.9, a: -1.05 });
  showKid();
  modeNote();
}
function showKid() { for (const k in kids) kids[k].root.visible = k === opts.kid; }
function modeNote() {
  const b = store.get('best', {})[opts.mode];
  $('modenote').textContent = mode().note + (b ? ` Rekod awak: ${b.n} ikan, sampai ${G.clock(b.t)}.` : '');
}

function begin() {
  audio.start();
  audio.ui();
  UI.clearBubbles();
  resetRound();
  showKid();
  screen('play');
  $('goaltext').textContent = 'Cari Comot';
  UI.dial(0);
  UI.tally(0, 0, 0);
  // Comot lari dari tangga, kamera naik ke pandangan atas
  const h = L.HOUSES[0];
  Object.assign(C, { state: 'lari', x: h.x + h.stairX + 0.1, y: 1, z: h.z + h.d / 2 + 1.16, runT: 0 });
  hide({ x: C.x, z: C.z }, mode().clues, 24);
  Object.assign(C, { state: 'lari', x: h.x + h.stairX + 0.1, y: 1, z: h.z + h.d / 2 + 1.3, runT: 0 });
  P.x = -3.7; P.z = 21.9; P.a = -1.4;
  S.frozen = true;
  S.introT = calm ? 0.01 : 3.4;
  audio.rooster(L.REBAN.x, L.REBAN.z);
  cam.mode = 'play';
  cam.k = calm ? 1 : 0;
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone(), az: light.az };
}
function introDone() {
  S.frozen = false;
  C.state = 'sorok';
  C.x = C.spot.x; C.z = C.spot.z; C.y = 0;
  UI.say(npcs.mak.pos, 'Comot terkejut dengar ayam berkokok, terus lari! Cari dia sebelum senja ya.', 5.5, { name: 'Mak', h: 2.1 });
  audio.talk('mak');
  if (!store.get('taught')) setTimeout(() => S.screen === 'play' && UI.caption(coarse ? 'Seret jari untuk jalan. Tekan Panggil, lepas tu dengar.' : 'Jalan guna WASD. Tekan Space untuk panggil, lepas tu dengar.', 6), 2600);
}

function call() {
  if (!playing() || S.cool > 0 || S.search) return;
  S.cool = G.CALL_COOLDOWN;
  S.calls++;
  store.set('taught', true);
  $('call').classList.add('hit');
  setTimeout(() => $('call').classList.remove('hit'), 140);
  kid().callT = 0.9;
  audio.callOut(opts.kid === 'melur');
  audio.duck();
  pulse.call();
  flock.birds.forEach((b) => { if (Math.hypot(b.x - P.x, b.z - P.z) < 5) { b.flee = 1; b.tx = b.x + (b.x - P.x); b.tz = b.z + (b.z - P.z); } });
  if (S.phase === 'pulang') { UI.say(P, 'Pss pss!', 1, { h: 1.55 }); S.reply = { t: 1, held: true }; return; }
  UI.say(P, 'Pss pss pss! Comot!', 1.3, { h: 1.55 });
  S.reply = { t: 1.4 + Math.random() * 0.35 };
}
function reply() {
  const r = S.reply;
  S.reply = null;
  if (r.held) { audio.meow(P.x, P.z, { gain: 0.7, cutoff: 9000 }, { soft: true }); UI.say(C, 'Meow.', 1, { cat: true, h: 0.55 }); return; }
  const h = G.hearing(P, C);
  if (h.heard) {
    audio.meow(C.x, C.z, h);
    if (opts.wave) pulse.reply(h.angle, h.spread);
    wiggle(0.6);
  }
  UI.caption(G.feedback(h.d), 2.6);
  // Oyen, kucing gemuk di surau, pun suka menyahut
  const o = Math.hypot(P.x - tom.x, P.z - tom.z);
  if (o < 13) setTimeout(() => { audio.meow(tom.x, tom.z, { gain: 0.5, cutoff: 6000 }, { tom: true }); UI.say(tom, 'Mrrow?', 1.4, { cat: true, h: 1.1 }); }, 1300);
}
function wiggle(k) { const m = C.spot && world.spots[C.spot.id]; if (m && C.state === 'sorok') S.wig = { m, t: k }; }

function nearest() {
  let best = null;
  const tryIt = (d, r, o) => { if (d < r && (!best || d - r < best.s)) best = { ...o, s: d - r }; };
  for (const c of S.clues) if (!c.found) tryIt(Math.hypot(c.x - P.x, c.z - P.z), 1.45, { kind: 'clue', o: c, label: 'Tengok', key: c.id });
  if (S.phase === 'cari') for (const s of L.SPOTS) { const d = Math.hypot(s.x - P.x, s.z - P.z); tryIt(d, s.reach || 1.95, { kind: 'spot', o: s, label: 'Selongkar', key: s.id }); }
  for (const n of Object.values(npcs)) tryIt(Math.hypot(n.x - P.x, n.z - P.z), 1.95, { kind: 'npc', o: n, label: 'Tanya', key: n.id });
  return best;
}
function act() {
  const n = S.near;
  if (!playing() || !n || S.search) return;
  P.a = Math.atan2(n.o.x - P.x, n.o.z - P.z);
  if (n.kind === 'npc') {
    const q = n.o;
    const text = S.phase === 'pulang' ? { mak: 'Alhamdulillah, jumpa pun! Jom naik.', tokwan: 'Ha, dapat pun si Comot. Cepat balik, nak senja.', kiah: 'Comel betul! Suruh dia jangan curi ikan lagi.', mail: 'Baguslah dah jumpa. Hati-hati jalan balik.' }[q.id] : G.npcHint(q, C, S.asked[q.id]);
    if (S.phase === 'cari' && !(S.asked[q.id] && q.id === 'mak')) note(`${q.name}: ${text}`);
    S.asked[q.id] = true;
    q.wave = 1.1;
    audio.talk(q.id);
    UI.say(q.pos, text, 4.6, { name: q.name, h: 2.1 });
  } else if (n.kind === 'clue') {
    const c = n.o;
    c.found = true;
    scene.remove(c.obj);
    bits.burst(c.x, 0.2, c.z, 8, ['#ffe28a', '#ffce3a', '#fff'], 0.6);
    audio.pick(true);
    S.nClue++;
    const text = G.clueText(c, C.spot, S.nSpot++);
    S.marks.push({ x: c.x, z: c.z, n: S.marks.length + 1 });
    note(`${S.marks.length}. ${text}`);
    UI.caption(text, 5);
    UI.tally(S.nClue, S.nTotal, S.nMar);
  } else {
    S.search = { t: 1.05, spot: n.o };
    audio.rustle(n.o.kind);
  }
  $('act').hidden = true;
  S.near = null;
}
function note(t) { if (!S.notes.includes(t)) S.notes.push(t); }

const EMPTY = ['Kosong. Cuma daun kering.', 'Eh, katak je.', 'Ada labah-labah! Comot tiada di sini.', 'Tak ada. Cuba panggil lagi.', 'Cuma selipar lama Tok Wan.', 'Bukan sini. Dengar betul-betul arah bunyi.'];
function searched() {
  const s = S.search.spot;
  S.search = null;
  const isIn = C.state === 'sorok' && C.spot.id === s.id;
  const green = s.kind === 'semak' || s.kind === 'pisang';
  bits.burst(s.x, 0.5, s.z, green ? 20 : 11, green ? LEAVES : ['#c9a568', '#e0c28c', '#a08253'], 1);
  if (!isIn) { audio.nope(); UI.caption(S.tried[s.id] ? 'Dah cari sini tadi. Masih kosong.' : EMPTY[(Math.random() * EMPTY.length) | 0], 2.4); S.tried[s.id] = true; return; }
  if (S.flee > 0) { // terkejut lalu lari
    S.flee--;
    const from = { x: P.x, z: P.z };
    audio.meow(C.x, C.z, { gain: 1, cutoff: 11000 });
    UI.say(C, 'Meow!', 1.3, { cat: true, h: 0.9 });
    const sx = C.x;
    const sz = C.z;
    S.clues = S.clues.filter((c) => c.found || scene.remove(c.obj) === null);
    S.trails.splice(0).forEach((t) => scene.remove(t));
    S.nTotal = S.nClue;
    hide(from, 2, 17);
    trail(from.x, from.z, C.spot.x, C.spot.z, 20);
    S.tried = {};
    Object.assign(C, { state: 'lari', x: sx, z: sz, y: 0, runT: 0 });
    UI.caption('Comot terkejut dan lari! Ikut tapak kaki dia.', 4);
    note(`Comot lari dari ${s.name}, halanya ke ${G.compass(from, C.spot)}.`);
  } else {
    C.state = 'dukung';
    S.phase = 'pulang';
    kid().carry = true;
    kitty.mode = 'held';
    audio.pick(true);
    audio.meow(P.x, P.z, { gain: 0.9, cutoff: 10000 }, { soft: true });
    audio.purr(0.6);
    bits.burst(P.x, 1.2, P.z, 18, ['#ff6f8d', '#ff9db2', '#ffce3a'], 0.9);
    $('goaltext').textContent = 'Bawa Comot pulang';
    UI.say(P, 'Jumpa pun awak!', 2.4, { h: 1.6 });
    UI.caption('Ikut anak panah ke tangga rumah.', 4);
  }
}

function finish(win) {
  document.body.dataset.end = '1';
  S.frozen = true;
  S.phase = win ? 'menang' : 'kalah';
  UI.clearBubbles();
  $('act').hidden = true;
  input.clear();
  const T = mode().secs;
  cam.mode = win ? 'end' : 'play';
  if (win) {
    cam.k = calm ? 1 : 0;
    cam.from = { pos: cam.pos.clone(), look: cam.look.clone(), az: light.az };
    Object.assign(P, { x: -4.6, z: 22.2, a: 0.35 });
    audio.win();
    audio.purr(1.2);
    bits.burst(P.x, 1.3, P.z, 30, ['#ff6f8d', '#ffce3a', '#fff'], 1.2);
  } else audio.beduk(5);
  S.end = { t: calm ? 0.6 : 3, win };
  if (win) {
    const goals = G.goals({ left: T - S.elapsed, total: T, marbles: S.nMar });
    const n = goals.filter((g) => g.ok).length;
    const best = store.get('best', {});
    const t = S.elapsed / T;
    if (!best[opts.mode] || n > best[opts.mode].n || (n === best[opts.mode].n && t < best[opts.mode].t)) { best[opts.mode] = { n, t }; store.set('best', best); }
    S.end.data = { win, goals, head: 'Comot dah balik!', sub: `Awak sampai pukul ${G.clock(t)}. Mak dah siapkan ikan kembung untuk Comot.` };
  } else S.end.data = { win, goals: [], head: 'Dah senja', sub: S.nClue || S.calls > 2 ? 'Beduk dah berbunyi, kena balik dulu. Comot selamat tidur di rumah jiran. Esok kita cari awal sikit.' : 'Beduk dah berbunyi. Lain kali panggil Comot selalu dan ikut arah sahutannya.' };
}

// ------------------------------------------------------------------ kemas kini
const SPEED = 4.5;
function updatePlay(dt) {
  const k = kid();
  if (S.introT > 0) { S.introT -= dt; if (S.introT <= 0) introDone(); }
  if (S.end) { S.end.t -= dt; if (S.end.t <= 0) { const e = S.end; S.end = null; UI.result(e.data); } }
  if (!playing()) { P.v *= 0.8; if (!S.frozen) return; } else {
    S.elapsed += dt;
    S.cool = Math.max(0, S.cool - dt);
    $('call').style.setProperty('--cd', (S.cool / G.CALL_COOLDOWN).toFixed(3));
    const t = S.elapsed / mode().secs;
    if (S.warned < 1 && t > 0.72) { S.warned = 1; audio.beduk(2, 0.5); UI.caption(S.phase === 'pulang' ? 'Langit dah merah. Cepat balik!' : 'Langit dah merah. Cepat sikit!', 3.5); }
    if (S.warned < 2 && t > 0.9) { S.warned = 2; audio.beduk(3, 0.8); UI.caption('Matahari hampir terbenam!', 3.5); }
    if (t >= 1) return finish(false);
    if (S.reply && (S.reply.t -= dt) <= 0) reply();
    // jalan
    let [mx, mz] = S.search ? [0, 0] : input.move();
    const wade = L.zoneAt(P.x, P.z)?.startsWith('semak') && L.pathDist(P.x, P.z) > 1.3;
    const sp = SPEED * (wade ? 0.82 : 1);
    const px = P.x;
    const pz = P.z;
    const m = Math.hypot(mx, mz);
    if (m > 0.05) {
      [P.x, P.z] = L.resolve(P.x + mx * sp * dt, P.z + mz * sp * dt, px, pz);
      const want = Math.atan2(mx, mz);
      let d = ((want - P.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (d < -Math.PI) d += Math.PI * 2;
      P.a += d * Math.min(1, dt * 13);
    }
    const moved = Math.hypot(P.x - px, P.z - pz);
    P.v += (moved / Math.max(dt, 1e-3) - P.v) * Math.min(1, dt * 14);
    S.stepD += moved;
    if (S.stepD > 0.82) { S.stepD = 0; audio.step(L.onBridge(P.x, P.z) ? 'kayu' : wade ? 'semak' : 'tanah'); if (wade) bits.burst(P.x, 0.2, P.z, 1, LEAVES, 0.4); }
    // kawasan
    const z = L.zoneAt(P.x, P.z);
    if (z !== S.zone) { S.zone = z; if (z && S.elapsed > 2) UI.zone(UI.zoneName(z)); }
    // guli
    for (const q of S.marbles) if (!q.got && Math.hypot(q.x - P.x, q.z - P.z) < 0.75) { q.got = true; scene.remove(q.obj); S.nMar++; audio.pick(false); bits.burst(q.x, 0.2, q.z, 6, ['#8fd0ff', '#fff'], 0.5); UI.tally(S.nClue, S.nTotal, S.nMar); UI.caption(S.nMar === 1 ? 'Jumpa guli! Ada sepuluh biji tercicir di kampung.' : `Guli ke-${S.nMar}!`, 2); }
    // Comot bergerak sendiri dekat tempat menyorok
    if (S.phase === 'cari' && C.state === 'sorok') {
      const d = Math.hypot(C.x - P.x, C.z - P.z);
      if ((S.idle -= dt) < 0) { S.idle = d < 8 ? 2.4 + Math.random() * 2 : 11 + Math.random() * 9; if (d < 9) { audio.bell(C.x, C.z); wiggle(0.55); } else if (d < 26) audio.meow(C.x, C.z, { ...G.hearing(P, C), gain: G.hearing(P, C).gain * 0.4 }, { soft: true }); }
    }
    if (S.search) { k.bend = Math.min(1, k.bend + dt * 7); const pm = world.spots[S.search.spot.id]; if (pm) S.wig = { m: pm, t: 0.15 }; if ((S.search.t -= dt) <= 0) searched(); } else k.bend = Math.max(0, k.bend - dt * 6);
    // tindakan
    const n = S.search ? null : nearest();
    if ((n && n.key) !== (S.near && S.near.key)) { $('act').hidden = !n; if (n) $('act').lastElementChild.textContent = n.label; }
    S.near = n;
    if (S.phase === 'pulang' && G.atHome(P)) return finish(true);
  }
  // Comot
  if (C.state === 'lari') {
    C.runT += dt;
    const dx = C.spot.x - C.x;
    const dz = C.spot.z - C.z;
    const l = Math.hypot(dx, dz) || 1;
    const sp = C.runT < 0.35 ? 1.5 : 7.5;
    C.x += (dx / l) * sp * dt;
    C.z += (dz / l) * sp * dt;
    C.y = Math.max(L.walkY(C.x, C.z), C.y - dt * 3.2);
    kitty.mode = 'run';
    kitty.root.rotation.y = Math.atan2(dx, dz);
    if (C.runT > 1.9 || l < 0.6) { bits.burst(C.x, 0.3, C.z, 10, LEAVES, 0.7); Object.assign(C, { state: 'sorok', x: C.spot.x, z: C.spot.z, y: 0 }); }
  }
}

const ray = [0, 0];
function updateCamera(dt) {
  const W = renderer.domElement.clientWidth;
  const H = renderer.domElement.clientHeight;
  const asp = W / H;
  camera.aspect = asp;
  light.disc = null;
  const wide = Math.min(1, Math.max(0, (asp - 0.55) / 0.9));
  let pos;
  let look;
  let az = 0.62;
  let fov = 32;
  if (cam.mode === 'title') {
    const s = calm ? 0 : Math.sin(S.t * 0.16) * 0.35;
    if (asp > 1) { pos = V.set(-1.9 + s, 1.25, 26.6); look = V2.set(-7.1, 2.35 + s * 0.05, 18.6); fov = 40; } else { pos = V.set(-2.6 + s, 1.5, 28.6); look = V2.set(-5.35, -0.75, 19.4); fov = 44; }
    az = 0.3;
    light.disc = asp > 1 ? [-0.6, 0.36] : [-0.78, 0.3]; // matahari dalam gambar, cahaya sedikit dari depan
  } else if (cam.mode === 'end') {
    pos = V.set(asp > 1 ? -2 : -3.6, 1.7, 28.6); look = V2.set(asp > 1 ? -2.3 : -4.5, asp > 1 ? 1.5 : -0.5, 20); fov = asp > 1 ? 36 : 40; az = 0.5;
  } else {
    const dist = 25.5 - wide * 5.5;
    const under = L.underHouse(P.x, P.z) ? 0.9 : 1;
    const lx = Math.max(-31, Math.min(31, P.x)) + Math.sin(P.a) * P.v * 0.16;
    const lz = Math.max(-32.5, Math.min(31.5, P.z)) + Math.cos(P.a) * P.v * 0.14;
    look = V2.set(lx, 0.6, lz);
    const pitch = 0.98;
    pos = V.set(lx, 0.6 + Math.sin(pitch) * dist * under, lz + Math.cos(pitch) * dist * under);
  }
  if (cam.k < 1) {
    cam.k = Math.min(1, cam.k + dt / (cam.mode === 'end' ? 2.2 : 3.2));
    const e = cam.k < 0.5 ? 4 * cam.k ** 3 : 1 - (-2 * cam.k + 2) ** 3 / 2;
    cam.pos.lerpVectors(cam.from.pos, pos, e);
    cam.look.lerpVectors(cam.from.look, look, e);
    light.az = cam.from.az + (az - cam.from.az) * e;
    camera.fov = cam.fov0 + (fov - cam.fov0) * e;
  } else {
    const f = cam.mode === 'play' && S.screen === 'play' ? 1 - Math.exp(-dt * 5.5) : 1;
    cam.pos.lerp(pos, f);
    cam.look.lerp(look, f);
    light.az = az;
    camera.fov = fov;
    cam.fov0 = fov;
  }
  camera.position.copy(cam.pos);
  camera.lookAt(cam.look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // lubang pandangan di sekeliling pemain
  const on = cam.mode === 'play' && S.screen === 'play' && cam.k > 0.8;
  V.set(P.x, P.y + 0.75, P.z).applyMatrix4(camera.matrixWorldInverse);
  const depth = -V.z;
  V.applyMatrix4(camera.projectionMatrix);
  const b = renderer.getDrawingBufferSize(ray2);
  const want = on ? (L.underHouse(P.x, P.z) ? 3.4 : 1.75) : 0;
  cam.hole = (cam.hole || 0) + (want - (cam.hole || 0)) * Math.min(1, dt * 7);
  U.uHole.value.set((V.x * 0.5 + 0.5) * b.x, (V.y * 0.5 + 0.5) * b.y, on ? (cam.hole * b.y * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / depth : 0, depth);
}
const ray2 = new THREE.Vector2();
function project(x, y, z) { V.set(x, y, z).project(camera); return { x: (V.x * 0.5 + 0.5) * renderer.domElement.clientWidth, y: (-V.y * 0.5 + 0.5) * renderer.domElement.clientHeight }; }

let frames = 0;
let acc = 0;
let ratio = 1;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.25, (now - (S.last || now)) / 1000);
  S.last = now;
  step(Math.min(raw, 0.05));
  // turunkan resolusi kalau peranti tak larat
  acc += raw;
  if (++frames === 50) { const fps = frames / acc; if (document.visibilityState === 'visible') { if (fps < 38 && ratio > 0.6) setRatio(ratio - 0.15); else if (fps > 57 && ratio < 1) setRatio(Math.min(1, ratio + 0.05)); } frames = acc = 0; }
}
function setRatio(r) { ratio = r; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.lite ? 1.4 : 2) * r); }

function step(dt) {
  const paused = S.screen === 'play' && UI.anyOpen() && !S.frozen;
  if (!paused) S.t += dt;
  const t = S.t;
  U.uTime.value = t;
  if (S.screen === 'play' && !paused) updatePlay(dt);
  const day = S.screen === 'play' ? S.elapsed / mode().secs : 0.6;
  const dusk = Math.max(0, Math.min(1, (day - 0.62) / 0.3));
  U.uWind.value = 1;
  P.y = L.walkY(P.x, P.z);
  U.uPlayer.value.set(P.x, P.y, P.z);
  const k = kid();
  k.root.position.set(P.x, P.y, P.z);
  k.root.rotation.y = P.a;
  k.animate(dt, paused || S.frozen ? 0 : P.v, t);
  for (const n of Object.values(npcs)) {
    n.p.root.visible = S.screen !== 'title' || n.id !== 'mak';
    n.wave = Math.max(0, (n.wave || 0) - dt);
    n.p.wave += ((n.wave > 0 ? 1 : 0) - n.p.wave) * Math.min(1, dt * 8);
    const d = Math.hypot(P.x - n.x, P.z - n.z);
    const want = S.screen === 'play' && d < 5 ? Math.atan2(P.x - n.x, P.z - n.z) : n.face;
    n.a += Math.atan2(Math.sin(want - n.a), Math.cos(want - n.a)) * Math.min(1, dt * 4);
    n.p.root.rotation.y = n.a;
    n.p.animate(dt, 0, t + n.x);
  }
  // kucing
  if (C.state === 'dukung') {
    k.hold.getWorldPosition(V);
    Object.assign(C, { x: V.x, y: V.y - 0.16, z: V.z });
    if (S.phase === 'menang') { C.x = P.x + 0.75; C.z = P.z + 0.45; C.y = 0; kitty.mode = 'sit'; k.carry = false; k.wave += (1 - k.wave) * 0.05; kitty.root.rotation.y = -0.2; } else { k.wave = 0; kitty.root.rotation.y = P.a + 1.25; }
  } else k.wave = 0;
  kitty.root.visible = C.state !== 'sorok';
  kitty.root.position.set(C.x, C.y, C.z);
  kitty.animate(t, C.state === 'lari' ? 1 : 0);
  tom.c.animate(t * 0.45);
  flock.update(paused ? 0 : dt, t, S.screen === 'play' ? P : { x: 999, z: 999 });
  bits.update(paused ? 0 : dt);
  motes.update(t, S.screen === 'play' && cam.mode === 'play' ? cam.look : { x: -5, z: 13 }, dusk);
  flies.update(t, 1 - day);
  pulse.home(Math.atan2(L.HOME.z - P.z, L.HOME.x - P.x), S.phase === 'pulang' && !S.frozen ? 1 : 0);
  pulse.update(dt, P.x, P.y, P.z);
  if (S.screen === 'play') {
    for (const c of S.clues) if (!c.found) ping(c.obj, t + c.x, Math.max(0, 1 - Math.hypot(c.x - P.x, c.z - P.z) / 6));
    for (const m of S.marbles) if (!m.got) { ping(m.obj, t + m.x, 0); m.obj.visible = true; }
    UI.dial(day);
  }
  if (S.wig) { const w = S.wig; w.t -= dt; w.m.rotation.z = w.t > 0 ? Math.sin(t * 38) * 0.05 : 0; w.m.rotation.x = w.t > 0 ? Math.cos(t * 31) * 0.035 : 0; if (w.t <= 0) S.wig = null; }
  audio.dusk = day;
  audio.listener(P.x, P.z);
  updateCamera(dt);
  const far = cam.mode !== 'play' || cam.k < 1;
  if (far !== cam.far || Math.hypot(cam.look.x - cam.cx, cam.look.z - cam.cz) > 2) { Object.assign(cam, { far, cx: cam.look.x, cz: cam.look.z }); cull(cam.cx, cam.cz, far); }
  world.setGlow(light.set(day, cam.mode === 'play' && S.screen === 'play' ? cam.look : { x: -7, z: 17 }));
  world.sky.position.set(camera.position.x, 0, camera.position.z);
  UI.updateBubbles(paused ? 0 : dt, project, renderer.domElement.clientWidth, renderer.domElement.clientHeight);
  renderer.render(scene, camera);
}
window.__comot.step = (dt) => step(dt);
window.__comot.begin = begin;

// ------------------------------------------------------------------ mula
function wire() {
  for (const n of ['kid', 'mode']) for (const r of document.querySelectorAll(`input[name=${n}]`)) { r.checked = r.value === opts[n]; r.onchange = () => { opts[n] = r.value; save(); audio.ui(); showKid(); modeNote(); }; }
  $('play').onclick = begin;
  $('help').onclick = () => { audio.ui(); UI.open('d-help'); };
  const settings = () => { $('v-status').textContent = ''; $('v-changes').replaceChildren(); UI.open('d-set'); };
  $('settings').onclick = settings;
  $('p-set').onclick = settings;
  $('vol-sfx').value = opts.sfx; $('vol-mus').value = opts.mus; $('opt-wave').checked = opts.wave; $('opt-lite').checked = opts.lite;
  $('vol-sfx').oninput = (e) => { opts.sfx = +e.target.value; audio.setVol('bunyi', opts.sfx); save(); };
  $('vol-sfx').onchange = () => { audio.start(); audio.ui(); };
  $('vol-mus').oninput = (e) => { opts.mus = +e.target.value; audio.setVol('muzik', opts.mus); save(); };
  $('opt-wave').onchange = (e) => { opts.wave = e.target.checked; save(); };
  $('opt-lite').onchange = (e) => { opts.lite = e.target.checked; $('litenote').hidden = false; save(); };
  const book = () => { if (!playing()) return; audio.book(); input.clear(); UI.drawMap(world.mapCanvas, world.EXT, { x: P.x, z: P.z, a: P.a, marks: S.marks }); UI.notes(S.notes); UI.open('d-book'); };
  const pause = () => { if (!playing()) return; audio.ui(); input.clear(); UI.open('d-pause'); };
  input = new Input(renderer.domElement, { playing, call, act, book, pause });
  $('call').onclick = call; $('act').onclick = act; $('book').onclick = book; $('pause').onclick = pause;
  for (const id of ['call', 'act', 'book', 'pause']) $(id).addEventListener('keydown', (e) => e.code === 'Space' && e.preventDefault());
  $('p-resume').onclick = () => $('d-pause').close();
  $('p-restart').onclick = () => { $('d-pause').close(); begin(); };
  $('p-quit').onclick = () => { $('d-pause').close(); toTitle(); };
  $('e-again').onclick = () => { $('d-end').close(); begin(); };
  $('e-home').onclick = () => { $('d-end').close(); toTitle(); };
  $('d-end').oncancel = (e) => e.preventDefault();
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { if (S.screen === 'play') document.activeElement?.blur(); });
  document.addEventListener('visibilitychange', () => { const h = document.hidden; audio.suspend(h); if (h) pause(); });
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe($('stage'));
}
function resize() { const r = $('stage').getBoundingClientRect(); if (r.width && r.height) renderer.setSize(r.width, r.height, false); }

async function boot() {
  initPwa();
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch { $('loading').lastElementChild.textContent = 'Game ni perlukan WebGL. Cuba browser lain atau hidupkan hardware acceleration.'; return; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  setRatio(1);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.5, 420);
  light = new Daylight(scene, renderer, opts.lite);
  world = buildWorld(scene, opts.lite);
  kids = { melur: person('melur'), awang: person('awang') };
  for (const k of Object.values(kids)) scene.add(k.root);
  npcs = {};
  for (const n of L.NPCS) { const p = person(n.id); p.root.position.set(n.x, 0, n.z); scene.add(p.root); npcs[n.id] = { ...n, p, a: n.face, pos: { x: n.x, y: 0, z: n.z } }; }
  kitty = makeCat();
  scene.add(kitty.root);
  const tc = makeCat(true);
  tom = { c: tc, x: 27.4, y: 0.6, z: 14.1 };
  tc.root.position.set(tom.x, 0.6, tom.z);
  tc.root.rotation.y = -0.4;
  scene.add(tc.root);
  flock = new Flock(scene, audio);
  bits = new Bits(scene);
  motes = new Motes(scene, opts.lite);
  flies = new Butterflies(scene);
  pulse = new Pulse(scene);
  audio.vol = { bunyi: opts.sfx, muzik: opts.mus };
  audio.preload();
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => audio.start(), { capture: true }); // browser perlukan sentuhan sebelum bunyi
  wire();
  resize();
  toTitle();
  Object.assign(window.__comot, { renderer, scene, camera, audio, tom, npcs, finish, cam, act, call });
  requestAnimationFrame(frame);
}
boot();
