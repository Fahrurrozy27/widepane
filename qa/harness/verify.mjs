// WidePane visual verification harness.
// Usage: node verify.mjs [scenarioName ...]   (default: all)
// Output: ../screenshots/<scenario>.png and ../metrics.json
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const extPath = path.join(root, 'extension');
const shotDir = path.join(root, 'qa', 'screenshots');
await fs.mkdir(shotDir, { recursive: true });

const URLS = {
  vod: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  live: 'https://www.youtube.com/watch?v=rFZHOHl-L8A',
  replay: 'https://www.youtube.com/watch?v=dBs1dwLKG5c',
};

const SCENARIOS = [
  { name: 'vod-3440', url: URLS.vod, vp: [3440, 1300], scrollConversation: true },
  { name: 'vod-3440-light', url: URLS.vod, vp: [3440, 1300], light: true },
  { name: 'live-3440', url: URLS.live, vp: [3440, 1300] },
  { name: 'replay-3440', url: URLS.replay, vp: [3440, 1300] },
  { name: 'vod-2560', url: URLS.vod, vp: [2560, 950] },
  { name: 'live-2560', url: URLS.live, vp: [2560, 950] },
  { name: 'vod-5120', url: URLS.vod, vp: [5120, 1340] },
  { name: 'vod-1920-native', url: URLS.vod, vp: [1920, 1080] },
  { name: 'vod-3440-theater', url: URLS.vod, vp: [3440, 1300], theater: true },
  { name: 'vod-3440-nocontext', url: URLS.vod, vp: [3440, 1300], settings: { showContext: false } },
  { name: 'vod-3440-off', url: URLS.vod, vp: [3440, 1300], settings: { enabled: false } },
  { name: 'vod-3440-spa', url: URLS.vod, vp: [3440, 1300], spaHops: 3 },
  { name: 'vod-3440-playlist', url: URLS.vod + '&list=RDdQw4w9WgXcQ', vp: [3440, 1300] },
  // A7 live toggle without reload, and resize across the activation threshold.
  { name: 'vod-3440-toggle', url: URLS.vod, vp: [3440, 1300], toggle: true },
  { name: 'vod-3440-resize', url: URLS.vod, vp: [3440, 1300], resize: [1920, 1080] },
  // A10: chapters engagement panel opened -> must appear inside Context.
  { name: 'chapters-3440', url: 'https://www.youtube.com/watch?v=rfscVS0vtbw', vp: [3440, 1300], click: '.ytp-chapter-title, .ytp-chapter-container button' },
  // A5: SPA entry from search results, then back (non-watch) / forward.
  { name: 'spa-results-3440', url: 'https://www.youtube.com/results?search_query=rick+astley+never+gonna+give+you+up', vp: [3440, 1300], fromResults: true },

  // ---------- QC Inspector additions (coverage gaps; existing scenarios untouched) ----------
  // (a) comments disabled: "made for kids" video (Pinkfong Baby Shark) -> YouTube turns comments off.
  { name: 'qc-nocomments-3440', url: 'https://www.youtube.com/watch?v=XqZsoesa55w', vp: [3440, 1300], qc: true },
  // (b) user hides live chat (native close/hide button), then shows it again. Live + chat replay.
  { name: 'qc-hidechat-live-3440', url: URLS.live, vp: [3440, 1300], qc: true, hideChat: true },
  { name: 'qc-hidechat-replay-3440', url: URLS.replay, vp: [3440, 1300], qc: true, hideChat: true },
  // (c) 2300-2560 band: meta row must not wrap, buttons compact.
  { name: 'qc-vod-2400', url: URLS.vod, vp: [2400, 1100], qc: true },
  { name: 'qc-live-2400', url: URLS.live, vp: [2400, 1100], qc: true },
  // (d) 10 SPA hops through recommendations, back x3, forward x1.
  { name: 'qc-spa10-3440', url: URLS.vod, vp: [3440, 1300], qc: true, spa10: true },
  // (e) fullscreen ('f' key, fallback requestFullscreen).
  { name: 'qc-fullscreen-3440', url: URLS.vod, vp: [3440, 1300], qc: true, fullscreen: true },
  // (f) 3440 @125% Windows scaling = 2752x1040 CSS px.
  { name: 'qc-vod-2752', url: URLS.vod, vp: [2752, 1040], qc: true },
  // (g) light theme at 2560x950.
  { name: 'qc-vod-2560-light', url: URLS.vod, vp: [2560, 950], light: true, qc: true },
  // extra: miniplayer (A6), idle DOM churn / feedback loop + description expand (NFR), live -> vod SPA.
  { name: 'qc-miniplayer-3440', url: URLS.vod, vp: [3440, 1300], qc: true, miniplayer: true },
  { name: 'qc-perf-3440', url: URLS.vod, vp: [3440, 1300], qc: true, perf: true },
  { name: 'qc-live-to-vod-3440', url: URLS.live, vp: [3440, 1300], qc: true, liveToVod: true },
  // extra: livestream opened via a youtube.com/live/<id> share link (PRD 3.3: "/watch (termasuk live)").
  { name: 'qc-live-path-3440', url: 'https://www.youtube.com/live/rFZHOHl-L8A', vp: [3440, 1300], qc: true },
  // references (extension disabled = native YouTube) to separate extension bugs from native behaviour
  { name: 'qc-ref-native-hidechat-3440', url: URLS.live, vp: [3440, 1300], qc: true, hideChat: true, settings: { enabled: false } },
  { name: 'qc-ref-native-2400', url: URLS.vod, vp: [2400, 1100], qc: true, settings: { enabled: false } },

  // ---------- Iteration 2 (backlog M3/M5/S3) ----------
  // M3a: YouTube side-rail A/B variant simulated by setting its attribute on ytd-watch-flexy -> native within 1 frame, back when removed.
  { name: 'qc-variant-sim-3440', url: URLS.vod, vp: [3440, 1300], qc: true, variantSim: 'side-rail-with-border' },
  // M3b: our CSS no longer fits YouTube's DOM (context column hidden by an injected style) -> geometry check -> native, no loop.
  { name: 'qc-geom-break-3440', url: URLS.vod, vp: [3440, 1300], qc: true, injectCss: '#secondary{display:none!important}' },
  // M5/F7: chat width = comment width with Context off (800px); S3: merch shelf moves to Context and back (A7).
  { name: 'live-3440-nocontext', url: URLS.live, vp: [3440, 1300], settings: { showContext: false } },
  { name: 'live-3440-toggle', url: URLS.live, vp: [3440, 1300], toggle: true },
];

