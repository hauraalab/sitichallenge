// Install, update detection, changelog dan announcement.
import { $, open, store } from './ui.js';
import { isNewer } from './semver.js';

/* global __VERSION__, __BUILD__, __ANNOUNCE__ */
export const VERSION = __VERSION__;
const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
const framed = (() => { try { return self !== top; } catch { return true; } })();
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null;
let server = null;
let reg = null;

const fresh = async (url) => { const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };

// ---------- install ----------
function installButtons() { const hide = standalone(); $('install').hidden = $('install2').hidden = hide; }
async function install() {
  if (prompt) {
    const p = prompt;
    prompt = null;
    p.prompt();
    const { outcome } = await p.userChoice;
    if (outcome === 'accepted') installButtons();
    return;
  }
  const b = $('inst-body');
  if (framed) b.innerHTML = '<p>Ini versi preview, jadi browser tak benarkan install dari sini. Buka game ni terus di laman webnya, lepas tu tekan butang Install sekali lagi.</p>';
  else if (ios) b.innerHTML = '<p>Di iPhone dan iPad, install dari Safari:</p><ol><li><span>Tekan Share <svg viewBox="0 0 24 24"><use href="#i-share"/></svg> di bar Safari.</span></li><li><span>Pilih <b>Add to Home Screen</b>.</span></li><li><span>Tekan <b>Add</b>. Comot akan ada di home screen awak.</span></li></ol>';
  else b.innerHTML = '<p>Browser ni tak buka tetingkap install secara automatik. Boleh buat sendiri:</p><ol><li><span>Buka menu browser (ikon tiga titik).</span></li><li><span>Pilih <b>Install app</b> atau <b>Add to Home screen</b>.</span></li></ol><p class="soft">Kalau pilihan tu tiada, game mungkin dah di-install, atau cuba guna Chrome atau Edge.</p>';
  open('d-install');
}

// ---------- update ----------
const fmt = (d) => { try { return new Date(d).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
async function check(manual) {
  try {
    server = await fresh('version.json');
    const newer = isNewer(server.version, VERSION);
    $('updatebar').hidden = !newer;
    if (newer) reg?.update().catch(() => {});
    if (manual) {
      $('v-status').textContent = newer ? `Versi ${server.version} dah ada.` : 'Awak dah guna versi terkini.';
      $('v-changes').replaceChildren(...(newer ? server.changes : []).map((c) => { const li = document.createElement('li'); li.textContent = c; return li; }));
      $('v-update').hidden = !newer;
    }
  } catch {
    if (manual) $('v-status').textContent = 'Tak dapat semak sekarang. Pastikan ada internet dan cuba lagi.';
  }
  announce();
}
async function update() {
  try { sessionStorage.setItem('comot.updating', server?.version || ''); } catch { /* */ }
  try {
    await reg?.update();
    const w = reg?.waiting || reg?.installing;
    if (w) {
      const swapped = new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      if (w.state !== 'installed') await new Promise((r) => { w.addEventListener('statechange', () => w.state === 'installed' && r()); setTimeout(r, 8000); });
      w.postMessage('skipWaiting');
      await Promise.race([swapped, new Promise((r) => setTimeout(r, 4000))]);
    }
    for (const k of await caches.keys()) if (k.startsWith('cari-comot-')) await caches.delete(k); // domain dikongsi challenge lain
  } catch { /* tetap reload */ }
  location.replace(`${location.pathname}?v=${Date.now()}`);
}

// ---------- announcement ----------
async function announce() {
  try {
    const list = await fresh(__ANNOUNCE__);
    const now = Date.now();
    const seen = store.get('seenAnn', []);
    const a = list.find((a) => !seen.includes(a.id) && (!a.starts_at || Date.parse(a.starts_at) <= now) && (!a.ends_at || Date.parse(a.ends_at) >= now) && (!a.min_version || isNewer(a.min_version, VERSION)));
    if (!a || document.querySelector('dialog[open]') || document.body.dataset.screen !== 'title') return;
    $('a-title').textContent = a.title;
    $('a-body').textContent = a.body;
    const d = open('d-ann');
    d.oncancel = (e) => { if (a.severity === 'critical') e.preventDefault(); };
    d.onclose = () => store.set('seenAnn', [...seen, a.id]);
  } catch { /* tiada announcement */ }
}

export function initPwa() {
  $('ver').textContent = `v${VERSION}`;
  $('v-now').textContent = `Versi ${VERSION}`;
  $('v-date').textContent = `(${fmt(__BUILD__)})`;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { $('install').hidden = $('install2').hidden = true; });
  installButtons();
  $('install').onclick = $('install2').onclick = install;
  $('updnow').onclick = $('v-update').onclick = update;
  $('updlater').onclick = () => { $('updatebar').hidden = true; };
  $('v-check').onclick = () => { $('v-status').textContent = 'Sedang semak…'; check(true); };
  try {
    const want = sessionStorage.getItem('comot.updating');
    sessionStorage.removeItem('comot.updating');
    if (want && isNewer(want, VERSION)) { $('a-title').textContent = 'Update belum masuk'; $('a-body').textContent = 'Tutup semua tab dan app Comot, lepas tu buka semula untuk dapat versi baharu.'; open('d-ann'); }
  } catch { /* */ }
  if (/[?&]v=\d+/.test(location.search)) history.replaceState(null, '', location.pathname);
  $('semua').hidden = framed || standalone();
  if (framed) return; // preview dalam iframe: tiada service worker
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'))
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { reg = r; }).catch(() => {});
  check();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  setInterval(check, 15 * 60 * 1000);
}
