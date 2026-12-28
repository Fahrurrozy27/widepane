// Independent QC adversarial test suite for WidePane Shorts Studio (v1.2.0).
// Does NOT modify extension code or weaken existing harness tests.
// Output: qa/qc-shorts-extra-report.json + targeted screenshots in qa/screenshots/qc-shorts-*.png
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const extPath = path.join(root, 'extension');
const shotDir = path.join(root, 'qa', 'screenshots');
const outPath = path.join(root, 'qa', 'qc-shorts-extra-report.json');
await fs.mkdir(shotDir, { recursive: true });

const SHORTS_URL = 'https://www.youtube.com/shorts/f1bYUIxwjyM';
const SHORTS_ROOT_URL = 'https://www.youtube.com/shorts';
// Real Made-for-Kids Shorts candidates (comments disabled natively on YouTube)
const KIDS_SHORTS_CANDIDATES = [
  'https://www.youtube.com/shorts/5oH9Nr3bKfw',
  'https://www.youtube.com/shorts/XqZsoesa55w',
  'https://www.youtube.com/shorts/020g-0hhCAU',
  'https://www.youtube.com/shorts/e_04ZrNroTo',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const parseC = (s) => {
  const m = s && s.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});
const lum = (c) => {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};
const contrast = (fgS, bgS, baseS = 'rgb(255, 255, 255)') => {
  const base = parseC(baseS) || { r: 255, g: 255, b: 255, a: 1 };
  let bg = parseC(bgS);
  let fg = parseC(fgS);
  if (!fg || !bg) return null;
  bg = over(bg, base);
  fg = over(fg, bg);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
};

