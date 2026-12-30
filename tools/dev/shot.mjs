// node tools/dev/shot.mjs <url path> <out.png> [width height] : a screenshot once the page title says "ready"
import { chromium } from 'playwright-core';
const [url, out, w = 1500, h = 500] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); process.exit(1); });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.location().url.endsWith('favicon.ico') && console.log(m.type(), m.text()));
await p.goto(`http://localhost:5199/${url}`);
await p.waitForFunction(() => document.title === 'ready', null, { timeout: 12000 }).catch((e) => console.log(e.message));
await p.screenshot({ path: out }); await b.close();
