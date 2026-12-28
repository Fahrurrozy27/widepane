// WidePane Shorts Studio visual & behavioral verification harness (S-A1..S-A10).
// Usage: node verify-shorts.mjs [scenarioName ...]   (default: all)
// Output: ../screenshots/<scenario>*.png and ../shorts-metrics.json
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const extPath = path.join(root, 'extension');
const shotDir = path.join(root, 'qa', 'screenshots');
const outPath = path.join(root, 'qa', 'shorts-metrics.json');
await fs.mkdir(shotDir, { recursive: true });

const SHORTS_URL = 'https://www.youtube.com/shorts/f1bYUIxwjyM';
const SHORTS_34_URL = 'https://www.youtube.com/shorts/skzo31Yo3bk';
const SHORTS_KIDS_URL = 'https://www.youtube.com/shorts/TODdgN_TfZw';
const WATCH_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

const SCENARIOS = [
  { name: 'shorts-3440', url: SHORTS_URL, vp: [3440, 1300], urlLinkTest: true },
  { name: 'shorts-3440-light', url: SHORTS_URL, vp: [3440, 1300], light: true },
  { name: 'shorts-2560', url: SHORTS_URL, vp: [2560, 950], scrollShadowTest: true },
  { name: 'shorts-5120', url: SHORTS_URL, vp: [5120, 1340] },
  { name: 'shorts-2400', url: SHORTS_URL, vp: [2400, 1100] },
  { name: 'shorts-1920-native', url: SHORTS_URL, vp: [1920, 1080] },
  { name: 'shorts-3440-ratio34', url: SHORTS_34_URL, vp: [3440, 1300], ratio34Test: true },
  { name: 'shorts-3440-comments-off', url: SHORTS_KIDS_URL, vp: [3440, 1300] },
  { name: 'shorts-3440-nav', url: SHORTS_URL, vp: [3440, 1300], navTest: true },
  { name: 'shorts-3440-filmstrip-click', url: SHORTS_URL, vp: [3440, 1300], filmstripClick: true },
  { name: 'shorts-3440-close-comments', url: SHORTS_URL, vp: [3440, 1300], closeComments: true },
  { name: 'shorts-3440-guide-toggle', url: SHORTS_URL, vp: [3440, 1300], guideToggle: true },
  { name: 'shorts-3440-spa', url: SHORTS_URL, vp: [3440, 1300], spaTest: true },
  { name: 'shorts-3440-toggle', url: SHORTS_URL, vp: [3440, 1300], toggleTest: true },
  { name: 'shorts-3440-fullscreen', url: SHORTS_URL, vp: [3440, 1300], fullscreenTest: true },
];

