// Dev helper: load extension, open vod at 3440x1300, scroll conversation, inspect sticky header + recs.
import puppeteer from 'puppeteer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const browser = await puppeteer.launch({ headless: true, enableExtensions: true, pipe: true, args: ['--lang=en-US', '--mute-audio'] });
await browser.installExtension(path.resolve(here, '..', '..', 'extension'));
const page = await browser.newPage();
page.on('console', (m) => { if (/UltraWatch/.test(m.text())) console.log('CONSOLE', m.type(), m.text()); });
await page.setViewport({ width: 3440, height: 1300 });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await new Promise((r) => setTimeout(r, 7000));
await page.evaluate(() => { const c = document.querySelector('[data-uw-col="conversation"]'); if (c) c.scrollTop = 2000; });
await new Promise((r) => setTimeout(r, 2500));
const out = await page.evaluate(() => {
  const cs = (el, props) => el ? Object.fromEntries(props.map((p) => [p, getComputedStyle(el)[p]])) : null;
  const t = document.querySelector('#uw-conversation ytd-comments-header-renderer > #title');
  const tb = t?.getBoundingClientRect();
  const hit = tb ? document.elementFromPoint(tb.x + 300, tb.y + tb.height / 2) : null;
  const lock = document.querySelector('#related yt-lockup-view-model');
  const desc = (el, d = 0, max = 4) => {
    if (!el || d > max) return '';
    const b = el.getBoundingClientRect();
    let s = '  '.repeat(d) + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 4).join('.') : '') + ` ${Math.round(b.width)}x${Math.round(b.height)}\n`;
    for (const k of el.children) s += desc(k, d + 1, max);
    return s;
  };
  return {
    title: cs(t, ['position', 'top', 'zIndex', 'backgroundColor', 'height', 'display', 'containerType']),
    titleRect: tb && { y: tb.y, h: tb.height },
    hit: hit && (hit.tagName + '#' + hit.id + '.' + hit.className),
    baseBg: getComputedStyle(document.documentElement).getPropertyValue('--yt-spec-base-background'),
    lockup: desc(lock, 0, 6),
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