// Extra measurements for the QC scenarios (meta row wrap, colours/contrast, chat state, comment video ids).
const QC_FN = () => {
  const q = (s, r = document) => r.querySelector(s);
  const rect = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    if (!b.width && !b.height) return { hidden: true };
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  };
  const isVis = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return null; };
  const flexy = q('ytd-watch-flexy');
  const meta = q('#below ytd-watch-metadata');
  const topRow = meta && q('#top-row', meta);
  const rowKids = topRow ? [...topRow.children].filter(isVis).map(rect) : [];
  const btns = meta ? [...meta.querySelectorAll('#top-row button')].filter(isVis) : [];
  const h1 = meta && q('#title h1', meta);
  const below = q('ytd-watch-flexy #below');
  const conv = q('#uw-conversation');
  const ctx = q('[data-uw-col="context"]');
  const frame = q('ytd-live-chat-frame#chat');
  const showHide = frame && q('#show-hide-button', frame);
  const comments = q('ytd-comments#comments');
  const msg = comments && q('ytd-message-renderer', comments);
  const header = q('ytd-comments-header-renderer > #title');
  const contentText = q('ytd-comment-thread-renderer #content-text');
  const desc = q('#secondary-inner > #description, #uw-conversation > #description');
  const descText = desc && q('#description-inline-expander, yt-attributed-string, #snippet', desc);
  const css = flexy ? getComputedStyle(flexy) : null;
  const urlV = new URL(location.href).searchParams.get('v');
  const commentVids = [...document.querySelectorAll('ytd-comment-thread-renderer')]
    .map((t) => q('#published-time-text a[href], a[href*="lc="]', t)?.getAttribute('href'))
    .filter(Boolean).map((h) => new URL(h, location.href).searchParams.get('v'));
  const convKids = conv ? [...conv.children].map((c) => ({ tag: c.localName + (c.id ? '#' + c.id : ''), r: rect(c), text: (c.innerText || '').trim().slice(0, 80) })) : null;
  return {
    path: location.pathname,
    urlV,
    flexyVid: flexy?.getAttribute('video-id') ?? null,
    flexyHidden: flexy?.hasAttribute('hidden') ?? null,
    dark: document.documentElement.hasAttribute('dark'),
    fullscreenElement: document.fullscreenElement ? document.fullscreenElement.localName + (document.fullscreenElement.id ? '#' + document.fullscreenElement.id : '') : null,
    topRow: rect(topRow),
    topRowKids: rowKids,
    topRowWrapped: rowKids.length > 1 && rowKids.some((k) => Math.abs((k.y + k.h / 2) - (rowKids[0].y + rowKids[0].h / 2)) > 6),
    topRowOverflow: topRow ? topRow.scrollWidth > topRow.clientWidth + 1 : null,
    actionsOverflow: meta && q('#actions', meta) ? q('#actions', meta).scrollWidth > q('#actions', meta).clientWidth + 1 : null,
    buttons: btns.map((b) => ({ r: rect(b), label: (b.getAttribute('aria-label') || '').slice(0, 40), text: (b.innerText || '').trim().slice(0, 30) })),
    subscribe: rect(meta && q('#subscribe-button', meta)),
    titleH1: rect(h1),
    titleClipped: h1 ? h1.scrollHeight > h1.clientHeight + 2 : null,
    titleAttr: h1?.closest('#title')?.getAttribute('title') ?? h1?.getAttribute('title') ?? null,
    belowOverflow: below ? below.scrollHeight > below.clientHeight + 1 : null,
    belowRect: rect(below),
    convKids,
    convTop: conv ? conv.scrollTop : null,
    ctxTop: ctx ? ctx.scrollTop : null,
    chatCollapsed: frame ? frame.hasAttribute('collapsed') : null,
    chatContainer: rect(q('#chat-container')),
    chatFrame: rect(frame),
    chatIframe: rect(frame && q('iframe', frame)),
    // any visible control that re-opens a closed chat (native: ytd-live-chat-frame #show-hide-button, or the
    // "Live chat · Open panel" teaser in ytd-watch-metadata #bottom-row #teaser-carousel)
    chatReopen: [...document.querySelectorAll('button')].filter((b) => /open panel|show chat/i.test((b.innerText || '') + ' ' + (b.getAttribute('aria-label') || '')))
      .map((b) => ({ text: (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 30), r: rect(b), vis: isVis(b), inTeaser: !!b.closest('#teaser-carousel') })),
    showHide: showHide ? { r: rect(showHide), vis: isVis(showHide), text: (showHide.innerText || '').trim() } : null,
    commentsEl: comments ? { r: rect(comments), hiddenAttr: comments.hasAttribute('hidden'), parent: comments.parentElement?.id || comments.parentElement?.localName, text: (comments.innerText || '').trim().slice(0, 120) } : null,
    commentsMsg: msg ? { r: rect(msg), vis: isVis(msg), text: (msg.innerText || '').trim().slice(0, 120) } : null,
    commentVids,
    colors: {
      pageBg: bgOf(q('ytd-app') || document.body),
      headerBg: header ? getComputedStyle(header).backgroundColor : null,
      headerText: header ? getComputedStyle(q('#count .count-text, #count yt-formatted-string, #count span', header) || q('#count', header) || header).color : null,
      commentText: contentText ? getComputedStyle(contentText).color : null,
      commentBg: contentText ? bgOf(contentText) : null,
      descBg: desc ? bgOf(desc) : null,
      descText: descText ? getComputedStyle(descText).color : null,
      convScrollbar: conv ? getComputedStyle(conv).scrollbarColor : null,
      ctxScrollbar: ctx ? getComputedStyle(ctx).scrollbarColor : null,
      chatBorder: frame ? getComputedStyle(frame).borderTopColor : null,
    },
    uwVars: css ? Object.fromEntries(['--uw-c-bg', '--uw-c-text-2', '--uw-c-disabled', '--uw-c-line', '--uw-c-chip'].map((v) => [v, css.getPropertyValue(v).trim()])) : null,
    htmlOverflow: getComputedStyle(document.documentElement).overflowY,
    columnsDisplay: q('ytd-watch-flexy #columns') ? getComputedStyle(q('ytd-watch-flexy #columns')).display : null,
    miniplayer: rect(q('ytd-miniplayer')),
    miniplayerVisible: !!q('ytd-app[miniplayer-is-active]') || isVis(q('ytd-miniplayer #player-container, ytd-miniplayer .miniplayer')),
  };
};