const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: true,
  pipe: true,
  args: ['--lang=en-US', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const installed = await browser.installExtension(extPath);
const extId = typeof installed === 'string' ? installed : installed.id;
const popupUrl = `chrome-extension://${extId}/popup/popup.html`;
console.log('QC browser launched, extId =', extId);

async function setSettings(obj) {
  const p = await browser.newPage();
  await p.goto(popupUrl);
  await p.evaluate(async (o) => {
    await chrome.storage.sync.clear();
    await chrome.storage.sync.set(o);
  }, obj);
  await p.close();
}

async function openShortsPage(url, { vp = [3440, 1300], light = false, waitMs = 4500 } = {}) {
  const page = await browser.newPage();
  const errors = [];
  const extLog = [];
  const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
  await page.setUserAgent(ua);
  await page.setCookie({ name: 'PREF', value: light ? 'hl=en' : 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
  page.on('console', (m) => {
    if (/\[(WidePane|UltraWatch)\]/.test(m.text())) extLog.push(`${m.type()}: ${m.text()}`);
    if (m.type() === 'error' && /\[(WidePane|UltraWatch)\]|chrome-extension:\/\//.test(m.text())) errors.push(m.text());
  });
  page.on('pageerror', (e) => {
    if (/widepane|uw-shorts|chrome-extension:\/\//i.test(String(e))) errors.push(String(e));
  });
  await page.setViewport({ width: vp[0], height: vp[1] });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: light ? 'light' : 'dark' }]);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (page.url().includes('consent.')) {
    const btn = await page.$('button[aria-label*="Reject"], form[action*="reject"] button');
    if (btn) { await btn.click(); await page.waitForNavigation({ timeout: 15000 }).catch(() => {}); }
  }
  await page.waitForSelector('ytd-shorts:not([hidden])', { timeout: 30000 });
  await sleep(waitMs);
  return { page, errors, extLog };
}

const report = {};

// =========================================================================
// 1. IDLE 6s CHURN + SCROLL COMMENTS CHURN + PEEKED THUMBNAIL + CSS AUDIT
// =========================================================================
{
  console.log('\n[1/7] Idle 6s DOM churn + comments scroll churn + peeked thumb + CSS diagnostics...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const { page, errors, extLog } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 5000 });

  const diagnostics = await page.evaluate(() => {
    const s = document.querySelector('ytd-shorts');
    const left = document.querySelector('#uw-shorts-left');
    const player = s?.querySelector('#player-container');
    const reel = s?.querySelector('ytd-reel-video-renderer-cow, ytd-reel-video-renderer');
    const slots = [...(s?.querySelectorAll('#shorts-inner-container > .reel-video-in-sequence-new') || [])];
    const slot0 = slots[0];
    const slot1 = slots[1];
    const thumb1 = slot1?.querySelector('.reel-video-in-sequence-thumbnail');
    const r = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) };
    };
    const cs = (el, pseudo) => el ? getComputedStyle(el, pseudo) : null;
    const desc = left?.querySelector('.uw-s-desc');
    const track = left?.querySelector('.uw-s-track');
    const activeCard = left?.querySelector('.uw-s-card[data-state="active"]');
    return {
      shortsAttrs: s ? s.getAttributeNames() : [],
      playerRect: r(player),
      reelRect: r(reel),
      reelCs: reel ? { left: cs(reel).left, marginLeft: cs(reel).marginLeft, transform: cs(reel).transform, translate: cs(reel).translate } : null,
      slot0Rect: r(slot0),
      slot1Rect: r(slot1),
      slot1Cs: slot1 ? { left: cs(slot1).left, marginLeft: cs(slot1).marginLeft, transform: cs(slot1).transform, translate: cs(slot1).translate, position: cs(slot1).position } : null,
      thumb1Rect: r(thumb1),
      thumb1Cs: thumb1 ? { left: cs(thumb1).left, marginLeft: cs(thumb1).marginLeft, transform: cs(thumb1).transform, translate: cs(thumb1).translate, position: cs(thumb1).position } : null,
      thumb1ParentTag: thumb1?.parentElement?.tagName,
      thumb1ParentClass: thumb1?.parentElement?.className,
      thumb1ParentRect: r(thumb1?.parentElement),
      thumb1ParentCs: thumb1?.parentElement ? { left: cs(thumb1.parentElement).left, marginLeft: cs(thumb1.parentElement).marginLeft, transform: cs(thumb1.parentElement).transform, translate: cs(thumb1.parentElement).translate } : null,
      descScrollable: desc ? { scrollH: desc.scrollHeight, clientH: desc.clientHeight, beforeOpacity: cs(desc, '::before')?.opacity, afterOpacity: cs(desc, '::after')?.opacity } : null,
      trackPadding: track ? { paddingLeft: cs(track).paddingLeft, paddingRight: cs(track).paddingRight, position: cs(track).position } : null,
      activeCardOffsetParent: activeCard ? { id: activeCard.offsetParent?.id, cls: activeCard.offsetParent?.className, offsetLeft: activeCard.offsetLeft } : null,
      supportsScrollState: CSS.supports('container-type: scroll-state'),
    };
  });

  // Measure 6s idle DOM churn
  const idleChurn = await page.evaluate(() => new Promise((resolve) => {
    const counts = { uwAttrFlips: 0, shortsStyleWrites: 0, shortsChildMutations: 0, leftChildMutations: 0, leftAttrMutations: 0, leftCharMutations: 0, samples: [] };
    const html = document.documentElement;
    const s = document.querySelector('ytd-shorts');
    const left = document.querySelector('#uw-shorts-left');

    const oHtml = new MutationObserver((recs) => {
      for (const r of recs) {
        if (r.attributeName?.startsWith('data-uw-')) {
          counts.uwAttrFlips++;
          if (counts.samples.length < 15) counts.samples.push(`html@${r.attributeName}=${html.getAttribute(r.attributeName)}`);
        }
      }
    });
    oHtml.observe(html, { attributes: true });

    const oShorts = new MutationObserver((recs) => {
      for (const r of recs) {
        if (r.type === 'attributes' && r.attributeName === 'style') {
          counts.shortsStyleWrites++;
          if (counts.samples.length < 15) counts.samples.push(`shorts@style=${(s.getAttribute('style') || '').slice(0, 80)}`);
        } else if (r.type === 'childList') {
          counts.shortsChildMutations++;
          if (counts.samples.length < 15) counts.samples.push(`shorts childList +${r.addedNodes.length}/-${r.removedNodes.length}`);
        }
      }
    });
    if (s) oShorts.observe(s, { attributes: true, attributeFilter: ['style'], childList: true });

    const oLeft = new MutationObserver((recs) => {
      for (const r of recs) {
        if (r.type === 'childList') counts.leftChildMutations++;
        else if (r.type === 'attributes') counts.leftAttrMutations++;
        else if (r.type === 'characterData') counts.leftCharMutations++;
        if (counts.samples.length < 15) counts.samples.push(`left:${r.type}:${r.target.className || r.target.nodeName}`);
      }
    });
    if (left) oLeft.observe(left, { childList: true, subtree: true, attributes: true, characterData: true });

    setTimeout(() => {
      oHtml.disconnect();
      oShorts.disconnect();
      oLeft.disconnect();
      resolve(counts);
    }, 6000);
  }));

  // Scroll inside Comments panel and measure if panelObserver triggers spurious shortsStyleWrites or left mutations
  const scrollCommentsChurn = await page.evaluate(() => new Promise((resolve) => {
    const counts = { uwAttrFlips: 0, shortsStyleWrites: 0, leftMutations: 0, commentMutations: 0 };
    const s = document.querySelector('ytd-shorts');
    const left = document.querySelector('#uw-shorts-left');
    const anchored = document.querySelector('#anchored-panel');
    const scroller = anchored?.querySelector('#contents')?.parentElement || anchored?.querySelector('#content');

    const oShorts = new MutationObserver((recs) => {
      for (const r of recs) if (r.attributeName === 'style') counts.shortsStyleWrites++;
    });
    if (s) oShorts.observe(s, { attributes: true, attributeFilter: ['style'] });
    const oLeft = new MutationObserver((recs) => { counts.leftMutations += recs.length; });
    if (left) oLeft.observe(left, { childList: true, subtree: true, attributes: true });
    const oAnc = new MutationObserver((recs) => { counts.commentMutations += recs.length; });
    if (anchored) oAnc.observe(anchored, { childList: true, subtree: true });

    if (scroller) scroller.scrollTop = 1800;
    setTimeout(() => { if (scroller) scroller.scrollTop = 3600; }, 700);
    setTimeout(() => {
      oShorts.disconnect();
      oLeft.disconnect();
      oAnc.disconnect();
      resolve({ ...counts, scrollTop: scroller?.scrollTop ?? null });
    }, 2500);
  }));

  // Also check 2560x950 scroll-state & card width bug
  await page.setViewport({ width: 2560, height: 950 });
  await sleep(1000);
  const compact2560 = await page.evaluate(() => {
    const left = document.querySelector('#uw-shorts-left');
    const desc = left?.querySelector('.uw-s-desc');
    const card = left?.querySelector('.uw-s-card');
    const track = left?.querySelector('.uw-s-track');
    const cs = (el, p) => el ? getComputedStyle(el, p) : null;
    if (desc) desc.scrollTop = 120;
    return {
      leftW: left ? Math.round(left.getBoundingClientRect().width) : null,
      cardRect: card ? { w: Math.round(card.getBoundingClientRect().width), h: Math.round(card.getBoundingClientRect().height) } : null,
      cardWVar: track ? cs(track).getPropertyValue('--uw-s-card-w').trim() : null,
      descScrollable: desc ? {
        scrollH: desc.scrollHeight,
        clientH: desc.clientHeight,
        scrollTop: desc.scrollTop,
        beforeOpacity: cs(desc, '::before')?.opacity,
        afterOpacity: cs(desc, '::after')?.opacity,
      } : null,
    };
  });

  report.churnAndCss = { diagnostics, idleChurn, scrollCommentsChurn, compact2560, errors, extLog };
  await page.close();
  console.log('  idleChurn =', JSON.stringify(idleChurn));
  console.log('  scrollCommentsChurn =', JSON.stringify(scrollCommentsChurn));
  console.log('  thumb1Rect =', JSON.stringify(diagnostics.thumb1Rect), 'vs playerRect =', JSON.stringify(diagnostics.playerRect));
  console.log('  compact2560 =', JSON.stringify(compact2560));
}