const only = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SHORTS_METRICS_FN = () => {
  const q = (s, r = document) => r.querySelector(s);
  const rect = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    if (!b.width && !b.height) return { hidden: true };
    return {
      x: Math.round(b.x),
      y: Math.round(b.y),
      w: Math.round(b.width),
      h: Math.round(b.height),
      right: Math.round(b.right),
      bottom: Math.round(b.bottom),
    };
  };
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
    }
    return null;
  };

  const html = document.documentElement;
  const shorts = q('ytd-shorts');
  const left = q('#uw-shorts-left');
  const rightEmpty = q('#uw-shorts-right-empty');
  const rightReopen = q('#uw-shorts-right-reopen');
  const activeReel = (() => {
    const reels = [...(shorts?.querySelectorAll('ytd-reel-video-renderer-cow, ytd-reel-video-renderer') || [])];
    if (reels.length <= 1) return reels[0] || null;
    const midY = innerHeight / 2;
    return reels.find((r) => {
      const b = r.getBoundingClientRect();
      return b.height > 100 && b.top <= midY && b.bottom >= midY;
    }) || reels[0];
  })();
  const player = activeReel?.querySelector('#player-container') || shorts?.querySelector('#player-container');
  const video = activeReel?.querySelector('#shorts-player video, video.html5-main-video') || shorts?.querySelector('#shorts-player video, video.html5-main-video');
  const actionRail = activeReel?.querySelector('reel-action-bar-view-model') || shorts?.querySelector('reel-action-bar-view-model');
  const controls = activeReel?.querySelector('ytd-shorts-player-controls') || shorts?.querySelector('ytd-shorts-player-controls');
  const scrubber = activeReel?.querySelector('#scrubber') || shorts?.querySelector('#scrubber');
  const metaOverlay = activeReel?.querySelector('.ytReelPlayerOverlayViewModelMetadataContainer') || shorts?.querySelector('.ytReelPlayerOverlayViewModelMetadataContainer');
  const anchored = shorts?.querySelector('#anchored-panel');
  const expandedPanel = shorts?.querySelector('#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');

  // Active & Next slot thumbnail diagnostics (BUG-S2)
  const seqSlots = [...(shorts?.querySelectorAll('#shorts-inner-container > .reel-video-in-sequence-new') || [])];
  const activeSlotIdx = seqSlots.findIndex((sl) => activeReel && sl.contains(activeReel));
  const activeSlot = activeSlotIdx >= 0 ? seqSlots[activeSlotIdx] : seqSlots[0];
  const activeThumb = activeSlot?.querySelector('.reel-video-in-sequence-thumbnail');
  const nextSlot = activeSlotIdx >= 0 ? seqSlots[activeSlotIdx + 1] : seqSlots[1];
  const nextThumb = nextSlot?.querySelector('.reel-video-in-sequence-thumbnail');

  const cards = left ? [...left.querySelectorAll('.uw-s-card')].map((c) => {
    const img = c.querySelector('img');
    const cap = c.querySelector('.uw-s-card-cap');
    return {
      state: c.getAttribute('data-state'),
      videoId: c.getAttribute('data-video-id'),
      delta: Number(c.getAttribute('data-delta')),
      hasCap: Boolean(cap),
      caption: (c.querySelector('.uw-s-card-cap-text')?.textContent || '').trim(),
      ariaLabel: c.getAttribute('aria-label') || '',
      imgSrc: img?.getAttribute('src') || null,
      imgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
      rect: rect(c),
    };
  }) : [];

  const storyCardEl = left?.querySelector('.uw-s-story');
  const filmstripCardEl = left?.querySelector('.uw-s-filmstrip');
  const titleEl = left?.querySelector('.uw-s-title');
  const channelEl = left?.querySelector('.uw-s-channel');
  const descEl = left?.querySelector('[data-uw-shorts-part="description"]');
  const descBodyEl = left?.querySelector('.uw-s-desc-body');
  const subBtn = left?.querySelector('.uw-s-sub');
  const fsTitleEl = left?.querySelector('.uw-s-fs-title');
  const trackEl = left?.querySelector('.uw-s-track');
  const keysEl = left?.querySelector('.uw-s-keys');
  const prevBtn = left?.querySelectorAll('.uw-s-nav-btn')[0];
  const nextBtn = left?.querySelectorAll('.uw-s-nav-btn')[1];

  const commentsThreads = expandedPanel ? [...expandedPanel.querySelectorAll('ytd-comment-thread-renderer')] : [];
  const firstComment = commentsThreads[0] ? {
    author: (commentsThreads[0].querySelector('#author-text')?.textContent || '').trim(),
    text: (commentsThreads[0].querySelector('#content-text')?.textContent || '').trim().slice(0, 100),
  } : null;

  const shortsCs = shorts ? getComputedStyle(shorts) : null;
  const metaCs = metaOverlay ? getComputedStyle(metaOverlay) : null;
  const descCs = descEl ? getComputedStyle(descEl) : null;
  const trackCs = trackEl ? getComputedStyle(trackEl) : null;
  const app = q('ytd-app');
  const guide = q('tp-yt-app-drawer#guide');

  return {
    url: location.href,
    pathname: location.pathname,
    videoId: (location.pathname.match(/^\/shorts\/([\w-]+)/) || [])[1] || null,
    viewport: [innerWidth, innerHeight],
    dark: html.hasAttribute('dark'),
    fullscreenElement: document.fullscreenElement ? document.fullscreenElement.localName : null,
    docScrollable: document.scrollingElement.scrollHeight > innerHeight + 2,
    docHorizontalScroll: document.scrollingElement.scrollWidth > innerWidth + 2,
    htmlOverflow: getComputedStyle(html).overflowY,
    uwShortsActive: html.getAttribute('data-uw-shorts-active'),
    uwShortsVariant: html.getAttribute('data-uw-shorts-variant'),
    uwShortsPanel: html.getAttribute('data-uw-shorts-panel'),
    uwWatchActive: html.getAttribute('data-uw-active'),
    uwWatchMode: html.getAttribute('data-uw-mode'),
    allShortsAttrs: html.getAttributeNames().filter((a) => a.startsWith('data-uw-shorts-')),
    leftAsideCount: document.querySelectorAll('#uw-shorts-left').length,
    watchWrapperCount: document.querySelectorAll('#uw-conversation').length,
    hasCowCarousel: shorts ? (shorts.hasAttribute('cow-carousel') || Boolean(shorts.querySelector('ytd-shorts-carousel, ytd-reel-video-renderer-cow'))) : null,
    guideState: app ? {
      persistent: app.hasAttribute('guide-persistent-and-visible'),
      mini: app.hasAttribute('mini-guide-visible'),
      drawerRect: rect(guide),
    } : null,
    shortsRect: rect(shorts),
    leftRect: rect(left),
    storyCardRect: rect(storyCardEl),
    filmstripCardRect: rect(filmstripCardEl),
    rightEmptyRect: rect(rightEmpty),
    rightEmptyText: rightEmpty ? rightEmpty.textContent.trim() : null,
    rightReopen: rightReopen ? {
      text: rightReopen.textContent.trim(),
      btnText: rightReopen.querySelector('.uw-s-reopen-btn')?.textContent?.trim() || null,
      rect: rect(rightReopen),
    } : null,
    playerRect: rect(player),
    videoRect: rect(video),
    actionRailRect: rect(actionRail),
    controlsRect: rect(controls),
    scrubberRect: rect(scrubber),
    activeThumbRect: rect(activeThumb),
    nextSlotRect: rect(nextSlot),
    nextThumbRect: rect(nextThumb),
    nextThumbLeftCss: nextThumb ? getComputedStyle(nextThumb).left : null,
    anchoredRect: expandedPanel ? rect(anchored) : null,
    expandedTargetId: expandedPanel?.getAttribute('target-id') || null,
    commentsCount: commentsThreads.length,
    firstComment,
    metaOverlayHidden: metaCs ? (metaCs.visibility === 'hidden' || parseFloat(metaCs.opacity) === 0 || metaCs.display === 'none') : true,
    story: left ? {
      channel: (channelEl?.textContent || '').trim(),
      title: (titleEl?.textContent || '').trim(),
      subText: subBtn && !subBtn.hidden ? subBtn.textContent.trim() : null,
      chips: [...left.querySelectorAll('.uw-s-chip')].map((c) => c.textContent.trim()),
      descText: (descBodyEl?.textContent || '').trim().slice(0, 300),
      descLength: (descBodyEl?.textContent || '').trim().length,
      descRect: rect(descEl),
      descShadows: descEl ? {
        scrollH: descEl.scrollHeight,
        clientH: descEl.clientHeight,
        scrollTop: descEl.scrollTop,
        beforeOpacity: getComputedStyle(descEl, '::before').opacity,
        afterOpacity: getComputedStyle(descEl, '::after').opacity,
      } : null,
      links: descBodyEl ? [...descBodyEl.querySelectorAll('a.uw-s-link')].map((a) => ({
        text: a.textContent.trim(),
        href: a.getAttribute('href'),
        target: a.getAttribute('target'),
        rel: a.getAttribute('rel'),
        color: getComputedStyle(a).color,
      })) : [],
    } : null,
    filmstrip: left ? {
      heading: (fsTitleEl?.textContent || '').trim(),
      cardCount: cards.length,
      prevDisabled: Boolean(prevBtn?.disabled),
      nextDisabled: Boolean(nextBtn?.disabled),
      prevBtnRect: rect(prevBtn),
      nextBtnRect: rect(nextBtn),
      keysFontSize: keysEl ? parseFloat(getComputedStyle(keysEl).fontSize) : null,
      metaText: (left.querySelector('.uw-s-fs-meta')?.textContent || '').trim(),
      cardWVar: trackCs ? trackCs.getPropertyValue('--uw-s-card-w').trim() : null,
      trackPosition: trackCs?.position || null,
      trackPaddingLeft: trackCs ? parseFloat(trackCs.paddingLeft) : null,
      trackFadeEnd: trackCs ? trackCs.getPropertyValue('--uw-s-fade-end').trim() : null,
      trackScrollable: trackEl ? trackEl.scrollWidth > trackEl.clientWidth + 2 : false,
      cards,
    } : null,
    colors: left ? {
      pageBg: bgOf(app || document.body),
      storyBg: bgOf(left.querySelector('.uw-s-story')),
      titleColor: titleEl ? getComputedStyle(titleEl).color : null,
      descColor: descBodyEl ? getComputedStyle(descBodyEl).color : null,
      ctaColor: shortsCs?.getPropertyValue('--uw-c-cta').trim() || null,
      chipBg: left.querySelector('.uw-s-chip') ? getComputedStyle(left.querySelector('.uw-s-chip')).backgroundColor : null,
      descScrollbar: descCs?.scrollbarColor || null,
    } : null,
    uwVars: shortsCs ? Object.fromEntries(
      ['--uw-c-bg', '--uw-c-surface', '--uw-c-chip', '--uw-c-line', '--uw-c-text-1', '--uw-c-text-2', '--uw-c-disabled', '--uw-c-cta', '--uw-s-canvas-w', '--uw-s-wing-w', '--uw-s-player-w-measured']
        .map((v) => [v, shortsCs.getPropertyValue(v).trim()])
    ) : null,
  };
};

