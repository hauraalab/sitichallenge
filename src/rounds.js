// Logik permainan tulen: pusingan, petunjuk, pendengaran, markah. Tiada DOM, tiada three.js.
import { SPOTS, ZONES, HOME, SPAWN, blocked, MARBLES } from './layout.js';

export const MODES = {
  santai: { name: 'Santai', secs: 480, flee: 0, clues: 5, note: '8 minit. Comot tak lari.' },
  biasa: { name: 'Biasa', secs: 330, flee: 1, clues: 4, note: '5½ minit. Comot lari sekali.' },
  cabaran: { name: 'Cabaran', secs: 240, flee: 2, clues: 3, note: '4 minit. Comot lari dua kali.' },
};
export const HEAR = 46; // jarak maksimum Comot dengar panggilan
export const CALL_COOLDOWN = 2.6;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];

/** Pilih tempat menyorok: jauh dari pemain, bukan tempat yang sama. */
export function pickSpot(from, usedIds, rand, minDist = 20, maxDist = 90) {
  const fresh = SPOTS.filter((s) => !usedIds.includes(s.id));
  const ok = fresh.filter((s) => dist(s, from) >= minDist && dist(s, from) <= maxDist);
  return pick(ok.length ? ok : fresh, rand);
}

const DIRS = ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'];
export function compass(from, to) {
  const a = Math.atan2(to.z - from.z, to.x - from.x);
  return DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
}

export const CLUES = {
  tapak: { name: 'Tapak kaki', lead: 'Tapak kaki halus atas tanah.' },
  bulu: { name: 'Gumpal bulu', lead: 'Bulu putih oren, memang bulu Comot.' },
  tulang: { name: 'Tulang ikan', lead: 'Tulang ikan kembung, baru lagi.' },
  benang: { name: 'Benang biru', lead: 'Benang biru dari bakul jahit Mak.' },
  susu: { name: 'Mangkuk susu', lead: 'Mangkuk susu dah licin dijilat.' },
};
const KINDS = Object.keys(CLUES);
const NOT_TEXT = {
  kolong: 'Tak ada kesan di bawah rumah orang. Comot bukan kat kolong.',
  pisang: 'Tak ada getah pisang langsung. Comot bukan di kebun pisang.',
  semak: 'Tak ada kemuncup melekat. Comot bukan dalam semak.',
};

/** Letak petunjuk di sepanjang laluan dari `from` ke tempat menyorok. */
export function placeClues(from, spot, n, rand, startKind = 0) {
  const out = [];
  const dx = spot.x - from.x;
  const dz = spot.z - from.z;
  const len = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < n; i++) {
    const t = 0.2 + (0.62 * (i + 0.5)) / n;
    for (let k = 0; k < 60; k++) {
      const side = (rand() - 0.5) * (4 + k * 0.25);
      const along = (rand() - 0.5) * (2 + k * 0.1);
      const x = from.x + dx * t - (dz / len) * side + (dx / len) * along;
      const z = from.z + dz * t + (dx / len) * side + (dz / len) * along;
      if (blocked(x, z) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 3)) continue;
      out.push({ id: `c${startKind + i}`, kind: KINDS[(startKind + i) % KINDS.length], x, z, found: false });
      break;
    }
  }
  return out;
}

/** Teks petunjuk makin spesifik ikut berapa banyak yang dah dijumpai untuk tempat semasa. */
export function clueText(clue, spot, nth, rand = Math.random) {
  const lead = CLUES[clue.kind].lead;
  if (nth === 0) return `${lead} Halanya ke ${compass(clue, spot)}.`;
  if (nth === 1) {
    const others = Object.keys(NOT_TEXT).filter((k) => k !== spot.kind);
    return `${lead} ${NOT_TEXT[pick(others, rand)]}`;
  }
  return `${lead} Comot mesti di ${ZONES[spot.zone].hint}!`;
}

/** Jawapan orang kampung. Sentiasa benar, tetapi kabur kalau Comot jauh. */
export function npcHint(npc, spot, asked) {
  const d = dist(npc, spot);
  if (npc.id === 'mak') return asked ? 'Panggil nama dia, lepas tu diam dan dengar.' : `Tadi Mak nampak dia lari ke arah ${compass(npc, spot)}.`;
  const where = compass(npc, spot);
  if (d < 14) return `Dengar macam ada budak kecil mengiau dekat-dekat sini, sebelah ${where}.`;
  if (npc.id === 'tokwan') return `Tok Wan nampak ekor putih tadi. Melintas ke ${where}.`;
  if (npc.id === 'kiah') return `Oh, Comot! Dia curi ikan Mak Cik, terus lari ke ${where}.`;
  return `Lepas sapu surau tadi, Pak Mail dengar loceng kecil dari arah ${where}.`;
}

/** Apa yang pemain dengar selepas memanggil. */
export function hearing(player, cat) {
  const d = dist(player, cat);
  const k = Math.max(0, 1 - d / HEAR);
  return {
    d,
    heard: d < HEAR,
    gain: 0.24 + 0.76 * Math.pow(k, 1.5),
    cutoff: 700 + 9000 * k * k,
    angle: Math.atan2(cat.z - player.z, cat.x - player.x),
    spread: 0.16 + 0.75 * (1 - k), // separuh lebar lengkok visual (radian): makin jauh makin kabur
  };
}
export function feedback(d) {
  if (d < 5) return 'Dekat sangat! Cari di sekeliling.';
  if (d < 12) return 'Bunyi dia kuat. Dah dekat.';
  if (d < 26) return 'Ada sahutan. Ikut arah bunyi.';
  if (d < HEAR) return 'Sayup-sayup je. Masih jauh.';
  return 'Sunyi. Cuba panggil dari tempat lain.';
}

/** Jam dalam game: 5:30 petang hingga 7:15 senja. */
export function clock(t) {
  const m = Math.round(17 * 60 + 30 + Math.min(1, t) * 105);
  return `${((m / 60) | 0) - 12}:${String(m % 60).padStart(2, '0')}`;
}

export const MARBLE_GOAL = 5;
export function goals({ left, total, marbles }) {
  return [
    { ok: true, text: 'Comot selamat sampai rumah' },
    { ok: left / total >= 0.3, text: 'Sampai sebelum langit merah' },
    { ok: marbles >= MARBLE_GOAL, text: `Jumpa ${MARBLE_GOAL} biji guli (${marbles}/${MARBLES.length})` },
  ];
}
export const START = SPAWN;
export const atHome = (p) => Math.hypot(p.x - HOME.x, p.z - HOME.z) < HOME.r;
