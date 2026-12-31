// node tools/make_icons.mjs: draws the icons of the installed website (public/manifest.json) from public/icon.svg.
// CHROME=<path> uses that browser.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const svg = readFileSync('public/icon.svg', 'utf8'), ground = /<rect[^>]*fill="(#\w+)"/.exec(svg)[1];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
// Android cuts a "maskable" icon to its own shape: the ground fills the square, and the drawing keeps clear of the edges.
for (const [name, size, part] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.8]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html { background: ${part < 1 ? ground : 'transparent'} } body { margin: 0; height: 100vh; display: grid; place-items: center } svg { width: ${part * 100}vw; display: block }</style>${svg}`);
  await page.screenshot({ path: `public/${name}.png`, omitBackground: true });
}
await browser.close();
