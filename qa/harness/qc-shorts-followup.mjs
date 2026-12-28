// Targeted QC follow-up verification:
//  A) Diagnose /shorts root URL player-overlap failure (3 trials + exact rects + screenshot)
//  B) Re-test rapid enableShorts OFF/ON x3 with Shorts tab active/foreground (popup in separate window)
//  C) Scroll ACTUAL scrollable element inside #anchored-panel to check panelObserver churn
//  D) Probe a real comments-disabled Short + test Variant B (cow-carousel) live/simulated
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const extPath = path.join(root, 'extension');
const shotDir = path.join(root, 'qa', 'screenshots');
const outPath = path.join(root, 'qa', 'qc-shorts-followup-report.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: true,
  pipe: true,
  args: ['--lang=en-US', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const installed = await browser.installExtension(extPath);
const extId = typeof installed === 'string' ? installed : installed.id;
const popupUrl = `chrome-extension://${extId}/popup/popup.html`;

async function setSettings(obj) {
  const p = await browser.newPage();
  await p.goto(popupUrl);
  await p.evaluate(async (o) => {
    await chrome.storage.sync.clear();
    await chrome.storage.sync.set(o);
  }, obj);
  await p.close();
}

async function prepPage(vp = [3440, 1300]) {
  const page = await browser.newPage();
  const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
  await page.setUserAgent(ua);
  await page.setCookie({ name: 'PREF', value: 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
  await page.setViewport({ width: vp[0], height: vp[1] });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  return page;
}

const out = {};

// =========================================================================
// A. DIAGNOSE /shorts ROOT URL (3 trials, trace geometry every 100ms)
// =========================================================================
{
  console.log('\n[A] Diagnosing https://www.youtube.com/shorts root URL (3 trials)...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  out.shortsRootTrials = [];
  for (let i = 1; i <= 3; i++) {
    const page = await prepPage([3440, 1300]);
    const logs = [];
    page.on('console', (m) => {
      if (/\[WidePane\]/.test(m.text())) logs.push(`${m.type()}: ${m.text()}`);
    });

    // Inject timeline tracer before document loads
    await page.evaluateOnNewDocument(() => {
      window.__qcTrace = [];
      const snap = (tag) => {
        const s = document.querySelector('ytd-shorts');
        const l = document.querySelector('#uw-shorts-left');
        const p = s?.querySelector('#player-container');
        const reel = s?.querySelector('ytd-reel-video-renderer-cow, ytd-reel-video-renderer');
        const r = (el) => {
          if (!el) return null;
          const b = el.getBoundingClientRect();
          return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right) };
        };
        window.__qcTrace.push({
          t: Math.round(performance.now()),
          tag,
          path: location.pathname,
          active: document.documentElement.getAttribute('data-uw-shorts-active'),
          variant: document.documentElement.getAttribute('data-uw-shorts-variant'),
          cow: s?.hasAttribute('cow-carousel') || false,
          watchWhile: s?.hasAttribute('is-watch-while-mode') || false,
          left: r(l),
          player: r(p),
          reelLeft: reel ? getComputedStyle(reel).left : null,
          reelTag: reel?.tagName || null,
          shortsRect: r(s),
        });
      };
      const obs = new MutationObserver(() => snap('attr'));
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-uw-shorts-active'] });
      setInterval(() => { if (window.__qcTrace.length < 40) snap('tick'); }, 200);
    });

    await page.goto('https://www.youtube.com/shorts', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('ytd-shorts:not([hidden])', { timeout: 30000 }).catch(() => {});
    await sleep(5500);

    const finalState = await page.evaluate(() => ({
      url: location.href,
      pathname: location.pathname,
      active: document.documentElement.getAttribute('data-uw-shorts-active'),
      variant: document.documentElement.getAttribute('data-uw-shorts-variant'),
      panel: document.documentElement.getAttribute('data-uw-shorts-panel'),
      leftCount: document.querySelectorAll('#uw-shorts-left').length,
      cowCarousel: Boolean(document.querySelector('ytd-shorts[cow-carousel], ytd-shorts-carousel')),
      trace: window.__qcTrace,
    }));
    if (i === 1) await page.screenshot({ path: path.join(shotDir, 'qc-shorts-root-trial1.png') });
    out.shortsRootTrials.push({ trial: i, logs, finalState });
    console.log(`  trial ${i}: path=${finalState.pathname} active=${finalState.active} cow=${finalState.cowCarousel} logs=${JSON.stringify(logs)}`);
    await page.close();
  }
}

// =========================================================================
// B. RAPID enableShorts OFF/ON x3 IN FOREGROUND (separate popup window)
// =========================================================================
{
  console.log('\n[B] Rapid enableShorts OFF/ON x3 with Shorts tab foreground...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const page = await prepPage([3440, 1300]);
  const logs = [];
  const errors = [];
  page.on('console', (m) => {
    if (/\[WidePane\]/.test(m.text())) logs.push(`${m.type()}: ${m.text()}`);
    if (m.type() === 'error' && /\[WidePane\]|chrome-extension:\/\//.test(m.text())) errors.push(m.text());
  });
  await page.goto('https://www.youtube.com/shorts/f1bYUIxwjyM', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('ytd-shorts:not([hidden])', { timeout: 30000 });
  await sleep(4500);
  await page.bringToFront();

  // Open popup in a SEPARATE window so Shorts tab stays visible/active in its own window
  const session = await browser.target().createCDPSession();
  await session.send('Target.createTarget', { url: popupUrl, newWindow: true });
  const popTarget = await browser.waitForTarget((t) => t.type() === 'page' && t.url().startsWith(popupUrl));
  const pop = await popTarget.page();
  await sleep(500);

  for (let i = 0; i < 3; i++) {
    await pop.click('#enableShorts'); // OFF
    await sleep(180);
    await pop.click('#enableShorts'); // ON
    await sleep(180);
  }
  await sleep(1800);
  const afterRapidOn = await page.evaluate(() => ({
    active: document.documentElement.getAttribute('data-uw-shorts-active'),
    panel: document.documentElement.getAttribute('data-uw-shorts-panel'),
    leftCount: document.querySelectorAll('#uw-shorts-left').length,
    rightEmptyCount: document.querySelectorAll('#uw-shorts-right-empty').length,
    title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
    cards: document.querySelectorAll('#uw-shorts-left .uw-s-card').length,
  }));

  await pop.click('#enableShorts'); // Final OFF
  await sleep(1000);
  const afterFinalOff = await page.evaluate(() => {
    const s = document.querySelector('ytd-shorts');
    return {
      active: document.documentElement.getAttribute('data-uw-shorts-active'),
      attrs: document.documentElement.getAttributeNames().filter((a) => a.startsWith('data-uw-shorts-')),
      leftCount: document.querySelectorAll('#uw-shorts-left').length,
      htmlOverflow: getComputedStyle(document.documentElement).overflowY,
      shortsCanvasVar: s?.style.getPropertyValue('--uw-s-canvas-w') || '',
      shortsTopVar: s?.style.getPropertyValue('--uw-s-col-top') || '',
    };
  });

  await pop.click('#enableShorts'); // Restore ON
  await sleep(600);
  await pop.close();

  // =========================================================================
  // C. SCROLL ACTUAL COMMENTS SCROLLER INSIDE #anchored-panel
  // =========================================================================
  console.log('\n[C] Scrolling ACTUAL comments scroller inside #anchored-panel...');
  await sleep(1500);
  const realScrollChurn = await page.evaluate(() => new Promise((resolve) => {
    const s = document.querySelector('ytd-shorts');
    const left = document.querySelector('#uw-shorts-left');
    const anchored = document.querySelector('#anchored-panel');
    // Find actual scrollable descendant inside #anchored-panel
    const candidates = anchored ? [anchored, ...anchored.querySelectorAll('*')] : [];
    const scroller = candidates.find((el) => {
      const cs = getComputedStyle(el);
      return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 50;
    }) || null;

    const counts = {
      scrollerFound: scroller ? `${scroller.tagName}#${scroller.id}.${scroller.className}` : null,
      initialThreads: anchored ? anchored.querySelectorAll('ytd-comment-thread-renderer').length : 0,
      shortsStyleWrites: 0,
      leftMutations: 0,
      anchoredChildMutations: 0,
      uwAttrFlips: 0,
    };

    const oHtml = new MutationObserver((recs) => {
      for (const r of recs) if (r.attributeName?.startsWith('data-uw-')) counts.uwAttrFlips++;
    });
    oHtml.observe(document.documentElement, { attributes: true });
    const oS = new MutationObserver((recs) => {
      for (const r of recs) if (r.attributeName === 'style') counts.shortsStyleWrites++;
    });
    if (s) oS.observe(s, { attributes: true, attributeFilter: ['style'] });
    const oL = new MutationObserver((recs) => { counts.leftMutations += recs.length; });
    if (left) oL.observe(left, { childList: true, subtree: true, attributes: true });
    const oA = new MutationObserver((recs) => { counts.anchoredChildMutations += recs.length; });
    if (anchored) oA.observe(anchored, { childList: true, subtree: true });

    if (scroller) {
      scroller.scrollTop = scroller.scrollHeight;
      setTimeout(() => { scroller.scrollTop = scroller.scrollHeight; }, 900);
    }
    setTimeout(() => {
      oHtml.disconnect(); oS.disconnect(); oL.disconnect(); oA.disconnect();
      resolve({
        ...counts,
        finalScrollTop: scroller?.scrollTop ?? null,
        finalThreads: anchored ? anchored.querySelectorAll('ytd-comment-thread-renderer').length : 0,
      });
    }, 3000);
  }));

  out.rapidForeground = { afterRapidOn, afterFinalOff, logs, errors };
  out.realScrollChurn = realScrollChurn;
  console.log('  rapidForeground afterRapidOn =', JSON.stringify(afterRapidOn));
  console.log('  rapidForeground afterFinalOff =', JSON.stringify(afterFinalOff));
  console.log('  realScrollChurn =', JSON.stringify(realScrollChurn));
  await page.close();
}

// =========================================================================
// D. FIND REAL COMMENTS-OFF SHORT (Made for Kids) & TEST LIVE
// =========================================================================
{
  console.log('\n[D] Searching YouTube for a real Made-for-Kids Short (comments disabled)...');
  const page = await prepPage([3440, 1300]);
  await page.goto('https://www.youtube.com/results?search_query=cocomelon+shorts', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3500);
  const kidsLinks = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/shorts/"]')]
      .map((a) => 'https://www.youtube.com' + a.getAttribute('href').split('?')[0])
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 5)
  );
  console.log('  found kids shorts links:', kidsLinks);
  out.kidsLinks = kidsLinks;
  out.liveCommentsOff = null;

  for (const url of kidsLinks) {
    const sp = await prepPage([3440, 1300]);
    const errs = [];
    sp.on('console', (m) => { if (m.type() === 'error' && /\[WidePane\]|chrome-extension:\/\//.test(m.text())) errs.push(m.text()); });
    await sp.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sp.waitForSelector('ytd-shorts:not([hidden])', { timeout: 25000 }).catch(() => {});
    await sleep(4500);
    const st = await sp.evaluate(() => {
      const s = document.querySelector('ytd-shorts');
      const bar = s?.querySelector('reel-action-bar-view-model');
      const btns = bar ? [...bar.querySelectorAll('button')].map((b) => ({ aria: b.getAttribute('aria-label'), text: b.textContent.trim(), disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled') })) : [];
      const exp = s?.querySelector('#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
      const empty = document.querySelector('#uw-shorts-right-empty');
      return {
        url: location.href,
        active: document.documentElement.getAttribute('data-uw-shorts-active'),
        panel: document.documentElement.getAttribute('data-uw-shorts-panel'),
        expandedTargetId: exp?.getAttribute('target-id') || null,
        threads: exp ? exp.querySelectorAll('ytd-comment-thread-renderer').length : 0,
        panelText: exp ? exp.textContent.replace(/\s+/g, ' ').trim().slice(0, 150) : '',
        rightEmptyText: empty?.textContent?.trim() || null,
        btns,
      };
    });
    const isOff = st.btns.some((b) => /comment/i.test(b.aria || '') && (b.disabled || b.ariaDisabled === 'true')) ||
      /turned off/i.test(st.panelText) || Boolean(st.rightEmptyText) || st.threads === 0;
    console.log('  tested', url, 'isOff=', isOff, 'panel=', st.panel, 'rightEmpty=', st.rightEmptyText, 'btns=', JSON.stringify(st.btns.slice(0, 3)));
    if (isOff) {
      await sp.screenshot({ path: path.join(shotDir, 'qc-shorts-live-comments-off.png') });
      out.liveCommentsOff = { ...st, errs };
      await sp.close();
      break;
    }
    await sp.close();
  }
  await page.close();
}

await fs.writeFile(outPath, JSON.stringify(out, null, 2));
await browser.close();
console.log('\nFollow-up report written to', outPath);
