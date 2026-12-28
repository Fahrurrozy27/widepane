// DOM probe (dev helper). Usage: node probe.mjs <url> [w] [h] [--ext]
import puppeteer from 'puppeteer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const w = +(process.argv[3] || 3440), h = +(process.argv[4] || 1300);
const useExt = process.argv.includes('--ext');
const browser = await puppeteer.launch({ headless: true, enableExtensions: useExt, pipe: true, args: ['--lang=en-US', '--mute-audio'] });
if (useExt) await browser.installExtension(path.resolve(here, '..', '..', 'extension'));
const page = await browser.newPage();
page.on('console', (m) => { if (/UltraWatch/.test(m.text())) console.log('CONSOLE', m.type(), m.text()); });
await page.setViewport({ width: w, height: h });
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 7000));
await page.evaluate(() => window.scrollTo(0, 900));
await new Promise((r) => setTimeout(r, 3000));
await page.evaluate(() => window.scrollTo(0, 0));
await new Promise((r) => setTimeout(r, 500));
const out = await page.evaluate(() => {
  const d = (el, depth, max) => {
    if (!el || depth > max) return '';
    const b = el.getBoundingClientRect();
    const id = el.id ? '#' + el.id : '';
    const cls = el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    const hidden = el.hidden ? ' [hidden]' : '';
    let s = '  '.repeat(depth) + el.tagName.toLowerCase() + id + cls + hidden + ` (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)})\n`;
    const kids = [...el.children];
    if (kids.length > 12) { kids.slice(0, 6).forEach((k) => (s += d(k, depth + 1, max))); s += '  '.repeat(depth + 1) + `... ${kids.length} children\n`; }
    else kids.forEach((k) => (s += d(k, depth + 1, max)));
    return s;
  };
  return {
    below: d(document.querySelector('#below'), 0, 3),
    secondaryInner: d(document.querySelector('#secondary-inner'), 0, 3),
    comments: d(document.querySelector('ytd-comments#comments'), 0, 5),
    playerChain: d(document.querySelector('#player'), 0, 5),
    flexy: document.querySelector('ytd-watch-flexy')?.getAttributeNames().join(' '),
    flexyStyle: document.querySelector('ytd-watch-flexy')?.getAttribute('style'),
    columns: d(document.querySelector('#columns'), 0, 1),
    meta: d(document.querySelector('ytd-watch-metadata'), 0, 3),
    htmlAttrs: document.documentElement.getAttributeNames().map((n) => n + '=' + document.documentElement.getAttribute(n)).join(' '),
  };
});
for (const [k, v] of Object.entries(out)) console.log('==== ' + k + '\n' + v);
if (process.argv.includes('--shot')) await page.screenshot({ path: path.resolve(here, '..', 'screenshots', 'probe.png') });
await browser.close();