const browser = await puppeteer.launch({
  headless: true,
  enableExtensions: true,
  pipe: true,
  args: ['--lang=en-US', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const installed = await browser.installExtension(extPath);
const extId = typeof installed === 'string' ? installed : installed.id;
console.log('extension id', extId);

async function setSettings(obj) {
  const p = await browser.newPage();
  await p.goto(`chrome-extension://${extId}/popup/popup.html`);
  await p.evaluate(async (o) => { await chrome.storage.sync.clear(); await chrome.storage.sync.set(o); }, obj);
  await p.close();
}

async function dismissConsent(page) {
  if (page.url().includes('consent.')) {
    const btn = await page.$('button[aria-label*="Reject"], form[action*="reject"] button');
    if (btn) { await btn.click(); await page.waitForNavigation({ timeout: 15000 }).catch(() => {}); }
  }
}

async function waitShortsReady(page) {
  await page.waitForSelector('ytd-shorts:not([hidden])', { timeout: 30000 });
  await sleep(4500);
}

const results = {};
if (only.length) {
  try { Object.assign(results, JSON.parse(await fs.readFile(outPath, 'utf8'))); } catch { /* first run */ }
}

for (const sc of SCENARIOS) {
  if (only.length && !only.includes(sc.name)) continue;
  const errors = [];
  const extLog = [];
  try {
    await setSettings({ enabled: true, showContext: true, enableShorts: true, ...(sc.settings || {}) });
    const page = await browser.newPage();
    const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
    await page.setUserAgent(ua);
    await page.setCookie({ name: 'PREF', value: sc.light ? 'hl=en' : 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
    page.on('console', (m) => {
      if (/\[(WidePane|UltraWatch)\]/.test(m.text())) extLog.push(`${m.type()}: ${m.text()}`);
      if (m.type() === 'error' && /\[(WidePane|UltraWatch)\]|chrome-extension:\/\//.test(m.text())) errors.push(m.text());
    });
    page.on('pageerror', (e) => {
      if (/widepane|uw-shorts|chrome-extension:\/\//i.test(String(e))) errors.push(String(e));
    });
    await page.setViewport({ width: sc.vp[0], height: sc.vp[1] });
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: sc.light ? 'light' : 'dark' }]);

    await page.goto(sc.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await dismissConsent(page);
    await waitShortsReady(page);

    const base = await page.evaluate(SHORTS_METRICS_FN);
    await page.screenshot({ path: path.join(shotDir, `${sc.name}.png`) });
    const steps = [];

    if (sc.scrollShadowTest) {
      // BUG-S4: scroll .uw-s-desc and wait past the 180ms CSS opacity transition so @container scroll-state finishes
      const scrolledShadows = await page.evaluate(async () => {
        const desc = document.querySelector('#uw-shorts-left .uw-s-desc');
        if (!desc) return null;
        desc.scrollTop = Math.min(80, Math.max(20, desc.scrollHeight - desc.clientHeight));
        await new Promise((r) => setTimeout(r, 280));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        return {
          scrollH: desc.scrollHeight,
          clientH: desc.clientHeight,
          scrollTop: desc.scrollTop,
          beforeOpacity: getComputedStyle(desc, '::before').opacity,
          afterOpacity: getComputedStyle(desc, '::after').opacity,
        };
      });
      steps.push({ label: 'after-desc-scroll', scrolledShadows });
    }

    if (sc.ratio34Test) {
      // BUG-S1: also close comments so YouTube expands #player-container to full native 3:4 width (903x1204)
      await page.evaluate(() => {
        const btn = document.querySelector('#anchored-panel #visibility-button button, #anchored-panel button[aria-label*="Close" i]');
        btn?.click();
      });
      await sleep(1200);
      const wide34 = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-closed.png`) });
      steps.push({ label: 'ratio34-wide-closed', m: wide34 });
    }

    if (sc.urlLinkTest) {
      // Persona #5a: verify plain-text https:// URLs in structured description become clickable blue <a class="uw-s-link">
      const plainUrlLinkCheck = await page.evaluate(async () => {
        const descPanel = document.querySelector('#anchored-panel ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]');
        const bodyEl = descPanel?.querySelector('ytd-expandable-video-description-body-renderer #expanded yt-formatted-string:not([hidden]), ytd-expandable-video-description-body-renderer #expanded yt-attributed-string:not([hidden]), ytd-expandable-video-description-body-renderer yt-attributed-string:not([hidden])');
        if (!bodyEl) return { ok: false, reason: 'no-desc-body' };
        const testNode = document.createTextNode('\nRef: https://howcome.id/episode/63-emas-batangan. #WidePaneTest');
        bodyEl.appendChild(testNode);
        await new Promise((r) => setTimeout(r, 250));
        const links = [...document.querySelectorAll('#uw-shorts-left .uw-s-desc-body a.uw-s-link')].map((a) => ({
          text: a.textContent.trim(),
          href: a.getAttribute('href'),
          target: a.getAttribute('target'),
          rel: a.getAttribute('rel'),
          color: getComputedStyle(a).color,
        }));
        testNode.remove();
        await new Promise((r) => setTimeout(r, 200));
        return { ok: true, links };
      });
      steps.push({ label: 'plain-url-linkify', plainUrlLinkCheck });
    }

    if (sc.navTest) {
      // 5x ArrowDown
      for (let i = 1; i <= 5; i++) {
        await page.keyboard.press('ArrowDown');
        await sleep(2200);
        const m = await page.evaluate(SHORTS_METRICS_FN);
        steps.push({ label: `down-${i}`, m });
        if (i === 5) await page.screenshot({ path: path.join(shotDir, `${sc.name}-down5.png`) });
      }
      // 3x ArrowUp
      for (let i = 1; i <= 3; i++) {
        await page.keyboard.press('ArrowUp');
        await sleep(2200);
        const m = await page.evaluate(SHORTS_METRICS_FN);
        steps.push({ label: `up-${i}`, m });
        if (i === 3) await page.screenshot({ path: path.join(shotDir, `${sc.name}-up3.png`) });
      }
    }

    if (sc.filmstripClick) {
      // Click +1 card
      const nextCard = await page.$('#uw-shorts-left .uw-s-card[data-delta="1"]');
      const nextTargetVid = nextCard ? await page.evaluate((el) => el.getAttribute('data-video-id'), nextCard) : null;
      if (nextCard) {
        await nextCard.click();
        await sleep(2600);
      }
      const afterNext = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-next.png`) });
      steps.push({ label: 'after-next-click', targetVid: nextTargetVid, m: afterNext });

      // Click -1 Prev card
      const prevCard = await page.$('#uw-shorts-left .uw-s-card[data-delta="-1"]');
      const prevTargetVid = prevCard ? await page.evaluate((el) => el.getAttribute('data-video-id'), prevCard) : null;
      if (prevCard) {
        await prevCard.click();
        await sleep(2600);
      }
      const afterPrev = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-prev.png`) });
      steps.push({ label: 'after-prev-click', targetVid: prevTargetVid, m: afterPrev });
    }

    if (sc.closeComments) {
      const closeClicked = await page.evaluate(() => {
        const btn = document.querySelector('#anchored-panel #visibility-button button, #anchored-panel button[aria-label*="Close" i]');
        if (btn) { btn.click(); return true; }
        return false;
      });
      await sleep(1200);
      const closed = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-closed.png`) });
      steps.push({ label: 'after-close', closeClicked, m: closed });

      // ArrowDown -> comments must STAY closed and stage must NOT jump; reopen bar stays calm
      await page.keyboard.press('ArrowDown');
      await sleep(2600);
      const afterNav = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-after-nav.png`) });
      steps.push({ label: 'after-nav-still-closed', m: afterNav });

      // Persona #2: click "Show comments" pill in #uw-shorts-right-reopen -> reopens comments with 0 stage shift
      const reopenClicked = await page.evaluate(() => {
        const btn = document.querySelector('#uw-shorts-right-reopen .uw-s-reopen-btn');
        if (btn) { btn.click(); return true; }
        return false;
      });
      await sleep(1600);
      const afterReopen = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'after-reopen-click', reopenClicked, m: afterReopen });
    }

    if (sc.guideToggle) {
      await page.evaluate(() => {
        document.querySelector('ytd-masthead #guide-button button, #guide-button button')?.click();
      });
      await sleep(1500);
      const mini = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-mini.png`) });
      steps.push({ label: 'guide-collapsed', m: mini });

      await page.evaluate(() => {
        document.querySelector('ytd-masthead #guide-button button, #guide-button button')?.click();
      });
      await sleep(1500);
      const restored = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'guide-restored', m: restored });
    }

    if (sc.spaTest) {
      // SPA: /shorts -> /watch -> Back (/shorts) -> Home (/)
      await page.goto(WATCH_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForSelector('ytd-watch-flexy:not([hidden])', { timeout: 30000 });
      await sleep(5000);
      const onWatch = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'on-watch', m: onWatch });

      // Click Shorts in Guide (true client-side SPA transition /watch -> /shorts!)
      const clickedShorts = await page.evaluate(() => {
        const a = [...document.querySelectorAll('ytd-guide-entry-renderer a, ytd-mini-guide-entry-renderer a')]
          .find((el) => /shorts/i.test((el.getAttribute('title') || '') + ' ' + (el.textContent || '')));
        if (a) { a.click(); return true; }
        return false;
      });
      if (!clickedShorts) await page.goBack();
      await waitShortsReady(page);
      const backShorts = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-back-shorts.png`) });
      steps.push({ label: 'back-shorts', clickedShorts, m: backShorts });

      // Click Home in Guide (true SPA /shorts -> /)
      const clickedHome = await page.evaluate(() => {
        const a = document.querySelector('ytd-masthead a#logo, ytd-guide-entry-renderer a[href="/"]');
        if (a) { a.click(); return true; }
        return false;
      });
      await sleep(3000);
      const onHome = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'on-home', clickedHome, m: onHome });
    }

    if (sc.toggleTest) {
      await setSettings({ enabled: true, showContext: true, enableShorts: false });
      await page.bringToFront();
      await sleep(1800);
      const shortsOff = await page.evaluate(SHORTS_METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-shorts-off.png`) });
      steps.push({ label: 'enableShorts-false', m: shortsOff });

      await setSettings({ enabled: true, showContext: true, enableShorts: true });
      await page.bringToFront();
      await sleep(2200);
      const shortsOn = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'enableShorts-true', m: shortsOn });

      await setSettings({ enabled: false, showContext: true, enableShorts: true });
      await page.bringToFront();
      await sleep(1800);
      const masterOff = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'enabled-false', m: masterOff });

      await setSettings({ enabled: true, showContext: true, enableShorts: true });
    }

    if (sc.fullscreenTest) {
      await page.evaluate(() => document.querySelector('#shorts-player, #player-container')?.focus?.());
      await page.keyboard.press('f');
      await sleep(1500);
      let fs = await page.evaluate(SHORTS_METRICS_FN);
      if (!fs.fullscreenElement) {
        await page.evaluate(async () => {
          try { await (document.querySelector('ytd-app') || document.documentElement).requestFullscreen(); } catch { /* ignore */ }
        });
        await sleep(1500);
        fs = await page.evaluate(SHORTS_METRICS_FN);
      }
      steps.push({ label: 'fullscreen-on', m: fs });

      await page.keyboard.press('Escape');
      await page.evaluate(async () => {
        if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      });
      await sleep(2000);
      const fsExit = await page.evaluate(SHORTS_METRICS_FN);
      steps.push({ label: 'fullscreen-exit', m: fsExit });
    }

    results[sc.name] = { url: page.url(), base, steps, extErrors: errors, extLog };
    await page.close();
    console.log('done', sc.name, 'active=', base.uwShortsActive, 'variant=', base.uwShortsVariant, 'panel=', base.uwShortsPanel, 'cards=', base.filmstrip?.cardCount);
  } catch (e) {
    results[sc.name] = { error: String(e), extErrors: errors, extLog };
    console.log('FAIL', sc.name, String(e));
  }
}

await fs.writeFile(outPath, JSON.stringify(results, null, 2));
await browser.close();
