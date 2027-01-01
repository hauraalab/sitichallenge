// Lapisan DOM: HUD, buih cakap, buku nota, peta dan dialog.
import * as L from './layout.js';
import { ZONES } from './layout.js';
import { clock } from './rounds.js';

export const $ = (id) => document.getElementById(id);
const use = (id, cls = '', vb = '0 0 64 64') => `<svg class="${cls}" viewBox="${vb}"><use href="#${id}"/></svg>`;

export const store = {
  get(k, d) { try { const v = localStorage.getItem('comot.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('comot.' + k, JSON.stringify(v)); } catch { /* storan disekat */ } },
};

export function open(id) { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; return d; }
export const anyOpen = () => !!document.querySelector('dialog[open]');

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
let lastDial = -1;
export function dial(t) {
  const q = Math.round(t * 400);
  if (q === lastDial) return;
  lastDial = q;
  const a = Math.PI * (0.62 + 0.4 * t); // matahari turun ke barat (kiri)
  const x = 66 + Math.cos(a) * 52;
  const y = 66 - Math.sin(a) * 52;
  for (const id of ['dsun', 'dsunhalo']) { $(id).setAttribute('cx', x); $(id).setAttribute('cy', y); }
  $('dsun').setAttribute('fill', mix('#ffd23f', '#ff5a2e', Math.min(1, t * 1.1)));
  const k = Math.min(1, t * 1.6);
  const n = Math.max(0, (t - 0.7) / 0.3);
  $('ds1').setAttribute('stop-color', mix(mix('#6fb0dd', '#7a86c4', k), '#2a2f6e', n));
  $('ds2').setAttribute('stop-color', mix(mix('#ffe7b0', '#ffab5e', k), '#d8586a', n));
  $('dland').setAttribute('fill', mix('#2c6b48', '#1d2446', k));
  $('time').textContent = clock(t);
  $('dial').classList.toggle('late', t > 0.78);
}

export function tally(found, total, marbles) {
  $('paws').innerHTML = Array.from({ length: total }, (_, i) => use('i-paw', i < found ? 'on' : '')).join('');
  $('paws').setAttribute('aria-label', `${found} daripada ${total} petunjuk`);
  $('mar').lastChild.textContent = marbles;
  $('mar').setAttribute('aria-label', `${marbles} guli`);
}

let capT;
export function caption(text, sec = 3.2) { const c = $('caption'); c.textContent = text; c.classList.add('on'); clearTimeout(capT); capT = setTimeout(() => c.classList.remove('on'), sec * 1000); }
let zoneT;
export function zone(text) { const c = $('zone'); c.textContent = text; c.classList.add('on'); clearTimeout(zoneT); zoneT = setTimeout(() => c.classList.remove('on'), 1900); }

const bubbles = [];
export function say(pos, text, sec = 3, { name = '', cat = false, h = 1.75 } = {}) {
  for (const b of bubbles.filter((b) => b.pos === pos)) { b.el.remove(); bubbles.splice(bubbles.indexOf(b), 1); }
  const el = document.createElement('div');
  el.className = 'bubble' + (cat ? ' cat' : '');
  if (name) { const b = document.createElement('b'); b.textContent = name; el.append(b); }
  el.append(text);
  $('bubbles').append(el);
  bubbles.push({ el, pos, t: sec, h });
}
export function clearBubbles() { bubbles.splice(0).forEach((b) => b.el.remove()); $('caption').classList.remove('on'); $('zone').classList.remove('on'); }
export function updateBubbles(dt, project, W, H) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.t -= dt;
    if (b.t <= 0) { b.el.remove(); bubbles.splice(i, 1); continue; }
    const p = project(b.pos.x, (b.pos.y || 0) + b.h, b.pos.z);
    b.el.style.visibility = p.x < -60 || p.x > W + 60 || p.y < -60 || p.y > H + 90 ? 'hidden' : '';
    const w = b.el.offsetWidth;
    const h = b.el.offsetHeight;
    b.el.style.translate = `${Math.round(Math.max(10, Math.min(W - w - 10, p.x - w / 2)))}px ${Math.round(Math.max(118, Math.min(H - h - 20, p.y - h - 12)))}px`;
  }
}

// ------------------------------------------------------------------ peta
export function drawMap(src, EXT, g) {
  const c = $('map');
  const x = c.getContext('2d');
  const S = c.width;
  const R = 36;
  const k = S / (R * 2);
  const P = (v) => (v + R) * k;
  const sk = src.width / (EXT * 2);
  x.drawImage(src, (EXT - R) * sk, (EXT - R) * sk, R * 2 * sk, R * 2 * sk, 0, 0, S, S);
  x.fillStyle = 'rgba(255,246,214,.34)';
  x.fillRect(0, 0, S, S);
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#4f9fb5';
  x.lineWidth = 4.9 * k;
  x.beginPath();
  for (let z = -40; z <= 40; z++) x[z === -40 ? 'moveTo' : 'lineTo'](P(L.riverX(z)), P(z));
  x.stroke();
  L.PADDIES.forEach((p, i) => { x.fillStyle = i === 1 || i === 2 ? '#e3bd52' : '#8fbf52'; x.fillRect(P(p.x0), P(p.z0), (p.x1 - p.x0) * k, (p.z1 - p.z0) * k); });
  x.fillStyle = '#8a5a36';
  for (const b of L.BRIDGES) x.fillRect(P(L.riverX(b.z) - 3.5), P(b.z - b.half), 7 * k, b.half * 2 * k);
  const dot = (a, r, col) => { x.fillStyle = col; for (const t of a) { x.beginPath(); x.arc(P(t[0]), P(t[1]), r * (t[2] || 1) * k, 0, 7); x.fill(); } };
  dot(L.TREES, 2, '#3f7043');
  dot(L.BANANAS, 1.15, '#5f9e35');
  dot(L.BUSHES, 0.95, '#4d8a3c');
  dot(L.PALMS, 1.2, '#7fae3f');
  dot([[L.MANGO.x, L.MANGO.z]], 2.3, '#3f7f3a');
  const roof = (h, col) => { x.fillStyle = col; x.fillRect(P(h.x - h.w / 2 - 0.6), P(h.z - h.d / 2 - 0.5), (h.w + 1.2) * k, (h.d + 1) * k); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(P(h.x - h.w / 2 - 0.6), P(h.z), (h.w + 1.2) * k, (h.d / 2 + 0.5) * k); };
  L.HOUSES.forEach((h) => roof(h, { biru: '#b04b31', kayu: '#8a744f', kuning: '#478a6c' }[h.style]));
  roof(L.SURAU, '#2f7a5a'); roof(L.REBAN, '#9aa3a0'); roof(L.PONDOK, '#a98f5f');
  const label = (t, lx, lz, big) => { x.font = `${big ? 800 : 700} ${big ? 30 : 23}px ${big ? '"Sansita Swashed"' : 'Andika'}, sans-serif`; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = '#fbfaf4'; x.strokeText(t, P(lx), P(lz)); x.fillStyle = '#17264a'; x.fillText(t, P(lx), P(lz)); };
  label('Rumah', -4, 11); label('Tok Wan', -23, -2); label('Mak Cik Kiah', -2, -14); label('Kebun pisang', -24, -22); label('Semak', -2, -28); label('Semak', 26, 27); label('Sawah', 26.3, -19.3); label('Surau', 25, 6.4); label('Reban', -18, 18); label('Sungai', 12.5, 27);
  // petunjuk yang dah dijumpai
  for (const m of g.marks) { x.fillStyle = '#d5293d'; x.beginPath(); x.arc(P(m.x), P(m.z), 11, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 15px Andika,sans-serif'; x.textAlign = 'center'; x.fillText(m.n, P(m.x), P(m.z) + 5); }
  // pemain
  x.save(); x.translate(P(g.x), P(g.z)); x.fillStyle = '#1f4fa3'; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill(); x.stroke(); x.rotate(-g.a); x.fillStyle = '#ffce3a'; x.beginPath(); x.moveTo(0, 30); x.lineTo(-9, 17); x.lineTo(9, 17); x.fill(); x.restore();
  // mawar kompas
  x.save(); x.translate(S - 66, 92); x.fillStyle = '#fbfaf4'; x.beginPath(); x.arc(0, 0, 40, 0, 7); x.fill(); x.fillStyle = '#d5293d'; x.beginPath(); x.moveTo(0, -24); x.lineTo(9, 4); x.lineTo(-9, 4); x.fill(); x.fillStyle = '#1f4fa3'; x.beginPath(); x.moveTo(0, 30); x.lineTo(9, 4); x.lineTo(-9, 4); x.fill(); x.font = '700 21px Andika,sans-serif'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#fbfaf4'; x.strokeText('Utara', 0, -44); x.fillStyle = '#17264a'; x.fillText('Utara', 0, -44); x.restore();
}
export function notes(list, marks) {
  const o = $('notes');
  o.replaceChildren();
  if (!list.length) list = ['Belum ada petunjuk. Panggil Comot, tanya orang kampung, dan cari kilauan atas tanah.'];
  for (const t of list) { const li = document.createElement('li'); li.textContent = t; o.append(li); }
  void marks;
}
export const zoneName = (z) => (z ? ZONES[z].name : '');

export function result({ win, head, sub, goals }) {
  $('e-head').textContent = head;
  $('e-sub').textContent = sub;
  const n = goals.filter((g) => g.ok).length;
  $('e-fish').innerHTML = [0, 1, 2].map((i) => use('i-fish', i < n ? 'on' : '', '0 0 64 40')).join('');
  $('e-fish').setAttribute('aria-label', `${n} daripada 3 ikan`);
  $('e-fish').hidden = !win;
  $('e-goals').replaceChildren(...(win ? goals : []).map((g) => { const li = document.createElement('li'); li.textContent = g.text; if (g.ok) li.className = 'ok'; return li; }));
  $('e-again').textContent = win ? 'Main lagi' : 'Cuba lagi';
  open('d-end');
}