// =========================================================================
// 2. NATIVE "... -> Description" + SOUND / AUDIO PIVOT BUTTON
// =========================================================================
{
  console.log('\n[2/7] Testing ... -> Description & Sound/Audio Pivot button...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const { page, errors, extLog } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 4500 });

  // 2a. Open ... -> Description
  const moreClicked = await page.evaluate(() => {
    const btn = document.querySelector('ytd-shorts-player-controls button[aria-label="More actions"]');
    if (btn) { btn.click(); return true; }
    return false;
  });
  await sleep(900);
  const descMenuClicked = await page.evaluate(() => {
    const items = [...document.querySelectorAll('yt-list-item-view-model, tp-yt-paper-item, ytd-menu-service-item-renderer')];
    const target = items.find((el) => /^description$/i.test((el.textContent || '').trim()) && el.getBoundingClientRect().width > 0);
    if (target) { target.click(); return true; }
    return false;
  });
  await sleep(1500);
  const afterNativeDesc = await page.evaluate(() => {
    const anchored = document.querySelector('#anchored-panel');
    const exp = anchored?.querySelector(':scope > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
    const b = anchored?.getBoundingClientRect();
    return {
      expandedTargetId: exp?.getAttribute('target-id') || null,
      panelAttr: document.documentElement.getAttribute('data-uw-shorts-panel'),
      anchoredRect: b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null,
      leftCount: document.querySelectorAll('#uw-shorts-left').length,
      url: location.href,
    };
  });
  await page.screenshot({ path: path.join(shotDir, 'qc-shorts-native-desc.png') });

  // Wait another 1.5s to ensure auto-open comments does NOT hijack Description panel
  await sleep(1500);
  const afterNativeDescStable = await page.evaluate(() => {
    const exp = document.querySelector('#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
    return exp?.getAttribute('target-id') || null;
  });

  // Switch back to Comments via Action Rail button
  const backToCommentsClicked = await page.evaluate(() => {
    const btn = document.querySelector('reel-action-bar-view-model button[aria-label*="comment" i]');
    if (btn) { btn.click(); return true; }
    return false;
  });
  await sleep(1200);
  const afterBackToComments = await page.evaluate(() => {
    const exp = document.querySelector('#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
    return exp?.getAttribute('target-id') || null;
  });

  // 2b. Inspect & Click Sound / Audio Pivot button (pivot-button-view-model a)
  const pivotInfo = await page.evaluate(() => {
    const a = document.querySelector('reel-action-bar-view-model pivot-button-view-model a, pivot-button-view-model a, pivot-button-view-model button');
    if (!a) return null;
    return { tag: a.tagName, href: a.getAttribute('href'), aria: a.getAttribute('aria-label'), rect: a.getBoundingClientRect().toJSON() };
  });
  let afterPivot = null;
  if (pivotInfo) {
    await page.evaluate(() => {
      const a = document.querySelector('reel-action-bar-view-model pivot-button-view-model a, pivot-button-view-model a, pivot-button-view-model button');
      a?.click();
    });
    await sleep(2200);
    afterPivot = await page.evaluate(() => {
      const anchored = document.querySelector('#anchored-panel');
      const exp = anchored?.querySelector(':scope > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
      const b = anchored?.getBoundingClientRect();
      return {
        url: location.href,
        pathname: location.pathname,
        uwShortsActive: document.documentElement.getAttribute('data-uw-shorts-active'),
        uwShortsPanel: document.documentElement.getAttribute('data-uw-shorts-panel'),
        allShortsAttrs: document.documentElement.getAttributeNames().filter((a) => a.startsWith('data-uw-shorts-')),
        leftCount: document.querySelectorAll('#uw-shorts-left').length,
        htmlOverflow: getComputedStyle(document.documentElement).overflowY,
        expandedTargetId: exp?.getAttribute('target-id') || null,
        anchoredRect: exp && b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null,
      };
    });
    await page.screenshot({ path: path.join(shotDir, 'qc-shorts-audio-pivot.png') });
  }

  report.descAndAudioPivot = {
    moreClicked,
    descMenuClicked,
    afterNativeDesc,
    afterNativeDescStable,
    backToCommentsClicked,
    afterBackToComments,
    pivotInfo,
    afterPivot,
    errors,
    extLog,
  };
  await page.close();
  console.log('  nativeDesc =', JSON.stringify(afterNativeDesc), 'stable =', afterNativeDescStable, 'backToComments =', afterBackToComments);
  console.log('  audioPivot =', JSON.stringify(afterPivot));
}

// =========================================================================
// 3. POPUP STATUS BRIDGE LIVE ON /shorts TAB (Active / Off / MasterOff / 1920)
// =========================================================================
{
  console.log('\n[3/7] Testing Popup status bridge live on /shorts tab...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const { page: shortsTab, errors, extLog } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 4500 });
  await shortsTab.bringToFront();

  const seenTargets = new Set();
  async function openPopupWindow() {
    const session = await browser.target().createCDPSession();
    await session.send('Target.createTarget', { url: popupUrl, newWindow: true });
    const target = await browser.waitForTarget((t) => t.type() === 'page' && t.url().startsWith(popupUrl) && !seenTargets.has(t));
    seenTargets.add(target);
    const p = await target.page();
    await p.setViewport({ width: 300, height: 300 });
    await p.reload();
    await sleep(700);
    return p;
  }

  const popupStates = {};
  const pop = await openPopupWindow();
  popupStates.activeShorts = {
    status: await pop.$eval('#status', (e) => e.textContent.trim()),
    height: await pop.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height)),
    shortsChecked: await pop.$eval('#enableShorts', (e) => e.checked),
    shortsDisabled: await pop.$eval('#enableShorts', (e) => e.disabled),
    pageActive: await shortsTab.evaluate(() => document.documentElement.getAttribute('data-uw-shorts-active')),
  };

  // Click #enableShorts OFF inside popup
  await pop.click('#enableShorts');
  await sleep(900);
  popupStates.shortsOff = {
    status: await pop.$eval('#status', (e) => e.textContent.trim()),
    pageActive: await shortsTab.evaluate(() => document.documentElement.getAttribute('data-uw-shorts-active')),
    leftCount: await shortsTab.evaluate(() => document.querySelectorAll('#uw-shorts-left').length),
  };

  // Click #enableShorts ON again, then #enabled OFF (master off)
  await pop.click('#enableShorts');
  await sleep(900);
  popupStates.shortsBackOn = {
    status: await pop.$eval('#status', (e) => e.textContent.trim()),
    pageActive: await shortsTab.evaluate(() => document.documentElement.getAttribute('data-uw-shorts-active')),
    leftCount: await shortsTab.evaluate(() => document.querySelectorAll('#uw-shorts-left').length),
  };

  await pop.click('#enabled');
  await sleep(900);
  popupStates.masterOff = {
    status: await pop.$eval('#status', (e) => e.textContent.trim()),
    recsDisabled: await pop.$eval('#recs', (e) => e.disabled),
    shortsDisabled: await pop.$eval('#enableShorts', (e) => e.disabled),
    pageActive: await shortsTab.evaluate(() => document.documentElement.getAttribute('data-uw-shorts-active')),
  };

  // Re-enable master, resize Shorts tab to 1920x1080, reload popup to check viewport status
  await pop.click('#enabled');
  await sleep(800);
  await shortsTab.setViewport({ width: 1920, height: 1080 });
  await sleep(900);
  await pop.reload();
  await sleep(700);
  popupStates.narrow1920 = {
    status: await pop.$eval('#status', (e) => e.textContent.trim()),
    pageActive: await shortsTab.evaluate(() => document.documentElement.getAttribute('data-uw-shorts-active')),
    leftCount: await shortsTab.evaluate(() => document.querySelectorAll('#uw-shorts-left').length),
  };

  await pop.close();
  await shortsTab.close();
  report.popupShortsBridge = { popupStates, errors, extLog };
  console.log('  popupStates =', JSON.stringify(popupStates));
}

// =========================================================================
// 4. RAPID enableShorts OFF/ON x3
// =========================================================================
{
  console.log('\n[4/7] Testing rapid enableShorts OFF/ON x3...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const { page, errors, extLog } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 4500 });

  const togglePage = await browser.newPage();
  await togglePage.goto(popupUrl);
  for (let i = 0; i < 3; i++) {
    await togglePage.evaluate(() => chrome.storage.sync.set({ enableShorts: false }));
    await sleep(160);
    await togglePage.evaluate(() => chrome.storage.sync.set({ enableShorts: true }));
    await sleep(160);
  }
  await sleep(2000);
  const afterRapidOn = await page.evaluate(() => ({
    uwShortsActive: document.documentElement.getAttribute('data-uw-shorts-active'),
    uwShortsPanel: document.documentElement.getAttribute('data-uw-shorts-panel'),
    leftCount: document.querySelectorAll('#uw-shorts-left').length,
    rightEmptyCount: document.querySelectorAll('#uw-shorts-right-empty').length,
    cardCount: document.querySelectorAll('#uw-shorts-left .uw-s-card').length,
    title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
  }));

  await togglePage.evaluate(() => chrome.storage.sync.set({ enableShorts: false }));
  await sleep(1000);
  const afterFinalOff = await page.evaluate(() => {
    const s = document.querySelector('ytd-shorts');
    return {
      uwShortsActive: document.documentElement.getAttribute('data-uw-shorts-active'),
      allShortsAttrs: document.documentElement.getAttributeNames().filter((a) => a.startsWith('data-uw-shorts-')),
      leftCount: document.querySelectorAll('#uw-shorts-left').length,
      rightEmptyCount: document.querySelectorAll('#uw-shorts-right-empty').length,
      htmlOverflow: getComputedStyle(document.documentElement).overflowY,
      shortsCanvasVar: s?.style.getPropertyValue('--uw-s-canvas-w') || '',
      shortsTopVar: s?.style.getPropertyValue('--uw-s-col-top') || '',
    };
  });

  await togglePage.evaluate(() => chrome.storage.sync.set({ enabled: true, enableShorts: true }));
  await togglePage.close();
  await page.close();
  report.rapidToggle = { afterRapidOn, afterFinalOff, errors, extLog };
  console.log('  afterRapidOn =', JSON.stringify(afterRapidOn));
  console.log('  afterFinalOff =', JSON.stringify(afterFinalOff));
}

// =========================================================================
// 5. MULTI-HOP FILMSTRIP CLICKS (+3 AND -2) + /shorts ROOT URL
// =========================================================================
{
  console.log('\n[5/7] Testing multi-hop Filmstrip clicks (+3 and -2) & /shorts root URL...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  const { page, errors, extLog } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 4500 });

  const initialCards = await page.evaluate(() =>
    [...document.querySelectorAll('#uw-shorts-left .uw-s-card')].map((c) => ({
      delta: Number(c.getAttribute('data-delta')),
      vid: c.getAttribute('data-video-id'),
      state: c.getAttribute('data-state'),
    }))
  );

  // Click +3 card
  const targetPlus3 = initialCards.find((c) => c.delta === 3)?.vid || null;
  await page.click('#uw-shorts-left .uw-s-card[data-delta="3"]');
  await sleep(3000);
  const afterPlus3 = await page.evaluate(() => ({
    urlVid: (location.pathname.match(/^\/shorts\/([\w-]+)/) || [])[1] || null,
    title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
    panel: document.documentElement.getAttribute('data-uw-shorts-panel'),
    meta: document.querySelector('#uw-shorts-left .uw-s-fs-meta')?.textContent?.trim() || '',
    cards: [...document.querySelectorAll('#uw-shorts-left .uw-s-card')].map((c) => ({
      delta: Number(c.getAttribute('data-delta')),
      vid: c.getAttribute('data-video-id'),
      state: c.getAttribute('data-state'),
      cap: c.querySelector('.uw-s-card-cap-text')?.textContent?.trim() || '',
    })),
  }));

  // Now click -2 card (2 hops back)
  const targetMinus2 = afterPlus3.cards.find((c) => c.delta === -2)?.vid || null;
  let afterMinus2 = null;
  if (targetMinus2) {
    await page.click('#uw-shorts-left .uw-s-card[data-delta="-2"]');
    await sleep(3000);
    afterMinus2 = await page.evaluate(() => ({
      urlVid: (location.pathname.match(/^\/shorts\/([\w-]+)/) || [])[1] || null,
      title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
      panel: document.documentElement.getAttribute('data-uw-shorts-panel'),
      meta: document.querySelector('#uw-shorts-left .uw-s-fs-meta')?.textContent?.trim() || '',
    }));
  }
  await page.close();

  // /shorts root URL (no video id initially)
  const rootTest = await openShortsPage(SHORTS_ROOT_URL, { vp: [3440, 1300], waitMs: 5000 });
  const rootMetrics = await rootTest.page.evaluate(() => ({
    url: location.href,
    pathname: location.pathname,
    uwShortsActive: document.documentElement.getAttribute('data-uw-shorts-active'),
    uwShortsVariant: document.documentElement.getAttribute('data-uw-shorts-variant'),
    uwShortsPanel: document.documentElement.getAttribute('data-uw-shorts-panel'),
    leftCount: document.querySelectorAll('#uw-shorts-left').length,
    title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
    channel: document.querySelector('#uw-shorts-left .uw-s-channel')?.textContent?.trim() || '',
    cardCount: document.querySelectorAll('#uw-shorts-left .uw-s-card').length,
    commentsCount: document.querySelectorAll('#anchored-panel ytd-comment-thread-renderer').length,
  }));
  await rootTest.page.close();

  report.multiHopAndRoot = {
    targetPlus3,
    afterPlus3,
    targetMinus2,
    afterMinus2,
    rootMetrics,
    errors: [...errors, ...rootTest.errors],
    extLog: [...extLog, ...rootTest.extLog],
  };
  console.log('  +3 target=', targetPlus3, 'landed=', afterPlus3.urlVid, 'match=', targetPlus3 === afterPlus3.urlVid);
  console.log('  -2 target=', targetMinus2, 'landed=', afterMinus2?.urlVid, 'match=', targetMinus2 === afterMinus2?.urlVid);
  console.log('  /shorts root =', JSON.stringify(rootMetrics));
}

// =========================================================================
// 6. COMMENTS-DISABLED SHORT & AD SHORT EDGE CASES
// =========================================================================
{
  console.log('\n[6/7] Testing comments-disabled Short (live Made-for-Kids probe) & Ad Short...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });
  let commentsOffResult = null;
  for (const url of KIDS_SHORTS_CANDIDATES) {
    try {
      const { page, errors, extLog } = await openShortsPage(url, { vp: [3440, 1300], waitMs: 4500 });
      const info = await page.evaluate(() => {
        const s = document.querySelector('ytd-shorts');
        const btn = s?.querySelector('reel-action-bar-view-model button[aria-label*="comment" i], reel-action-bar-view-model #comments-button button');
        const exp = s?.querySelector('#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
        const empty = document.querySelector('#uw-shorts-right-empty');
        const msg = exp?.querySelector('ytd-message-renderer, #message, yt-formatted-string#message');
        return {
          url: location.href,
          btnAria: btn?.getAttribute('aria-label') || null,
          btnDisabled: btn ? (btn.disabled || btn.getAttribute('aria-disabled') === 'true') : null,
          panelAttr: document.documentElement.getAttribute('data-uw-shorts-panel'),
          expandedTargetId: exp?.getAttribute('target-id') || null,
          threads: exp ? exp.querySelectorAll('ytd-comment-thread-renderer').length : 0,
          panelMsgText: (msg?.textContent || '').trim(),
          rightEmptyText: empty ? empty.textContent.trim() : null,
          rightEmptyRect: empty ? empty.getBoundingClientRect().toJSON() : null,
          title: document.querySelector('#uw-shorts-left .uw-s-title')?.textContent?.trim() || '',
        };
      });
      if (info.btnDisabled || info.threads === 0 || /turned off/i.test(info.panelMsgText) || info.rightEmptyText) {
        await page.screenshot({ path: path.join(shotDir, 'qc-shorts-comments-off.png') });
        commentsOffResult = { ...info, errors, extLog };
        await page.close();
        break;
      }
      await page.close();
    } catch (e) {
      console.log('  candidate failed:', url, String(e).slice(0, 100));
    }
  }

  // Simulated [is-ads-overlay] & simulated disabled-comments fallback check on live Shorts DOM
  const { page: simPage, errors: simErrors } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], waitMs: 4500 });
  const simAd = await simPage.evaluate(async () => {
    const reel = document.querySelector('ytd-reel-video-renderer-cow, ytd-reel-video-renderer');
    reel?.setAttribute('is-ads-overlay', '');
    await new Promise((r) => setTimeout(r, 350));
    const chips = [...document.querySelectorAll('#uw-shorts-left .uw-s-chip')].map((c) => ({
      kind: c.getAttribute('data-kind'),
      text: c.textContent.trim(),
    }));
    reel?.removeAttribute('is-ads-overlay');
    return { chips };
  });

  // Simulated disabled comments button when panel is closed -> verify #uw-shorts-right-empty renders
  const simDisabledComments = await simPage.evaluate(async () => {
    const closeBtn = document.querySelector('#anchored-panel #visibility-button button');
    closeBtn?.click();
    await new Promise((r) => setTimeout(r, 400));
    const cBtn = document.querySelector('reel-action-bar-view-model button[aria-label*="comment" i]');
    if (cBtn) {
      cBtn.disabled = true;
      cBtn.setAttribute('aria-disabled', 'true');
    }
    // Trigger observer
    const s = document.querySelector('ytd-shorts');
    s?.setAttribute('is-up-arrow-hidden', '');
    await new Promise((r) => setTimeout(r, 400));
    const empty = document.querySelector('#uw-shorts-right-empty');
    const player = s?.querySelector('#player-container');
    return {
      emptyExists: Boolean(empty),
      emptyText: empty?.textContent?.trim() || null,
      emptyRect: empty ? { x: Math.round(empty.getBoundingClientRect().x), y: Math.round(empty.getBoundingClientRect().y), w: Math.round(empty.getBoundingClientRect().width), h: Math.round(empty.getBoundingClientRect().height) } : null,
      playerRect: player ? { x: Math.round(player.getBoundingClientRect().x), right: Math.round(player.getBoundingClientRect().right) } : null,
    };
  });
  await simPage.close();

  report.edgeCases = { commentsOffResult, simAd, simDisabledComments, simErrors };
  console.log('  commentsOffResult =', JSON.stringify(commentsOffResult));
  console.log('  simAd =', JSON.stringify(simAd));
  console.log('  simDisabledComments =', JSON.stringify(simDisabledComments));
}

// =========================================================================
// 7. FULL DARK & LIGHT WCAG CONTRAST AUDIT
// =========================================================================
{
  console.log('\n[7/7] Measuring full Dark & Light WCAG contrast...');
  await setSettings({ enabled: true, showContext: true, enableShorts: true });

  async function measureContrast(light) {
    const { page, errors } = await openShortsPage(SHORTS_URL, { vp: [3440, 1300], light, waitMs: 4500 });
    const raw = await page.evaluate(() => {
      const left = document.querySelector('#uw-shorts-left');
      const story = left?.querySelector('.uw-s-story');
      const filmstrip = left?.querySelector('.uw-s-filmstrip');
      const cs = (sel) => {
        const el = left?.querySelector(sel);
        if (!el) return null;
        const s = getComputedStyle(el);
        return { color: s.color, bg: s.backgroundColor, scrollbarColor: s.scrollbarColor, text: (el.textContent || '').trim().slice(0, 40) };
      };
      return {
        dark: document.documentElement.hasAttribute('dark'),
        pageBg: getComputedStyle(document.documentElement).backgroundColor,
        storyBg: story ? getComputedStyle(story).backgroundColor : null,
        filmstripBg: filmstrip ? getComputedStyle(filmstrip).backgroundColor : null,
        title: cs('.uw-s-title'),
        channel: cs('.uw-s-channel'),
        handle: cs('.uw-s-handle'),
        subBtn: cs('.uw-s-sub'),
        factoidChip: cs('.uw-s-chip[data-kind="factoid"]'),
        relatedChip: cs('a.uw-s-chip'),
        descBody: cs('.uw-s-desc-body'),
        descLink: cs('.uw-s-desc-body a.uw-s-link'),
        descScroller: cs('.uw-s-desc'),
        fsTitle: cs('.uw-s-fs-title'),
        fsMeta: cs('.uw-s-fs-meta'),
        nowBadge: cs('.uw-s-card[data-state="active"] .uw-s-badge'),
        keysText: cs('.uw-s-keys'),
        kbd: cs('.uw-s-keys kbd'),
      };
    });
    await page.close();

    const base = raw.storyBg || raw.pageBg;
    const fBase = raw.filmstripBg || raw.pageBg;
    const thumbColor = raw.descScroller?.scrollbarColor?.match(/rgba?\([^)]+\)/)?.[0] || null;
    const ratios = {
      title: contrast(raw.title?.color, base, raw.pageBg),
      channel: contrast(raw.channel?.color, base, raw.pageBg),
      handle: contrast(raw.handle?.color, base, raw.pageBg),
      subBtn: contrast(raw.subBtn?.color, raw.subBtn?.bg, base),
      factoidChip: contrast(raw.factoidChip?.color, raw.factoidChip?.bg, base),
      relatedChip: contrast(raw.relatedChip?.color, raw.relatedChip?.bg, base),
      descBody: contrast(raw.descBody?.color, base, raw.pageBg),
      descLink: contrast(raw.descLink?.color, base, raw.pageBg),
      fsTitle: contrast(raw.fsTitle?.color, fBase, raw.pageBg),
      fsMeta: contrast(raw.fsMeta?.color, fBase, raw.pageBg),
      nowBadge: contrast(raw.nowBadge?.color, raw.nowBadge?.bg, fBase),
      keysText: contrast(raw.keysText?.color, fBase, raw.pageBg),
      kbd: contrast(raw.kbd?.color, raw.kbd?.bg, fBase),
      scrollbarThumb: contrast(thumbColor, base, raw.pageBg),
    };
    return { raw, ratios, errors };
  }

  const dark = await measureContrast(false);
  const light = await measureContrast(true);
  report.wcagContrast = { dark, light };
  console.log('  DARK ratios =', JSON.stringify(dark.ratios));
  console.log('  LIGHT ratios =', JSON.stringify(light.ratios));
}

await fs.writeFile(outPath, JSON.stringify(report, null, 2));
await browser.close();
console.log('\nQC extra report written to', outPath);
