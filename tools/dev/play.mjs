// node tools/dev/play.mjs "<query>" <script.mjs> [width height]: opens the game (dev server on port 5199) in Chrome and
// hands the page to the script's default export: async ({ page, shot, sleep, log }) => {...}. Page errors end the run.
// GAME=<address> opens another copy. CHROME=<path> uses that browser and draws without a graphics chip (slow).
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';

const [query, script, w = 1280, h = 800] = process.argv.slice(2);
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: [...(process.env.CHROME ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const touch = !!process.env.TOUCH, page = await browser.newPage({ viewport: { width: +w, height: +h }, hasTouch: touch, isMobile: touch }); // TOUCH=1: a phone or tablet
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.stack ?? e.message); });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(m.text())) { if (m.type() === 'error') errors++; console.log(m.type(), m.text().slice(0, 600)); } });
const sleep = (s) => page.waitForTimeout(s * 1000), shot = (name) => page.screenshot({ path: `.scratch/${name}.png` });
const stop = setTimeout(() => { console.log('TOO LONG'); process.exit(2); }, +(process.env.LIMIT ?? 60) * 1000);
await page.goto(`${process.env.GAME ?? "http://localhost:5199/"}?debug&${query}`);
for (let i = 0; i < 150 && !errors && !(await page.evaluate(() => !!window.app?.screen).catch(() => false)); i++) await sleep(0.1);
if (!errors && !(await page.evaluate(() => !!window.app?.screen))) { errors++; console.log('never started'); }
if (!errors) await (await import(pathToFileURL(script))).default({ page, shot, sleep, log: console.log }).catch((e) => { errors++; console.log('SCRIPT', e.message); });
clearTimeout(stop); await browser.close(); console.log(errors ? `${errors} errors` : 'no errors'); process.exit(errors ? 1 : 0);