const only = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

const METRICS_FN = () => {
  const r = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const b = el.getBoundingClientRect();
    if (!b.width && !b.height) return { hidden: true };
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  };
  const conv = document.querySelector('[data-uw-col="conversation"]');
  const ctx = document.querySelector('[data-uw-col="context"]');
  const vis = (els) => [...els].filter((e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth; }).length;
  return {
    viewport: [innerWidth, innerHeight],
    active: document.documentElement.getAttribute('data-uw-active'),
    mode: document.documentElement.getAttribute('data-uw-mode'),
    docScrollable: document.scrollingElement.scrollHeight > innerHeight + 2,
    docScrollHeight: document.scrollingElement.scrollHeight,
    flexyAttrs: document.querySelector('ytd-watch-flexy')?.getAttributeNames().join(' '),
    player: r('#movie_player'),
    video: r('#movie_player video'),
    title: r('ytd-watch-metadata #title'),
    owner: r('ytd-watch-metadata #owner'),
    actions: r('ytd-watch-metadata #actions'),
    stage: r('[data-uw-col="stage"]'),
    conversation: r('[data-uw-col="conversation"]'),
    context: r('[data-uw-col="context"]'),
    chat: r('ytd-live-chat-frame#chat'),
    comments: r('ytd-comments#comments'),
    related: r('#related'),
    playlist: r('ytd-playlist-panel-renderer#playlist'),
    commentsInBelow: !!document.querySelector('#below ytd-comments#comments'),
    descriptionInMeta: !!document.querySelector('#below ytd-watch-metadata #bottom-row > #description'),
    uwWrappers: document.querySelectorAll('#uw-conversation').length,
    openPanel: r('ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]'),
    // iteration 2: where moved nodes are, comment density, recommendation title height
    description: r('#uw-conversation > #description, #secondary-inner > #description'),
    descIn: document.querySelector('#uw-conversation > #description') ? 'conversation' : document.querySelector('#secondary-inner > #description') ? 'context' : document.querySelector('#below #bottom-row > #description') ? 'below' : null,
    firstThread: r('ytd-comment-thread-renderer'),
    merch: r('ytd-merch-shelf-renderer'),
    merchIn: document.querySelector('#secondary-inner > ytd-merch-shelf-renderer') ? 'context' : document.querySelector('#below ytd-merch-shelf-renderer') ? 'below' : null,
    infoIn: document.querySelector('#secondary-inner > #clarify-box') ? 'context' : document.querySelector('#below #clarify-box') ? 'below' : null,
    teaserIn: document.querySelector('#uw-conversation > #teaser-carousel') ? 'conversation' : document.querySelector('#below #bottom-row > #teaser-carousel') ? 'below' : null,
    density: (() => {
      const ths = [...document.querySelectorAll('ytd-comment-thread-renderer')].filter((t) => { const b = t.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; });
      const oneLine = [];
      for (let i = 0; i < ths.length - 1; i++) {
        const t = ths[i];
        const txt = t.querySelector('#content-text');
        const reps = t.querySelector('#replies');
        const hasReplies = reps && reps.getBoundingClientRect().height > 0;
        if (txt && txt.getBoundingClientRect().height <= 22 && !hasReplies) oneLine.push(Math.round(ths[i + 1].getBoundingClientRect().top - t.getBoundingClientRect().top));
      }
      const btnH = ths.flatMap((t) => [...t.querySelectorAll('#like-button, #dislike-button, #reply-button-end')]).map((b) => Math.round(b.getBoundingClientRect().height)).filter((h) => h > 0);
      return { oneLinePitches: oneLine, minActionBtnH: btnH.length ? Math.min(...btnH) : null };
    })(),
    maxRecTitleH: (() => { const hs = [...document.querySelectorAll('#related .ytLockupMetadataViewModelTitle')].filter((a) => { const b = a.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; }).map((a) => Math.round(a.getBoundingClientRect().height)); return hs.length ? Math.max(...hs) : null; })(),
    ...(() => {
      const keys = [];
      const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_COMMENT);
      while (w.nextNode()) if (w.currentNode.data.startsWith('uw-placeholder')) keys.push(w.currentNode.data);
      return { uwPlaceholders: keys.length, uwPlaceholderKeys: keys, duplicatePlaceholders: keys.length - new Set(keys).size };
    })(),
    visibleCommentThreads: vis(document.querySelectorAll('ytd-comment-thread-renderer')),
    totalCommentThreads: document.querySelectorAll('ytd-comment-thread-renderer').length,
    visibleRecs: vis(document.querySelectorAll('#related yt-lockup-view-model, #related ytd-compact-video-renderer')),
    convScroll: conv ? { top: conv.scrollTop, height: conv.scrollHeight, client: conv.clientHeight } : null,
    ctxScroll: ctx ? { top: ctx.scrollTop, height: ctx.scrollHeight, client: ctx.clientHeight } : null,
    duplicateIds: ['comments', 'chat', 'related', 'movie_player'].map((id) => [id, document.querySelectorAll('#' + id).length]),
  };
};

