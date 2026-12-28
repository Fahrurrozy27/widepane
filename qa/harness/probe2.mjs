// Dev probe for iteration 2: event order, #below shelves, comment thread geometry, chat collapse attributes.
// Usage: node probe2.mjs   (extension NOT loaded = native YouTube)
import puppeteer from 'puppeteer';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, pipe: true, args: ['--lang=en-US', '--mute-audio'] });
const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
async function open(url) {
  const page = await browser.newPage();
  await page.setUserAgent(ua);
  await page.setCookie({ name: 'PREF', value: 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
  await page.setViewport({ width: 3440, height: 1300 });
  await page.evaluateOnNewDocument(() => {
    const t0 = performance.now(); const log = (window.__ev = []);
    for (const e of ['yt-navigate-start', 'yt-navigate-finish', 'yt-page-data-updated', 'yt-page-data-fetched', 'yt-page-type-changed', 'DOMContentLoaded']) {
      (e === 'DOMContentLoaded' ? document : window).addEventListener(e, () => {
        const f = document.querySelector('ytd-watch-flexy');
        log.push(`${Math.round(performance.now() - t0)}ms ${e} flexy=${!!f} chat=${f ? ['should-stamp-chat', 'live-chat-present', 'live-chat-present-and-expanded', 'response-has-comments'].filter((a) => f.hasAttribute(a)).join(',') : ''}`);
      }, true);
    }
    const mo = new MutationObserver(() => {
      const f = document.querySelector('ytd-watch-flexy');
      if (!f) return;
      mo.disconnect();
      new MutationObserver((rs) => { for (const r of rs) log.push(`${Math.round(performance.now() - t0)}ms attr ${r.attributeName}=${f.hasAttribute(r.attributeName)}`); })
        .observe(f, { attributes: true, attributeFilter: ['should-stamp-chat', 'live-chat-present', 'live-chat-present-and-expanded', 'response-has-comments', 'video-id'] });
    });
    mo.observe(document, { childList: true, subtree: true });
  });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('ytd-watch-flexy');
  await sleep(8000);
  return page;
}
const kids = () => {
  const d = (el, depth, max) => {
    if (!el || depth > max) return '';
    const b = el.getBoundingClientRect();
    let s = '  '.repeat(depth) + el.localName + (el.id ? '#' + el.id : '') + (el.hidden ? '[hidden]' : '') + ` ${Math.round(b.width)}x${Math.round(b.height)} ${(el.innerText || '').trim().slice(0, 40).replace(/\n/g, ' ')}\n`;
    for (const k of el.children) s += d(k, depth + 1, max);
    return s;
  };
  return d(document.querySelector('#below'), 0, 3);
};

// live page
let page = await open('https://www.youtube.com/watch?v=rFZHOHl-L8A');
console.log('=== LIVE events\n' + (await page.evaluate(() => window.__ev.join('\n'))));
console.log('=== LIVE #below\n' + (await page.evaluate(kids)));
const fr = page.frames().find((f) => /\/live_chat\?/.test(f.url()));
const h = fr && await fr.$('yt-live-chat-header-renderer #close-button button');
if (h) await h.click();
await sleep(3000);
console.log('=== LIVE after close', await page.evaluate(() => {
  const f = document.querySelector('ytd-watch-flexy');
  const fr = document.querySelector('ytd-live-chat-frame#chat');
  const t = document.querySelector('#teaser-carousel');
  const tb = t?.getBoundingClientRect();
  return JSON.stringify({ flexy: f.getAttributeNames().filter((a) => /chat|panel/.test(a)), frameAttrs: fr?.getAttributeNames(), teaser: t && { hidden: t.hidden, w: tb.width, h: tb.height, html: t.innerText.slice(0, 80), parent: t.parentElement.id }, chatContainerH: document.querySelector('#chat-container')?.getBoundingClientRect().height });
}));
await page.close();

// replay event order
page = await open('https://www.youtube.com/watch?v=dBs1dwLKG5c');
console.log('=== REPLAY events\n' + (await page.evaluate(() => window.__ev.join('\n'))));
await page.close();

// vod comment geometry
page = await open('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
console.log('=== VOD events\n' + (await page.evaluate(() => window.__ev.join('\n'))));
await page.evaluate(() => window.scrollTo(0, 1200)); await sleep(3000);
console.log('=== VOD threads', await page.evaluate(() => {
  const ths = [...document.querySelectorAll('ytd-comment-thread-renderer')].slice(0, 4);
  const d = (el, depth, max) => {
    if (!el || depth > max) return '';
    const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    let s = '  '.repeat(depth) + el.localName + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.split(/\s+/).slice(0, 3).join('.') : '') + ` y=${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)} m=${cs.marginTop}/${cs.marginBottom} p=${cs.paddingTop}/${cs.paddingBottom}\n`;
    for (const k of el.children) s += d(k, depth + 1, max);
    return s;
  };
  return '\n' + d(ths[0], 0, 7) + '\n' + ths.map((t) => { const b = t.getBoundingClientRect(); return `thread y=${Math.round(b.y)} h=${Math.round(b.height)} mb=${getComputedStyle(t).marginBottom}`; }).join('\n');
}));
console.log('=== VOD rec title', await page.evaluate(() => {
  const a = document.querySelector('#related .ytLockupMetadataViewModelTitle');
  const h3 = a?.closest('h3');
  const cs = (e) => e && ({ clamp: getComputedStyle(e).webkitLineClamp, disp: getComputedStyle(e).display, lh: getComputedStyle(e).lineHeight, maxH: getComputedStyle(e).maxHeight, h: e.getBoundingClientRect().height });
  return JSON.stringify({ a: cs(a), h3: cs(h3), span: cs(a?.firstElementChild), aCls: a?.className, spanCls: a?.firstElementChild?.className });
}));
await browser.close();
