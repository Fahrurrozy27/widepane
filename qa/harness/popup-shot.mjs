// Popup check: captures English light/dark/other-tab screenshots (for CWS) + verifies both
// English (--lang=en-US) and Bahasa Indonesia (--lang=id) localization & S2 status lines.
// Writes qa/screenshots/popup-{light,dark,other-tab}.png and qa/popup-metrics.json.
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const qa = path.resolve(here, '..');
const extPath = path.resolve(here, '..', '..', 'extension');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runLocaleOnce(langFlag, { captureShots = false } = {}) {
  const browser = await puppeteer.launch({
    headless: true,
    enableExtensions: true,
    pipe: true,
    args: [`--lang=${langFlag}`, '--mute-audio'],
  });
  const out = { langFlag, errors: [] };
  try {
    const installed = await browser.installExtension(extPath);
    const id = typeof installed === 'string' ? installed : installed.id;
    const popupUrl = `chrome-extension://${id}/popup/popup.html`;
    const seen = new Set();

    // settings to defaults
    {
      const p = await browser.newPage();
      await p.goto(popupUrl);
      await p.evaluate(() => chrome.storage.sync.set({ enabled: true, showContext: true, enableShorts: true }));
      await p.close();
    }

    // window 1: a YouTube watch tab at 3440x1300 (active tab of that window)
    const yt = await browser.newPage();
    await yt.setUserAgent((await browser.userAgent()).replace('HeadlessChrome', 'Chrome'));
    await yt.setCookie({ name: 'PREF', value: 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
    await yt.setViewport({ width: 3440, height: 1300 });
    await yt.goto('https://www.youtube.com/watch?v=dQw4w9WgXcQ', { waitUntil: 'domcontentloaded' });
    await yt.waitForSelector('ytd-watch-flexy');
    await sleep(6000);
    await yt.bringToFront();
    out.pageActive = await yt.evaluate(() => document.documentElement.getAttribute('data-uw-active'));

    // window 2: the popup (opened as a tab in its own window, so window 1's active tab is the page)
    async function openPopupWindow(scheme) {
      const session = await browser.target().createCDPSession();
      await session.send('Target.createTarget', { url: popupUrl, newWindow: true });
      const target = await browser.waitForTarget((t) => t.type() === 'page' && t.url().startsWith(popupUrl) && !seen.has(t));
      seen.add(target);
      const page = await target.page();
      page.on('console', (m) => { if (m.type() === 'error') out.errors.push(m.text()); });
      page.on('pageerror', (e) => out.errors.push(String(e)));
      await page.setViewport({ width: 300, height: 200, deviceScaleFactor: 2 });
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
      await page.reload();
      await sleep(800);
      return page;
    }

    let pop = await openPopupWindow('light');
    out.uiLang = await pop.evaluate(() => document.documentElement.lang);
    out.title = await pop.evaluate(() => document.title);
    out.statusWatch = await pop.$eval('#status', (e) => e.textContent.trim());
    out.text = await pop.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim());
    out.hasShortsToggle = await pop.evaluate(() => Boolean(document.querySelector('#enableShorts[role="switch"]')));
    out.statusBorderTop = await pop.$eval('#status', (e) => getComputedStyle(e).borderTopWidth);
    out.height = await pop.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height));
    if (captureShots) {
      await pop.screenshot({ path: path.join(qa, 'screenshots', 'popup-light.png'), fullPage: true });
    }
    await pop.close();

    if (captureShots) {
      pop = await openPopupWindow('dark');
      await pop.click('#recs');
      await sleep(500); // turn off recommendations column -> disabled-state look stays clear
      out.afterToggle = await pop.evaluate(() => chrome.storage.sync.get(null));
      out.statusWatchDark = await pop.$eval('#status', (e) => e.textContent.trim());
      await pop.screenshot({ path: path.join(qa, 'screenshots', 'popup-dark.png'), fullPage: true });
      await pop.evaluate(() => chrome.storage.sync.set({ enabled: true, showContext: true, enableShorts: true }));
      await pop.close();
    }

    // non-YouTube active tab
    await yt.goto('about:blank');
    await yt.bringToFront();
    pop = await openPopupWindow('light');
    out.statusOther = await pop.$eval('#status', (e) => e.textContent.trim());
    if (captureShots) {
      await pop.screenshot({ path: path.join(qa, 'screenshots', 'popup-other-tab.png'), fullPage: true });
    }
    await pop.close();
  } finally {
    await browser.close();
  }
  return out;
}

// Retry with a fresh browser profile if YouTube randomly serves an unsupported A/B layout variant.
async function runLocale(langFlag, opts) {
  let last = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    last = await runLocaleOnce(langFlag, opts);
    if (last.pageActive === 'true') return last;
    console.warn(`[popup-shot] ${langFlag} attempt ${attempt}: pageActive=${last.pageActive} (status="${last.statusWatch}"), retrying fresh session...`);
  }
  return last;
}

const en = await runLocale('en-US', { captureShots: true });
const id = await runLocale('id', { captureShots: false });

const result = {
  ...en,
  errors: [...en.errors, ...id.errors],
  en,
  id,
};

fs.writeFileSync(path.join(qa, 'popup-metrics.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
