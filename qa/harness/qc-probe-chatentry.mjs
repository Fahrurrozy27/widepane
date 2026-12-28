// QC probe: after the user closes live chat, where is YouTube's native "re-open chat" entry point,
// and is it reachable with Cockpit on? Usage: node qc-probe-chatentry.mjs
import puppeteer from 'puppeteer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const extPath = path.resolve(here, '..', '..', 'extension');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, enableExtensions: true, pipe: true, args: ['--lang=en-US', '--mute-audio'] });
const ext = await browser.installExtension(extPath);
const extId = typeof ext === 'string' ? ext : ext.id;
const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
for (const enabled of [false, true]) {
  const p0 = await browser.newPage();
  await p0.goto(`chrome-extension://${extId}/popup/popup.html`);
  await p0.evaluate(async (e) => { await chrome.storage.sync.set({ enabled: e, showContext: true }); }, enabled);
  await p0.close();
  const page = await browser.newPage();
  await page.setUserAgent(ua);
  await page.setCookie({ name: 'PREF', value: 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
  await page.setViewport({ width: 3440, height: 1300 });
  await page.goto('https://www.youtube.com/watch?v=rFZHOHl-L8A', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('ytd-watch-flexy'); await sleep(8000);
  const fr = page.frames().find((f) => /\/live_chat\?/.test(f.url()));
  const h = fr && await fr.$('yt-live-chat-header-renderer #close-button button');
  if (h) await h.click();
  await sleep(3000);
  const info = await page.evaluate(() => {
    const all = [...document.querySelectorAll('button, a, yt-button-shape, tp-yt-paper-button')].filter((b) => /open panel|show chat/i.test(b.innerText || b.getAttribute('aria-label') || ''));
    const chain = (el) => { const out = []; for (let e = el; e && e !== document.body; e = e.parentElement) out.push(e.localName + (e.id ? '#' + e.id : '')); return out.slice(0, 12).join(' < '); };
    return all.map((b) => { const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { text: (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden', chain: chain(b) }; });
  });
  console.log(JSON.stringify({ enabled, active: await page.evaluate(() => document.documentElement.getAttribute('data-uw-active')), entries: info }, null, 1));
  await page.screenshot({ path: path.resolve(here, '..', 'screenshots', `qc-probe-chatentry-${enabled ? 'cockpit' : 'native'}.png`) });
  await page.close();
}
await browser.close();