// QC helpers
async function qcSnap(page, label, shots) {
  const m = await page.evaluate(METRICS_FN);
  const x = await page.evaluate(QC_FN);
  if (shots) await page.screenshot({ path: path.join(shotDir, `${shots}.png`) });
  return { label, m, x };
}
async function qcLoadComments(page) {
  const c = await page.$('[data-uw-col="conversation"]');
  if (c) { await page.evaluate((el) => { el.scrollTop = 400; }, c); await sleep(2000); await page.evaluate((el) => { el.scrollTop = 0; }, c); await sleep(800); }
}
async function qcHideChat(page) {
  // 1) native page-level button (older layout), 2) close (X) button in the chat iframe header (same origin).
  const viaPage = await page.evaluate(() => {
    const b = document.querySelector('ytd-live-chat-frame#chat #show-hide-button button');
    if (b && b.getBoundingClientRect().width > 0 && /hide/i.test(b.innerText + ' ' + (b.getAttribute('aria-label') || ''))) { b.click(); return 'page:#show-hide-button'; }
    return null;
  });
  if (viaPage) return viaPage;
  const fr = page.frames().find((f) => /\/live_chat(_replay)?\?/.test(f.url()));
  if (!fr) return 'no-chat-frame';
  for (const s of ['yt-live-chat-header-renderer #close-button button', 'yt-live-chat-header-renderer #close-button yt-icon-button', 'yt-live-chat-header-renderer #close-button', '#close-button button']) {
    const h = await fr.$(s);
    if (h) { try { await h.click(); return 'frame-mouse:' + s; } catch { await fr.evaluate((el) => el.click(), h); return 'frame-js:' + s; } }
  }
  return 'no-close-button';
}
async function qcShowChat(page) {
  return page.evaluate(() => {
    const b = document.querySelector('ytd-live-chat-frame#chat #show-hide-button button, ytd-live-chat-frame#chat #show-hide-button');
    if (b && b.getBoundingClientRect().width > 0) { b.click(); return 'page:#show-hide-button'; }
    // Current YouTube: the re-open entry is the "Live chat - Open panel" teaser card (backlog M1).
    const t = [...document.querySelectorAll('#teaser-carousel button')].find((x) => /open panel|show chat/i.test((x.innerText || '') + ' ' + (x.getAttribute('aria-label') || '')) && x.getBoundingClientRect().width > 0);
    if (t) { t.click(); return 'page:teaser-open-panel'; }
    return 'no-show-button';
  });
}

