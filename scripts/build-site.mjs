// Bina satu laman: hub/ di root, dan setiap folder dalam challenges/ jadi sub-laman sendiri.
//   challenges/<slug>/challenge.json   wajib: { no, title, desc, cover, coverAlt }
//   ada package.json  -> `npm run build`, kemudian salin dist/
//   tiada             -> laman statik, salin terus
import { readdir, readFile, writeFile, rm, mkdir, cp, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const testOnly = process.argv.includes('--test');
const has = (f) => access(f).then(() => true, () => false);
const run = (dir, ...a) => { const r = spawnSync('npm', a, { cwd: dir, stdio: 'inherit' }); if (r.status) { console.error(`Gagal: npm ${a.join(' ')} dalam ${dir}`); process.exit(1); } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const list = [];
for (const d of (await readdir('challenges', { withFileTypes: true })).filter((d) => d.isDirectory())) {
  const dir = path.join('challenges', d.name);
  if (!/^[a-z0-9-]+$/.test(d.name)) throw new Error(`Nama folder "${d.name}" mesti huruf kecil, nombor dan sengkang sahaja`);
  const info = JSON.parse(await readFile(path.join(dir, 'challenge.json'), 'utf8'));
  for (const k of ['no', 'title', 'desc', 'cover', 'coverAlt']) if (!info[k]) throw new Error(`${dir}/challenge.json tiada "${k}"`);
  if (list.some((c) => c.no === info.no)) throw new Error(`Nombor challenge ${info.no} berulang`);
  const app = await has(path.join(dir, 'package.json'));
  const scripts = app ? JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8')).scripts || {} : {};
  if (app && !(await has(path.join(dir, 'node_modules')))) run(dir, await has(path.join(dir, 'package-lock.json')) ? 'ci' : 'install');
  list.push({ ...info, slug: d.name, dir, app, scripts });
}
list.sort((a, b) => b.no - a.no); // terbaru dahulu

if (testOnly) {
  for (const c of list) if (c.scripts.test) run(c.dir, 'test');
} else {
  await rm('site', { recursive: true, force: true });
  await mkdir('site');
  await cp('hub', 'site', { recursive: true });
  for (const c of list) {
    if (c.app) run(c.dir, 'run', 'build');
    await cp(c.app ? path.join(c.dir, 'dist') : c.dir, path.join('site', c.slug), { recursive: true });
    for (const f of ['index.html', c.cover]) if (!(await has(path.join('site', c.slug, f)))) throw new Error(`site/${c.slug}/${f} tiada selepas build`);
  }
  const card = (c, i) => `<li${i ? '' : ' class="baru"'}><a href="${c.slug}/"><img src="${c.slug}/${esc(c.cover)}" alt="${esc(c.coverAlt)}" width="1280" height="720"${i ? ' loading="lazy"' : ''}><div><b>${c.no}</b><h2>${esc(c.title)}</h2><p>${esc(c.desc)}</p><span>Main</span></div></a></li>`;
  const next = Math.max(0, ...list.map((c) => c.no)) + 1;
  const sealed = Array.from({ length: 5 }, (_, i) => `<li>${next + i}</li>`).join('');
  const html = (await readFile('hub/index.html', 'utf8')).replace('<!--CHALLENGES-->', () => list.map(card).join('\n')).replace('<!--TIKET-->', sealed);
  await writeFile('site/index.html', html);
  console.log(`site/: ${list.map((c) => c.slug).join(', ')}`);
}
