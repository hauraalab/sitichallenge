// Bina dist/: bundle dengan nama ber-hash, version.json, service worker.
import { build } from 'esbuild';
import { readFile, writeFile, rm, mkdir, cp, readdir } from 'node:fs/promises';
import path from 'node:path';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const log = JSON.parse(await readFile('changelog.json', 'utf8'));
if (log[0].version !== pkg.version) throw new Error(`changelog.json belum ada entri untuk ${pkg.version}`);
const now = new Date().toISOString();
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('public', 'dist', { recursive: true });

const out = await build({
  entryPoints: { app: 'src/main.js', style: 'src/style.css' },
  bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16'], outdir: 'dist/assets', entryNames: '[name]-[hash]', assetNames: '[name]-[hash]',
  loader: { '.woff2': 'file' }, metafile: true, legalComments: 'none',
  nodePaths: [], alias: {}, plugins: [{ name: 'fonts', setup(b) { b.onResolve({ filter: /\.woff2$/ }, (a) => ({ path: path.resolve(`node_modules/@fontsource/${a.path.startsWith('andika') ? 'andika' : 'sansita-swashed'}/files/${a.path}`) })); } }],
  define: { __VERSION__: JSON.stringify(pkg.version), __BUILD__: JSON.stringify(now), __ANNOUNCE__: JSON.stringify(process.env.ANNOUNCEMENTS_URL || 'announcements.json') },
});
const files = Object.keys(out.metafile.outputs).map((f) => f.replace('dist/', ''));
const find = (re) => files.find((f) => re.test(f));
const html = (await readFile('src/index.html', 'utf8')).replace('%CSS%', find(/style.*css$/)).replace('%JS%', find(/app.*js$/));
await writeFile('dist/index.html', html);
await writeFile('dist/version.json', JSON.stringify({ version: pkg.version, buildTime: now, changes: log[0].changes }, null, 2));
await writeFile('dist/changelog.json', JSON.stringify(log, null, 2));

const icons = (await readdir('dist/icons').catch(() => [])).map((f) => 'icons/' + f);
const audio = (await readdir('dist/audio')).map((f) => 'audio/' + f);
const list = ['./', 'manifest.webmanifest', ...files, ...icons, ...audio];
const sw = (await readFile('src/sw.js', 'utf8')).replaceAll('__VERSION__', JSON.stringify(pkg.version)).replaceAll('__FILES__', JSON.stringify(list));
if (/__[A-Z]+__/.test(sw)) throw new Error('sw.js masih ada placeholder');
new Function(sw); // pastikan sintaks sah
await writeFile('dist/sw.js', sw);
console.log(`v${pkg.version}`, files.map((f) => `${f} ${(out.metafile.outputs['dist/' + f].bytes / 1024).toFixed(0)}KB`).join(', '));