// Subset runs merge into the existing metrics.json instead of discarding other scenarios.
const results = {};
if (only.length) {
  try { Object.assign(results, JSON.parse(await fs.readFile(path.join(root, 'qa', 'metrics.json'), 'utf8'))); } catch { /* first run */ }
}
for (const sc of SCENARIOS) {
  if (only.length && !only.includes(sc.name)) continue;
  const errors = [];
  try {
    await setSettings({ enabled: true, showContext: true, ...(sc.settings || {}) });
    const page = await browser.newPage();
    // Realistic UA: headless UA makes the live-chat iframe show "update your browser".
    const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
    await page.setUserAgent(ua);
    // YouTube theme follows its PREF cookie (f6=400 = dark), not prefers-color-scheme.
    await page.setCookie({ name: 'PREF', value: sc.light ? 'hl=en' : 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
    page.on('console', (m) => { if (m.type() === 'error' && /uw|ultrawatch|widepane/i.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => { if (/uw|ultrawatch|widepane/i.test(String(e))) errors.push(String(e)); });
    const extLog = []; // QC: every [WidePane] console line (info/warn/error), for the report
    page.on('console', (m) => { if (/\[(WidePane|UltraWatch)\]/.test(m.text())) extLog.push(`${m.type()}: ${m.text()}`); });
    await page.setViewport({ width: sc.vp[0], height: sc.vp[1] });
    if (sc.injectCss) {
      // inject before YouTube/extension render (simulates a YouTube DOM our CSS no longer fits)
      await page.evaluateOnNewDocument((css) => {
        const add = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); };
        if (document.documentElement) add(); else document.addEventListener('readystatechange', add, { once: true });
      }, sc.injectCss);
    }
    // S5: count moves of ytd-comments into the conversation column (should be 0 on live pages)
    await page.evaluateOnNewDocument(() => {
      window.__uwCommentMoves = 0;
      const start = () => new MutationObserver((rs) => { for (const r of rs) if (r.target.id === 'uw-conversation') for (const n of r.addedNodes) if (n.localName === 'ytd-comments') window.__uwCommentMoves++; })
        .observe(document.documentElement, { childList: true, subtree: true });
      if (document.documentElement) start(); else document.addEventListener('readystatechange', start, { once: true });
    });
    if (sc.light) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
    else await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.goto(sc.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await dismissConsent(page);
    if (sc.fromResults) {
      // SPA entry: results page -> click first video (watch page is built client-side).
      const a = await page.waitForSelector('ytd-video-renderer a#thumbnail[href*="/watch"]', { timeout: 30000 });
      await sleep(1500);
      await a.click();
    }
    await page.waitForSelector('ytd-watch-flexy', { timeout: 30000 });
    await sleep(6000);
    // Theater is persisted by YouTube (cookie); make sure a previous scenario did not leave it on.
    if (!sc.theater && await page.$('ytd-watch-flexy[theater]')) { await page.keyboard.press('t'); await sleep(2500); }
    if (sc.theater) { await page.keyboard.press('t'); await sleep(2500); }
    if (sc.click) {
      // wait out / skip a pre-roll ad so the player chrome (chapter title) exists
      for (let i = 0; i < 40 && await page.$('#movie_player.ad-showing'); i++) {
        await page.evaluate(() => document.querySelector('.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button')?.click());
        await sleep(1000);
      }
      await sleep(1500);
      // e.g. open the chapters engagement panel from the player chapter title
      await page.evaluate((s) => document.querySelector(s)?.click(), sc.click);
      await sleep(3000);
    }
    if (sc.spaHops) {
      for (let i = 0; i < sc.spaHops; i++) {
        const link = await page.$('#related a[href*="/watch"]');
        if (!link) break;
        await link.click();
        await sleep(5000);
      }
    }
    // let comments load
    const conv = await page.$('[data-uw-col="conversation"]');
    if (conv) { await page.evaluate((el) => { el.scrollTop = 400; }, conv); await sleep(2500); await page.evaluate((el) => { el.scrollTop = 0; }, conv); await sleep(800); }
    const m1 = await page.evaluate(METRICS_FN);
    await page.screenshot({ path: path.join(shotDir, `${sc.name}.png`) });
    let m2 = null;
    if (sc.scrollConversation && conv) {
      for (let i = 0; i < 6; i++) { await page.evaluate((el) => { el.scrollTop = el.scrollHeight; }, conv); await sleep(1800); }
      m2 = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-scrolled.png`) });
    }
    // A6: leaving theater must bring Cockpit back.
    let m3 = null;
    if (sc.theater) {
      await page.keyboard.press('t'); await sleep(3000);
      m3 = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-exit.png`) });
    }
    let mOff = null, mOn = null;
    if (sc.toggle) {
      await setSettings({ enabled: false, showContext: true }); await page.bringToFront(); await sleep(2000);
      mOff = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-off.png`) });
      await setSettings({ enabled: true, showContext: true }); await page.bringToFront(); await sleep(2500);
      mOn = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-on.png`) });
    }
    if (sc.resize) {
      await page.setViewport({ width: sc.resize[0], height: sc.resize[1] }); await sleep(2500);
      mOff = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-small.png`) });
      await page.setViewport({ width: sc.vp[0], height: sc.vp[1] }); await sleep(2500);
      mOn = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-back.png`) });
    }
    if (sc.fromResults) {
      // back to results (non-watch => native, nothing left behind), forward to watch again
      await page.goBack(); await sleep(3500);
      mOff = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-back.png`) });
      await page.goForward(); await sleep(5000);
      const c2 = await page.$('[data-uw-col="conversation"]');
      if (c2) { await page.evaluate((el) => { el.scrollTop = 400; }, c2); await sleep(2000); await page.evaluate((el) => { el.scrollTop = 0; }, c2); await sleep(800); }
      mOn = await page.evaluate(METRICS_FN);
      await page.screenshot({ path: path.join(shotDir, `${sc.name}-forward.png`) });
    }
    // ---------- QC Inspector scenario steps ----------
    let qc = null;
    if (sc.qc) {
      qc = { base: await page.evaluate(QC_FN), steps: [] };
      qc.commentMovesToConv = await page.evaluate(() => window.__uwCommentMoves);
      if (sc.variantSim) {
        await page.evaluate((a) => document.querySelector('ytd-watch-flexy').setAttribute(a, ''), sc.variantSim);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        qc.steps.push(await qcSnap(page, 'variant-on', `${sc.name}-variant`));
        await sleep(1000);
        qc.steps.push(await qcSnap(page, 'variant-on-1s'));
        await page.evaluate((a) => document.querySelector('ytd-watch-flexy').removeAttribute(a), sc.variantSim);
        await sleep(2000);
        qc.steps.push(await qcSnap(page, 'variant-off', `${sc.name}-back`));
      }
      if (sc.injectCss) {
        await sleep(5000);
        qc.steps.push(await qcSnap(page, 'geom-after-5s', `${sc.name}-5s`));
      }
      if (sc.hideChat) {
        await sleep(2000);
        qc.hideMethod = await qcHideChat(page);
        await sleep(2500);
        qc.steps.push(await qcSnap(page, 'chat-hidden', `${sc.name}-hidden`));
        qc.showMethod = await qcShowChat(page);
        await sleep(3000);
        qc.steps.push(await qcSnap(page, 'chat-shown', `${sc.name}-shown`));
      }
      if (sc.spa10) {
        const history = [await page.evaluate(() => new URL(location.href).searchParams.get('v'))];
        const conv0 = async () => page.evaluate(() => { const c = document.querySelector('#uw-conversation'); if (c) c.scrollTop = 600; const x = document.querySelector('[data-uw-col="context"]'); if (x) x.scrollTop = 0; });
        for (let i = 1; i <= 10; i++) {
          await conv0();
          const h = await page.evaluateHandle((visited) => {
            const cur = new URL(location.href).searchParams.get('v');
            return [...document.querySelectorAll('#related a[href^="/watch?v="]')].find((a) => {
              const u = new URL(a.href); const v = u.searchParams.get('v');
              return v && v !== cur && !u.searchParams.has('list') && !visited.includes(v) && a.getBoundingClientRect().width > 0;
            }) || null;
          }, history);
          const el = h.asElement();
          if (!el) { qc.steps.push({ label: `hop${i}`, error: 'no related link' }); break; }
          const target = await page.evaluate((a) => new URL(a.href).searchParams.get('v'), el);
          await el.click();
          await sleep(4500);
          const convTopAfterNav = await page.evaluate(() => document.querySelector('#uw-conversation')?.scrollTop ?? null);
          await qcLoadComments(page);
          const s = await qcSnap(page, `hop${i}`, i === 10 ? `${sc.name}-hop10` : null);
          s.expectedV = target; s.convTopAfterNav = convTopAfterNav;
          qc.steps.push(s);
          history.push(target);
        }
        qc.history = history;
        for (let k = 1; k <= 3; k++) {
          await page.goBack(); await sleep(5000); await qcLoadComments(page);
          const s = await qcSnap(page, `back${k}`, k === 3 ? `${sc.name}-back3` : null);
          s.expectedV = history[history.length - 1 - k];
          qc.steps.push(s);
        }
        await page.goForward(); await sleep(5000); await qcLoadComments(page);
        const s = await qcSnap(page, 'forward1', `${sc.name}-forward1`);
        s.expectedV = history[history.length - 3];
        qc.steps.push(s);
      }
      if (sc.fullscreen) {
        await page.evaluate(() => document.querySelector('#movie_player')?.focus());
        await page.keyboard.press('f'); await sleep(2500);
        let s = await qcSnap(page, 'fullscreen-f-key', `${sc.name}-fs`);
        s.method = 'f-key';
        if (!s.x.fullscreenElement) {
          qc.fKeyFailed = true;
          qc.requestFullscreenResult = await page.evaluate(async () => { try { await (document.querySelector('ytd-app') || document.documentElement).requestFullscreen(); return 'ok'; } catch (e) { return 'error: ' + e; } });
          await sleep(2500);
          s = await qcSnap(page, 'fullscreen-request', `${sc.name}-fs`);
          s.method = 'requestFullscreen(ytd-app)';
        }
        qc.steps.push(s);
        await page.keyboard.press('Escape'); await sleep(500);
        await page.evaluate(async () => { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); });
        await sleep(2500);
        qc.steps.push(await qcSnap(page, 'fullscreen-exit', `${sc.name}-exit`));
      }
      if (sc.miniplayer) {
        await page.evaluate(() => document.querySelector('#movie_player')?.focus());
        await page.keyboard.press('i'); await sleep(4000);
        qc.steps.push(await qcSnap(page, 'miniplayer', `${sc.name}-mini`));
        await page.evaluate(() => document.querySelector('ytd-miniplayer .ytp-miniplayer-expand-watch-page-button, ytd-miniplayer button[aria-label*="Expand" i], .ytp-miniplayer-expand-watch-page-button')?.click());
        await sleep(4500);
        await qcLoadComments(page);
        qc.steps.push(await qcSnap(page, 'miniplayer-expanded', `${sc.name}-expanded`));
      }
      if (sc.perf) {
        // Idle DOM churn: our moves (ytd-comments/#description/#uw-conversation/placeholders), data-uw-* flips, synthetic resizes.
        await page.evaluate(() => {
          const st = window.__qcMut = { moves: 0, uwAttr: 0, resize: 0, records: 0 };
          const ours = (n) => (n.nodeType === 1 && (n.localName === 'ytd-comments' || n.id === 'description' || n.id === 'uw-conversation')) || (n.nodeType === 8 && n.data.startsWith('uw-placeholder'));
          window.__qcMO = new MutationObserver((rs) => { for (const r of rs) { if (r.type === 'attributes') { st.uwAttr++; continue; } st.records++; for (const n of [...r.addedNodes, ...r.removedNodes]) if (ours(n)) st.moves++; } });
          window.__qcMO.observe(document.querySelector('ytd-watch-flexy'), { childList: true, subtree: true });
          window.__qcMO.observe(document.documentElement, { attributes: true, attributeFilter: ['data-uw-active', 'data-uw-mode', 'data-uw-context'] });
          window.addEventListener('resize', () => st.resize++);
        });
        await sleep(8000);
        qc.idle = await page.evaluate(() => ({ ...window.__qcMut }));
        // scroll comments a lot (infinite load inside the column) and measure again
        await page.evaluate(() => { Object.assign(window.__qcMut, { moves: 0, uwAttr: 0, resize: 0, records: 0 }); });
        for (let i = 0; i < 4; i++) { await page.evaluate(() => { const c = document.querySelector('#uw-conversation'); c.scrollTop = c.scrollHeight; }); await sleep(1500); }
        qc.duringScroll = await page.evaluate(() => ({ ...window.__qcMut }));
        await page.evaluate(() => { document.querySelector('#uw-conversation').scrollTop = 0; });
        // description card: expand via native "...more"
        const before = await qcSnap(page, 'desc-before');
        const DESC = '#uw-conversation > #description, #secondary-inner > #description';
        before.descH = await page.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().height ?? null, DESC);
        qc.descExpandClick = await page.evaluate((s) => {
          const d = document.querySelector(s);
          const b = d && d.querySelector('#expand, tp-yt-paper-button#expand, #description-inline-expander #expand');
          if (!b) return 'no-expand-button';
          b.click(); return 'clicked';
        }, DESC);
        await sleep(1500);
        const after = await qcSnap(page, 'desc-expanded', `${sc.name}-desc`);
        after.descH = await page.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().height ?? null, DESC);
        qc.steps.push(before, after);
        // Collapse description back ("Show less") before rapid-toggle so expanded lyrics don't push comments below the fold.
        qc.descCollapseClick = await page.evaluate((s) => {
          const d = document.querySelector(s);
          const b = d && d.querySelector('#collapse, tp-yt-paper-button#collapse, #description-inline-expander #collapse');
          if (!b) return 'no-collapse-button';
          b.click(); return 'clicked';
        }, DESC);
        await sleep(800);
        await page.evaluate(() => { const c = document.querySelector('#uw-conversation'); if (c) c.scrollTop = 0; });
        // rapid settings toggling (showContext off/on x3, enabled off/on) -> final state must be clean
        for (let i = 0; i < 3; i++) { await setSettings({ enabled: true, showContext: false }); await setSettings({ enabled: true, showContext: true }); }
        await setSettings({ enabled: false, showContext: true }); await page.bringToFront(); await sleep(1500);
        const off = await qcSnap(page, 'rapid-off');
        await setSettings({ enabled: true, showContext: true }); await page.bringToFront(); await sleep(2500);
        const on = await qcSnap(page, 'rapid-on', `${sc.name}-rapid-on`);
        qc.steps.push(off, on);
        qc.final = await page.evaluate(() => ({ ...window.__qcMut }));
      }
      if (sc.liveToVod) {
        qc.steps.push(await qcSnap(page, 'live'));
        await page.click('input[name="search_query"]').catch(() => {});
        await page.keyboard.type('rick astley never gonna give you up official');
        await page.keyboard.press('Enter');
        const a = await page.waitForSelector('ytd-video-renderer a#thumbnail[href*="/watch"]', { timeout: 30000 }).catch(() => null);
        await sleep(1500);
        qc.steps.push(await qcSnap(page, 'results'));
        if (a) { await a.click(); await sleep(6000); await qcLoadComments(page); }
        qc.steps.push(await qcSnap(page, 'vod-after-live', `${sc.name}-vod`));
      }
    }

    results[sc.name] = { url: page.url(), metrics: m1, afterScroll: m2, afterExitTheater: m3, switchedOff: mOff, switchedOn: mOn, extErrors: errors, commentMovesToConv: await page.evaluate(() => window.__uwCommentMoves).catch(() => null), extLog, ...(qc ? { qc } : {}) };
    await page.close();
    console.log('done', sc.name, m1.active, m1.mode);
  } catch (e) {
    results[sc.name] = { error: String(e), extErrors: errors };
    console.log('FAIL', sc.name, String(e));
  }
}
await fs.writeFile(path.join(root, 'qa', 'metrics.json'), JSON.stringify(results, null, 2));
await browser.close();
