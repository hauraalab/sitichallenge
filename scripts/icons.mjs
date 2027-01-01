// Jana PNG icon daripada icon.svg guna Chromium (perlu Playwright).
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const svg = await readFile('public/icons/icon.svg', 'utf8');
const b = await chromium.launch();
const p = await b.newPage();
const full = svg.replace('rx="112" ', '');
for (const [name, size, src, pad] of [['icon-192', 192, svg, 0], ['icon-512', 512, svg, 0], ['maskable-512', 512, full, 0.07], ['apple-180', 180, full, 0]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>body{margin:0;background:${pad ? '#1f4fa3' : 'transparent'}}svg{display:block;width:${size * (1 - pad * 2)}px;margin:${size * pad}px}</style>${src}`);
  await p.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
}
await b.close();
