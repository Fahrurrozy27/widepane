// YouTube Shorts DOM Scout probe for WidePane.
// Captures native YouTube Shorts DOM, geometry, CSS variables, adjacent reel/sequence data,
// comments/description panels, ArrowDown transitions, SPA transitions, dark & light themes,
// at 3440x1300 and 1920x1080.
// Usage: node qa/harness/probe-shorts.mjs

import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const shotDir = path.join(root, 'qa', 'screenshots');
const outJsonPath = path.join(root, 'qa', 'shorts-dom-probe.json');
await fs.mkdir(shotDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function dismissConsent(page) {
  if (/consent\.youtube\.com|consent\.google\.com/.test(page.url())) {
    const btn = await page.$('button[aria-label*="Reject"], form[action*="reject"] button, button[aria-label*="Accept"]');
    if (btn) {
      await btn.click();
      await page.waitForNavigation({ timeout: 15000 }).catch(() => {});
    }
  }
}

const INSPECT_SHORTS_FN = (opts = {}) => {
  const { includeTree = false, includeCssVars = false, treeDepth = 8 } = opts;

  const rect = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {
      x: Math.round(b.x),
      y: Math.round(b.y),
      w: Math.round(b.width),
      h: Math.round(b.height),
      right: Math.round(b.right),
      bottom: Math.round(b.bottom),
    };
  };

  const isVisible = (el) => {
    if (!el) return false;
    const b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return b.width > 0 && b.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0;
  };

  const attrsOf = (el) => {
    if (!el) return null;
    const out = {};
    for (const name of el.getAttributeNames()) {
      out[name] = el.getAttribute(name);
    }
    return out;
  };

  const parentChain = (el, stopTag = 'ytd-app') => {
    const chain = [];
    let cur = el;
    while (cur && cur !== document.documentElement) {
      const id = cur.id ? '#' + cur.id : '';
      const cls = cur.className && typeof cur.className === 'string'
        ? '.' + cur.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.')
        : '';
      chain.push(cur.localName + id + cls);
      if (cur.localName === stopTag) break;
      cur = cur.parentElement;
    }
    return chain.reverse().join(' > ');
  };

  const dumpTree = (el, depth = 0, maxDepth = 7) => {
    if (!el || depth > maxDepth) return '';
    const b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const id = el.id ? '#' + el.id : '';
    const cls = el.className && typeof el.className === 'string'
      ? '.' + el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.')
      : '';
    const flags = [];
    if (el.hidden || cs.display === 'none') flags.push('hidden');
    for (const a of ['is-active', 'is-watch-while-mode', 'target-id', 'visibility', 'aria-label', 'extract-overlay', 'extract-action-bar']) {
      if (el.hasAttribute(a)) {
        const v = el.getAttribute(a);
        flags.push(v ? `${a}="${v.slice(0, 45)}"` : a);
      }
    }
    const flagStr = flags.length ? ' [' + flags.join(' ') + ']' : '';
    let directText = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        const t = n.textContent.trim();
        if (t) directText += (directText ? ' ' : '') + t;
      }
    }
    const textPreview = directText ? ` "${directText.slice(0, 60)}"` : '';
    let out = `${'  '.repeat(depth)}${el.localName}${id}${cls}${flagStr} (${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)})${textPreview}\n`;
    const kids = [...el.children];
    const limit = depth >= 4 ? 18 : 30;
    for (const k of kids.slice(0, limit)) {
      if (k.localName === 'svg' || k.localName === 'style' || k.localName === 'dom-if' || k.localName === 'dom-repeat') {
        const kb = k.getBoundingClientRect();
        out += `${'  '.repeat(depth + 1)}${k.localName}${k.id ? '#' + k.id : ''} (${Math.round(kb.width)}x${Math.round(kb.height)})\n`;
        continue;
      }
      out += dumpTree(k, depth + 1, maxDepth);
    }
    if (kids.length > limit) {
      out += `${'  '.repeat(depth + 1)}... (+${kids.length - limit} more children)\n`;
    }
    return out;
  };

  const inspectReelSlot = (slot, idx) => {
    const reel = slot.localName === 'ytd-reel-video-renderer'
      ? slot
      : slot.querySelector('ytd-reel-video-renderer');

    const imgs = [...slot.querySelectorAll('img')].map((img) => ({
      src: img.getAttribute('src') || img.currentSrc || null,
      alt: img.getAttribute('alt') || null,
      w: Math.round(img.getBoundingClientRect().width),
      h: Math.round(img.getBoundingClientRect().height),
      natW: img.naturalWidth,
      natH: img.naturalHeight,
      chain: parentChain(img, slot.localName),
    }));

    const bgImages = [];
    for (const el of slot.querySelectorAll('[style*="background"], .ytp-cued-thumbnail-overlay-image, .player-thumbnail-container')) {
      const bg = el.style?.backgroundImage || getComputedStyle(el).backgroundImage;
      if (bg && bg !== 'none' && bg.includes('url(')) {
        bgImages.push({
          bg: bg.slice(0, 240),
          rect: rect(el),
          chain: parentChain(el, slot.localName),
        });
      }
    }

    const videos = [...slot.querySelectorAll('video')].map((v) => ({
      src: v.getAttribute('src') || v.currentSrc || null,
      poster: v.getAttribute('poster') || null,
      readyState: v.readyState,
      paused: v.paused,
      videoWidth: v.videoWidth,
      videoHeight: v.videoHeight,
      duration: Number.isFinite(v.duration) ? Math.round(v.duration * 10) / 10 : null,
      rect: rect(v),
      chain: parentChain(v, slot.localName),
    }));

    const links = [...slot.querySelectorAll('a[href]')].slice(0, 20).map((a) => ({
      href: a.getAttribute('href'),
      text: (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80),
      chain: parentChain(a, slot.localName),
    }));

    const titleEl = slot.querySelector('yt-shorts-video-title-view-model, h2.ytShortsVideoTitleViewModelShortsVideoTitle, #reel-title, .ytReelMetapanelViewModelHost h2');
    const channelEl = slot.querySelector('yt-reel-channel-bar-view-model, #channel-name, ytd-channel-name');
    const soundEl = slot.querySelector('yt-reel-sound-metadata-view-model, #pivot-button, reel-sound-metadata-view-model');

    // Inspect Polymer/component data on both slot and reel (read-only)
    const probeData = (el) => {
      if (!el) return null;
      try {
        const d = el.data || el.__data?.data || el.__data || null;
        if (!d || typeof d !== 'object') return null;
        const ep = d.reelWatchEndpoint || d.watchEndpoint || d.command?.reelWatchEndpoint || null;
        const videoId = ep?.videoId || d.videoId || d.reelId || null;
        const thumbs = ep?.thumbnail?.thumbnails || d.thumbnail?.thumbnails || null;
        return {
          topKeys: Object.keys(d).slice(0, 25),
          videoId,
          thumbnailUrls: thumbs ? thumbs.map((t) => t.url) : null,
          hasOverlay: !!d.overlay,
          overlayKeys: d.overlay ? Object.keys(d.overlay).slice(0, 10) : null,
        };
      } catch {
        return { error: true };
      }
    };

    const cs = getComputedStyle(slot);
    return {
      domIndex: idx,
      slotTag: slot.localName,
      slotId: slot.id || null,
      slotClass: typeof slot.className === 'string' ? slot.className : null,
      slotAttrs: attrsOf(slot),
      slotRect: rect(slot),
      slotComputed: {
        display: cs.display,
        position: cs.position,
        width: cs.width,
        height: cs.height,
        scrollSnapAlign: cs.scrollSnapAlign,
        transform: cs.transform,
      },
      hasReelRenderer: !!reel,
      reelId: reel?.id || null,
      reelAttrs: attrsOf(reel),
      reelRect: rect(reel),
      childTags: [...slot.children].map((c) => c.localName + (c.id ? '#' + c.id : '') + (typeof c.className === 'string' && c.className ? '.' + c.className.trim().split(/\s+/).slice(0, 2).join('.') : '')),
      descendantCount: slot.querySelectorAll('*').length,
      titleText: titleEl ? titleEl.innerText.trim().slice(0, 140) : null,
      channelText: channelEl ? channelEl.innerText.trim().replace(/\s+/g, ' ').slice(0, 100) : null,
      soundText: soundEl ? soundEl.innerText.trim().replace(/\s+/g, ' ').slice(0, 100) : null,
      innerTextPreview: (slot.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 240),
      imgs,
      bgImages,
      videos,
      links,
      slotInternalData: probeData(slot),
      reelInternalData: reel && reel !== slot ? probeData(reel) : null,
    };
  };

  const ytdApp = document.querySelector('ytd-app');
  const pageManager = document.querySelector('ytd-page-manager#page-manager');
  const ytdShorts = document.querySelector('ytd-shorts');
  const shortsContainer = ytdShorts?.querySelector('#shorts-container');
  const shortsInner = ytdShorts?.querySelector('#shorts-inner-container');
  const masthead = document.querySelector('ytd-masthead#masthead');
  const appDrawer = document.querySelector('tp-yt-app-drawer#guide');
  const guideRenderer = document.querySelector('ytd-guide-renderer');
  const miniGuide = document.querySelector('ytd-mini-guide-renderer');

  // Inspect ytd-shorts component data for sequence / reel list (read-only!)
  let shortsInternalData = null;
  if (ytdShorts) {
    try {
      const keys = Object.keys(ytdShorts).filter((k) => /reel|short|list|seq|item|video|active|current|index|data|panel|comment/i.test(k));
      const d = ytdShorts.__data || {};
      const dataKeys = Object.keys(d).filter((k) => /reel|short|list|seq|item|video|active|current|index|data|panel|comment/i.test(k));
      let reelListSample = null;
      for (const k of dataKeys) {
        const val = d[k];
        if (Array.isArray(val) && val.length > 0) {
          reelListSample = {
            key: k,
            length: val.length,
            first3: val.slice(0, 3).map((item) => {
              if (!item || typeof item !== 'object') return String(item).slice(0, 60);
              const ep = item.command?.reelWatchEndpoint || item.reelWatchEndpoint || item;
              return {
                keys: Object.keys(item).slice(0, 12),
                videoId: ep?.videoId || item.videoId || null,
                thumb: ep?.thumbnail?.thumbnails?.[0]?.url || null,
              };
            }),
          };
          break;
        }
      }
      shortsInternalData = {
        elKeys: keys.slice(0, 30),
        dataKeys: dataKeys.slice(0, 40),
        activeIndex: d.activeIndex ?? d.currentIndex ?? null,
        reelListSample,
      };
    } catch {
      shortsInternalData = { error: true };
    }
  }

  const pageManagerChildren = pageManager
    ? [...pageManager.children].map((c) => ({
        tag: c.localName,
        id: c.id || null,
        hidden: c.hidden || c.hasAttribute('hidden'),
        rect: rect(c),
        attrs: attrsOf(c),
      }))
    : [];

  const ytdShortsChildren = ytdShorts
    ? [...ytdShorts.children].map((c) => ({
        tag: c.localName,
        id: c.id || null,
        className: typeof c.className === 'string' ? c.className : null,
        hidden: c.hidden || getComputedStyle(c).display === 'none',
        rect: rect(c),
        attrs: attrsOf(c),
        childSummary: [...c.children].slice(0, 10).map((k) => k.localName + (k.id ? '#' + k.id : '') + (typeof k.className === 'string' && k.className ? '.' + k.className.trim().split(/\s+/).slice(0, 2).join('.') : '')),
      }))
    : [];

  // Sequence items inside #shorts-inner-container!
  const sequenceSlots = shortsInner
    ? [...shortsInner.children].filter((c) => !['dom-if', 'dom-repeat', 'style'].includes(c.localName)).map(inspectReelSlot)
    : [];

  // All ytd-reel-video-renderer nodes anywhere
  const allReelRenderers = [...document.querySelectorAll('ytd-reel-video-renderer')].map((r, i) => ({
    idx: i,
    id: r.id || null,
    attrs: attrsOf(r),
    rect: rect(r),
    chain: parentChain(r, 'ytd-shorts'),
  }));

  // Find active reel (either [is-active], or the one visible near viewport center, or first)
  const activeReel =
    document.querySelector('ytd-reel-video-renderer[is-active]') ||
    [...document.querySelectorAll('ytd-reel-video-renderer')].find((r) => {
      const b = r.getBoundingClientRect();
      return b.height > 200 && b.top < innerHeight * 0.7 && b.bottom > innerHeight * 0.3;
    }) ||
    document.querySelector('ytd-reel-video-renderer');

  // Active slot (parent sequence wrapper of activeReel, or activeReel itself)
  const activeSlot = activeReel?.closest('#shorts-inner-container > *') || activeReel;

  // Player chain & overlay & actions (search across activeSlot AND ytdShorts because of `extract-overlay` / `extract-action-bar`!)
  let activeDetail = null;
  if (ytdShorts) {
    const scope = activeSlot || ytdShorts;
    const q = (s, r = scope) => r?.querySelector(s) || ytdShorts.querySelector(s);

    const playerChain = [
      ['activeSlot', activeSlot],
      ['activeReel', activeReel],
      ['#reel-video-renderer', q('#reel-video-renderer')],
      ['.player-container', q('.player-container')],
      ['#player-container', q('#player-container')],
      ['#player', q('#player')],
      ['ytd-player', q('ytd-player')],
      ['#shorts-player', document.querySelector('#shorts-player')],
      ['.html5-video-player', ytdShorts.querySelector('.html5-video-player')],
      ['video', ytdShorts.querySelector('#shorts-player video') || ytdShorts.querySelector('video')],
      ['.player-controls', q('.player-controls')],
      ['#scrubber', q('#scrubber')],
      ['yt-progress-bar', q('yt-progress-bar, yt-player-progress-bar, #progress-bar')],
    ].map(([label, el]) => {
      if (!el) return { label, found: false };
      const cs = getComputedStyle(el);
      return {
        label,
        found: true,
        tag: el.localName,
        id: el.id || null,
        className: typeof el.className === 'string' ? el.className : null,
        rect: rect(el),
        parentChain: parentChain(el, 'ytd-shorts'),
        computed: {
          width: cs.width,
          height: cs.height,
          aspectRatio: cs.aspectRatio,
          borderRadius: cs.borderRadius,
          position: cs.position,
          transform: cs.transform,
          marginLeft: cs.marginLeft,
          marginRight: cs.marginRight,
          left: cs.left,
          right: cs.right,
        },
        inlineStyle: el.getAttribute('style'),
      };
    });

    // Named overlay / metadata / action elements searched across BOTH activeSlot AND entire ytdShorts!
    const namedSelectors = [
      'ytd-reel-player-overlay-renderer',
      'ytd-reel-player-overlay-renderer #overlay',
      'ytd-reel-player-overlay-renderer #metapanel',
      'ytd-reel-player-overlay-renderer #actions',
      'yt-reel-metapanel-view-model',
      'yt-reel-channel-bar-view-model',
      'yt-shorts-video-title-view-model',
      'yt-reel-sound-metadata-view-model',
      'reel-player-header-renderer',
      'yt-subscribe-button-view-model',
      'ytd-subscribe-button-renderer',
      'reel-action-bar-view-model',
      'yt-shorts-suggested-action-view-model',
      'like-button-view-model',
      'dislike-button-view-model',
      '#like-button',
      '#dislike-button',
      '#comments-button',
      '#share-button',
      '#remix-button',
      '#pivot-button',
      '#menu-button',
      '#button-bar',
      '#actions',
      '#metapanel',
      '#overlay',
      '#fullscreen-button-shape',
      'ytd-shorts-player-controls',
    ];
    const namedElements = {};
    for (const sel of namedSelectors) {
      const els = [...ytdShorts.querySelectorAll(sel)];
      if (els.length) {
        const el = els.find(isVisible) || els[0];
        namedElements[sel] = {
          count: els.length,
          tag: el.localName,
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className.slice(0, 120) : null,
          rect: rect(el),
          visible: isVisible(el),
          chain: parentChain(el, 'ytd-shorts'),
          text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 140),
        };
      }
    }

    // All visible buttons inside ytd-shorts (excluding engagement panel comments)
    const buttons = [...ytdShorts.querySelectorAll('button, [role="button"]')]
      .filter((el) => {
        if (el.closest('ytd-engagement-panel-section-list-renderer')) return false;
        const b = el.getBoundingClientRect();
        return b.width > 0 && b.height > 0;
      })
      .map((el) => ({
        tag: el.localName,
        id: el.id || null,
        className: typeof el.className === 'string' ? el.className.trim().slice(0, 90) : null,
        ariaLabel: el.getAttribute('aria-label'),
        title: el.getAttribute('title'),
        text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80),
        rect: rect(el),
        chain: parentChain(el, 'ytd-shorts'),
      }));

    activeDetail = {
      activeSlotId: activeSlot?.id || null,
      activeSlotClass: typeof activeSlot?.className === 'string' ? activeSlot.className : null,
      activeReelId: activeReel?.id || null,
      activeReelAttrs: attrsOf(activeReel),
      activeReelRect: rect(activeReel),
      playerChain,
      namedElements,
      buttons,
      ytdShortsTree: includeTree ? dumpTree(ytdShorts, 0, treeDepth) : undefined,
    };
  }

  // Navigation arrows (up / down)
  const navSelectors = [
    '.navigation-container',
    '#navigation-button-up',
    '#navigation-button-down',
    'ytd-shorts .navigation-button',
  ];
  const navigation = {};
  for (const sel of navSelectors) {
    const el = document.querySelector(sel);
    if (el) {
      const cs = getComputedStyle(el);
      navigation[sel] = {
        tag: el.localName,
        id: el.id || null,
        className: typeof el.className === 'string' ? el.className : null,
        rect: rect(el),
        visible: isVisible(el),
        position: cs.position,
        right: cs.right,
        top: cs.top,
        bottom: cs.bottom,
        chain: parentChain(el, 'ytd-shorts'),
      };
    }
  }

  // Engagement panels & panel containers
  const anchoredPanels = [...document.querySelectorAll('#anchored-panel, #shorts-panel-container, #engagement-panel, #watch-while-engagement-panel, ytd-engagement-panel-section-list-renderer')].map((el) => {
    const cs = getComputedStyle(el);
    return {
      tag: el.localName,
      id: el.id || null,
      targetId: el.getAttribute('target-id'),
      visibility: el.getAttribute('visibility'),
      className: typeof el.className === 'string' ? el.className.slice(0, 100) : null,
      attrs: attrsOf(el),
      rect: rect(el),
      visible: isVisible(el),
      display: cs.display,
      position: cs.position,
      width: cs.width,
      height: cs.height,
      transform: cs.transform,
      chain: parentChain(el, 'ytd-app'),
      childSummary: [...el.children].slice(0, 12).map((c) => c.localName + (c.id ? '#' + c.id : '') + (c.getAttribute('target-id') ? `[target-id=${c.getAttribute('target-id')}]` : '')),
    };
  });

  const engagementPanels = [...document.querySelectorAll('ytd-engagement-panel-section-list-renderer')].map((el) => {
    const cs = getComputedStyle(el);
    const header = el.querySelector('#header, ytd-engagement-panel-title-header-renderer');
    const comments = [...el.querySelectorAll('ytd-comment-thread-renderer')];
    const sampleComments = comments.slice(0, 3).map((t) => ({
      author: t.querySelector('#author-text')?.innerText?.trim() || null,
      text: t.querySelector('#content-text')?.innerText?.trim().replace(/\s+/g, ' ').slice(0, 100) || null,
      linkHref: t.querySelector('#published-time-text a[href], a[href*="lc="]')?.getAttribute('href') || null,
    }));
    const descText = el.querySelector('ytd-video-description-header-renderer, ytd-expandable-video-description-body-renderer, ytd-structured-description-content-renderer, #description, #content')?.innerText?.trim().replace(/\s+/g, ' ').slice(0, 200) || null;
    return {
      targetId: el.getAttribute('target-id'),
      visibility: el.getAttribute('visibility'),
      attrs: attrsOf(el),
      rect: rect(el),
      visible: isVisible(el),
      display: cs.display,
      position: cs.position,
      width: cs.width,
      height: cs.height,
      chain: parentChain(el, 'ytd-app'),
      headerText: header ? header.innerText.trim().replace(/\s+/g, ' ').slice(0, 100) : null,
      commentsCount: comments.length,
      sampleComments,
      descText,
    };
  });

  // Guide / Masthead / App geometry
  const chrome = {
    htmlAttrs: attrsOf(document.documentElement),
    htmlBg: getComputedStyle(document.documentElement).backgroundColor,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    ytdAppAttrs: attrsOf(ytdApp),
    ytdAppRect: rect(ytdApp),
    masthead: masthead ? { rect: rect(masthead), heightCss: getComputedStyle(masthead).height } : null,
    appDrawer: appDrawer ? {
      attrs: attrsOf(appDrawer),
      rect: rect(appDrawer),
      visible: isVisible(appDrawer),
      contentContainerRect: rect(appDrawer.querySelector('#contentContainer')),
    } : null,
    guideRenderer: guideRenderer ? { rect: rect(guideRenderer), visible: isVisible(guideRenderer) } : null,
    miniGuide: miniGuide ? { rect: rect(miniGuide), visible: isVisible(miniGuide) } : null,
  };

  // Harvest CSS custom properties
  let cssVars = null;
  if (includeCssVars) {
    const shortsPropNames = new Set();
    const layoutPropNames = new Set([
      '--ytd-masthead-height',
      '--ytd-toolbar-height',
      '--ytd-mini-guide-width',
      '--app-drawer-width',
      '--ytd-persistent-guide-width',
      '--ytd-watch-flexy-masthead-height',
    ]);
    const themePropNames = new Set([
      '--yt-spec-base-background',
      '--yt-spec-raised-background',
      '--yt-spec-menu-background',
      '--yt-spec-inverted-background',
      '--yt-spec-additive-background',
      '--yt-spec-outline',
      '--yt-spec-10-percent-layer',
      '--yt-spec-text-primary',
      '--yt-spec-text-secondary',
      '--yt-spec-text-disabled',
      '--yt-spec-call-to-action',
      '--yt-spec-brand-background-primary',
      '--yt-spec-brand-background-secondary',
      '--yt-spec-general-background-a',
      '--yt-spec-general-background-b',
      '--yt-spec-badge-chip-background',
      '--yt-spec-button-chip-background-hover',
      '--yt-spec-static-overlay-background-heavy',
      '--yt-spec-static-overlay-background-medium',
      '--yt-spec-static-overlay-text-primary',
      '--yt-sys-color-base-background',
      '--yt-sys-color-raised-background',
      '--yt-sys-color-text-primary',
      '--yt-sys-color-text-secondary',
    ]);

    const scanStyleText = (text) => {
      if (!text) return;
      const matches = text.match(/--(?:ytd-shorts|ytd-reel|yt-shorts|yt-reel|shorts|reel)[a-zA-Z0-9_-]*/g);
      if (matches) for (const m of matches) shortsPropNames.add(m);
      const sysMatches = text.match(/--yt-sys-color-[a-zA-Z0-9_-]*/g);
      if (sysMatches) for (const m of sysMatches.slice(0, 40)) themePropNames.add(m);
    };

    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) {
          scanStyleText(rule.cssText);
        }
      } catch {
        // cross-origin
      }
    }
    for (const el of [document.documentElement, ytdApp, ytdShorts, shortsContainer, shortsInner, activeSlot, activeReel]) {
      if (el) scanStyleText(el.getAttribute('style') || '');
    }

    const readProps = (el, names) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      const res = {};
      for (const n of [...names].sort()) {
        const v = cs.getPropertyValue(n).trim();
        if (v) res[n] = v;
      }
      return res;
    };

    cssVars = {
      discoveredShortsVarCount: shortsPropNames.size,
      inlineStyles: {
        html: document.documentElement.getAttribute('style'),
        ytdApp: ytdApp?.getAttribute('style') || null,
        ytdShorts: ytdShorts?.getAttribute('style') || null,
        shortsContainer: shortsContainer?.getAttribute('style') || null,
        shortsInner: shortsInner?.getAttribute('style') || null,
        activeSlot: activeSlot?.getAttribute('style') || null,
        activeReel: activeReel?.getAttribute('style') || null,
      },
      onHtml: {
        layout: readProps(document.documentElement, layoutPropNames),
        theme: readProps(document.documentElement, themePropNames),
        shorts: readProps(document.documentElement, shortsPropNames),
      },
      onYtdApp: {
        layout: readProps(ytdApp, layoutPropNames),
        shorts: readProps(ytdApp, shortsPropNames),
      },
      onYtdShorts: {
        layout: readProps(ytdShorts, layoutPropNames),
        theme: readProps(ytdShorts, themePropNames),
        shorts: readProps(ytdShorts, shortsPropNames),
      },
      onActiveSlot: {
        shorts: readProps(activeSlot, shortsPropNames),
      },
      onActiveReel: {
        shorts: readProps(activeReel, shortsPropNames),
      },
    };
  }

  return {
    url: location.href,
    pathname: location.pathname,
    viewport: { w: innerWidth, h: innerHeight },
    docScroll: {
      scrollWidth: document.scrollingElement?.scrollWidth,
      scrollHeight: document.scrollingElement?.scrollHeight,
    },
    chrome,
    pageManagerChildren,
    ytdShorts: ytdShorts ? {
      attrs: attrsOf(ytdShorts),
      rect: rect(ytdShorts),
      computed: (() => {
        const cs = getComputedStyle(ytdShorts);
        return {
          display: cs.display,
          position: cs.position,
          width: cs.width,
          height: cs.height,
          overflow: cs.overflow,
          marginLeft: cs.marginLeft,
          paddingLeft: cs.paddingLeft,
          backgroundColor: cs.backgroundColor,
        };
      })(),
      children: ytdShortsChildren,
      internalData: shortsInternalData,
    } : null,
    shortsContainer: shortsContainer ? {
      attrs: attrsOf(shortsContainer),
      rect: rect(shortsContainer),
      scrollTop: shortsContainer.scrollTop,
      scrollHeight: shortsContainer.scrollHeight,
      clientHeight: shortsContainer.clientHeight,
      computed: (() => {
        const cs = getComputedStyle(shortsContainer);
        return {
          display: cs.display,
          flexDirection: cs.flexDirection,
          alignItems: cs.alignItems,
          justifyContent: cs.justifyContent,
          overflowY: cs.overflowY,
          scrollSnapType: cs.scrollSnapType,
          width: cs.width,
          height: cs.height,
          paddingTop: cs.paddingTop,
        };
      })(),
    } : null,
    shortsInner: shortsInner ? {
      attrs: attrsOf(shortsInner),
      rect: rect(shortsInner),
      childCount: shortsInner.children.length,
      computed: (() => {
        const cs = getComputedStyle(shortsInner);
        return {
          display: cs.display,
          flexDirection: cs.flexDirection,
          alignItems: cs.alignItems,
          justifyContent: cs.justifyContent,
          width: cs.width,
          height: cs.height,
          margin: `${cs.marginTop} ${cs.marginRight} ${cs.marginBottom} ${cs.marginLeft}`,
        };
      })(),
    } : null,
    sequenceSlotCount: sequenceSlots.length,
    sequenceSlots,
    allReelRenderers,
    activeDetail,
    navigation,
    anchoredPanels,
    engagementPanels,
    cssVars,
  };
};

async function installEventSpy(page) {
  await page.evaluate(() => {
    window.__shortsEvents = [];
    const t0 = performance.now();
    const push = (type, detail = {}) => {
      window.__shortsEvents.push({
        t: Math.round(performance.now() - t0),
        type,
        url: location.pathname + location.search,
        ...detail,
      });
    };

    const events = [
      'yt-navigate-start',
      'yt-navigate-finish',
      'yt-navigate-cache',
      'yt-page-data-updated',
      'yt-page-data-fetched',
      'yt-page-type-changed',
      'yt-reel-change',
      'yt-reel-watch-endpoint-changed',
      'yt-shorts-active-video-changed',
      'yt-engagement-panel-visibility-changed',
      'yt-shorts-panel-opened',
      'yt-shorts-panel-closed',
      'popstate',
    ];
    for (const ev of events) {
      window.addEventListener(ev, (e) => {
        push(ev, { target: e.target?.localName || 'window' });
      }, true);
    }

    if (!window.__historyPatched) {
      window.__historyPatched = true;
      const origPush = history.pushState.bind(history);
      const origReplace = history.replaceState.bind(history);
      history.pushState = function (...args) {
        const res = origPush(...args);
        push('history.pushState', { argUrl: String(args[2] || '') });
        return res;
      };
      history.replaceState = function (...args) {
        const res = origReplace(...args);
        push('history.replaceState', { argUrl: String(args[2] || '') });
        return res;
      };
    }

    const shorts = document.querySelector('ytd-shorts');
    if (shorts) {
      window.__shortsAttrObserver?.disconnect();
      window.__shortsAttrObserver = new MutationObserver((recs) => {
        for (const r of recs) {
          if (r.type === 'attributes') {
            push('ytd-shorts:attr', {
              attr: r.attributeName,
              val: shorts.getAttribute(r.attributeName),
            });
          }
        }
      });
      window.__shortsAttrObserver.observe(shorts, { attributes: true });

      window.__reelAttrObserver?.disconnect();
      window.__reelAttrObserver = new MutationObserver((recs) => {
        for (const r of recs) {
          if (r.type === 'attributes' && (r.target.localName === 'ytd-reel-video-renderer' || r.target.classList?.contains('reel-video-in-sequence-new') || r.target.localName === 'ytd-engagement-panel-section-list-renderer')) {
            push(`${r.target.localName}:attr`, {
              id: r.target.id || null,
              targetId: r.target.getAttribute('target-id'),
              attr: r.attributeName,
              val: r.target.getAttribute(r.attributeName),
            });
          }
        }
      });
      window.__reelAttrObserver.observe(shorts, {
        attributes: true,
        subtree: true,
        attributeFilter: ['is-active', 'is-watch-while-mode', 'is-anchored-panel-shown', 'comments-panel-open', 'visibility', 'active', 'hidden'],
      });
    }
  });
}

async function getAndClearEvents(page) {
  return page.evaluate(() => {
    const out = [...(window.__shortsEvents || [])];
    window.__shortsEvents = [];
    return out;
  });
}

async function clickCommentButton(page) {
  return page.evaluate(() => {
    const root = document.querySelector('ytd-shorts') || document;
    const candidates = [
      ...root.querySelectorAll('#comments-button button, #comments-button [role="button"], button[aria-label*="comment" i], button[aria-label*="Comment" i], [aria-label*="View" i][aria-label*="comment" i]'),
    ].filter((el) => {
      if (el.closest('ytd-engagement-panel-section-list-renderer')) return false;
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight;
    });
    if (!candidates.length) return { clicked: false, reason: 'no visible comment button found' };
    const btn = candidates[0];
    btn.click();
    return {
      clicked: true,
      tag: btn.localName,
      ariaLabel: btn.getAttribute('aria-label'),
      text: (btn.innerText || '').trim(),
      rect: (() => { const b = btn.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; })(),
    };
  });
}

async function openDescriptionViaMenu(page) {
  const menuClick = await page.evaluate(() => {
    const root = document.querySelector('ytd-shorts') || document;
    const candidates = [
      ...root.querySelectorAll('#menu-button button, button[aria-label*="More actions" i], button[aria-label*="Action menu" i], button[aria-label*="More" i]'),
    ].filter((el) => {
      if (el.closest('ytd-engagement-panel-section-list-renderer')) return false;
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight;
    });
    if (!candidates.length) return { clicked: false, reason: 'no menu button' };
    const btn = candidates[0];
    btn.click();
    return {
      clicked: true,
      ariaLabel: btn.getAttribute('aria-label'),
      id: btn.id || btn.parentElement?.id || null,
      rect: (() => { const b = btn.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; })(),
    };
  });
  if (!menuClick.clicked) return { menuClick, menuItems: [], descClick: null };
  await sleep(1500);

  const menuRes = await page.evaluate(() => {
    const itemEls = [
      ...document.querySelectorAll('tp-yt-iron-dropdown yt-list-item-view-model, tp-yt-iron-dropdown ytd-menu-service-item-renderer, tp-yt-iron-dropdown tp-yt-paper-item, ytd-popup-container yt-list-item-view-model, ytd-popup-container ytd-menu-service-item-renderer, ytd-popup-container [role="menuitem"]'),
    ].filter((el) => {
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    });
    const items = itemEls.map((el) => ({
      tag: el.localName,
      text: (el.innerText || '').trim().replace(/\s+/g, ' '),
      ariaLabel: el.getAttribute('aria-label'),
    }));
    const descEl = itemEls.find((el) => /description/i.test((el.innerText || '') + ' ' + (el.getAttribute('aria-label') || '')));
    let descClick = null;
    if (descEl) {
      descEl.click();
      descClick = { clicked: true, text: (descEl.innerText || '').trim() };
    } else {
      descClick = { clicked: false, reason: 'Description menu item not found' };
    }
    return { items, descClick };
  });
  return { menuClick, ...menuRes };
}

async function openShortsPage(browser, { width, height, dark = true, url = 'https://www.youtube.com/shorts' }) {
  const page = await browser.newPage();
  const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
  await page.setUserAgent(ua);
  // PREF cookie: f6=400 dark; hl=en (+ prefers-color-scheme: light) for light
  await page.setCookie({
    name: 'PREF',
    value: dark ? 'f6=400&hl=en' : 'f6=80000&hl=en',
    domain: '.youtube.com',
    path: '/',
  });
  await page.setViewport({ width, height });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await dismissConsent(page);
  await page.waitForSelector('ytd-shorts', { timeout: 30000 });
  await page.waitForSelector('ytd-shorts video, ytd-reel-video-renderer', { timeout: 30000 });
  await sleep(6000);
  return page;
}

const report = {
  timestamp: new Date().toISOString(),
  passes: {},
};

const browser = await puppeteer.launch({
  headless: true,
  pipe: true,
  args: ['--lang=en-US', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
});

try {
  // =========================================================================
  // PASS 1: 3440x1300 Dark Mode — Default, Comments, ArrowDown x2, Description
  // =========================================================================
  console.log('[Pass 1] Opening /shorts at 3440x1300 (dark)...');
  const page = await openShortsPage(browser, { width: 3440, height: 1300, dark: true });
  const initialUrl = page.url();
  console.log('  Redirected to:', initialUrl);

  await page.screenshot({ path: path.join(shotDir, 'baseline-native-shorts-3440.png') });
  console.log('  Saved baseline-native-shorts-3440.png');

  const darkDefault = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: true, includeCssVars: true, treeDepth: 8 });
  report.passes.dark3440_default = darkDefault;
  console.log(`  Sequence slots: ${darkDefault.sequenceSlotCount}, ytd-reel-video-renderer count: ${darkDefault.allReelRenderers.length}, panels: ${darkDefault.engagementPanels.length}`);

  await installEventSpy(page);

  console.log('[Pass 1b] Clicking native Comments button...');
  const commentClickRes = await clickCommentButton(page);
  console.log('  Comment click:', JSON.stringify(commentClickRes));
  await sleep(4500);

  await page.screenshot({ path: path.join(shotDir, 'baseline-native-shorts-3440-comments.png') });
  console.log('  Saved baseline-native-shorts-3440-comments.png');

  const eventsOnOpenComments = await getAndClearEvents(page);
  const darkComments = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: true });
  report.passes.dark3440_comments = {
    clickResult: commentClickRes,
    events: eventsOnOpenComments,
    snapshot: darkComments,
  };
  console.log('  Panels after clicking comments:', JSON.stringify(darkComments.engagementPanels.map((p) => ({ targetId: p.targetId, vis: p.visibility, rect: p.rect, count: p.commentsCount }))));

  // Press ArrowDown WHILE comments are open -> Short #2
  console.log('[Pass 1c] Pressing ArrowDown while comments are open (Short #1 -> #2)...');
  await page.evaluate(() => {
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) document.activeElement.blur();
  });
  await page.keyboard.press('ArrowDown');
  await sleep(4500);

  const eventsArrowDown1 = await getAndClearEvents(page);
  const afterArrowDown1 = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark3440_arrowDown1_withComments = {
    events: eventsArrowDown1,
    snapshot: afterArrowDown1,
  };
  console.log(`  After ArrowDown #1: url=${afterArrowDown1.pathname}, slots=${afterArrowDown1.sequenceSlotCount}, slotIds=${afterArrowDown1.sequenceSlots.map((s) => s.slotId).join(',')}`);
  console.log('  Panels after ArrowDown #1:', JSON.stringify(afterArrowDown1.engagementPanels.map((p) => ({ targetId: p.targetId, vis: p.visibility, rect: p.rect, count: p.commentsCount, first: p.sampleComments[0]?.text }))));

  // Press ArrowDown a SECOND time -> Short #3
  console.log('[Pass 1d] Pressing ArrowDown again (Short #2 -> #3)...');
  await page.keyboard.press('ArrowDown');
  await sleep(4500);

  const eventsArrowDown2 = await getAndClearEvents(page);
  const afterArrowDown2 = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark3440_arrowDown2 = {
    events: eventsArrowDown2,
    snapshot: afterArrowDown2,
  };
  console.log(`  After ArrowDown #2: url=${afterArrowDown2.pathname}, slots=${afterArrowDown2.sequenceSlotCount}, slotIds=${afterArrowDown2.sequenceSlots.map((s) => s.slotId).join(',')}`);

  // Press ArrowDown a THIRD time -> Short #4 (check DOM windowing / pruning of old slots!)
  console.log('[Pass 1d2] Pressing ArrowDown a 3rd time (Short #3 -> #4)...');
  await page.keyboard.press('ArrowDown');
  await sleep(4000);
  const eventsArrowDown3 = await getAndClearEvents(page);
  const afterArrowDown3 = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark3440_arrowDown3 = {
    events: eventsArrowDown3,
    snapshot: afterArrowDown3,
  };
  console.log(`  After ArrowDown #3: url=${afterArrowDown3.pathname}, slots=${afterArrowDown3.sequenceSlotCount}, slotIds=${afterArrowDown3.sequenceSlots.map((s) => s.slotId).join(',')}`);

  // Test Description panel via More (...) menu
  console.log('[Pass 1e] Opening Description via More (...) menu...');
  const descOpenRes = await openDescriptionViaMenu(page);
  console.log('  Menu & Description click:', JSON.stringify(descOpenRes));
  await sleep(3500);

  const eventsDesc = await getAndClearEvents(page);
  const afterDesc = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark3440_description = {
    openResult: descOpenRes,
    events: eventsDesc,
    snapshot: afterDesc,
  };
  console.log('  Panels after opening Description:', JSON.stringify(afterDesc.engagementPanels.map((p) => ({ targetId: p.targetId, vis: p.visibility, rect: p.rect, count: p.commentsCount, desc: p.descText?.slice(0, 60) }))));

  // Click Comments while Description is open
  console.log('[Pass 1f] Clicking Comments while Description is open...');
  const commentWhileDesc = await clickCommentButton(page);
  await sleep(3500);
  const eventsCommentWhileDesc = await getAndClearEvents(page);
  const afterCommentWhileDesc = await page.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark3440_commentWhileDesc = {
    clickResult: commentWhileDesc,
    events: eventsCommentWhileDesc,
    snapshot: afterCommentWhileDesc,
  };
  console.log('  Panels after clicking Comments while Description open:', JSON.stringify(afterCommentWhileDesc.engagementPanels.map((p) => ({ targetId: p.targetId, vis: p.visibility, rect: p.rect, count: p.commentsCount }))));

  await page.close();

  // =========================================================================
  // PASS 2: 3440x1300 Light Mode
  // =========================================================================
  console.log('[Pass 2] Opening same Short at 3440x1300 (light)...');
  const lightPage = await openShortsPage(browser, { width: 3440, height: 1300, dark: false, url: initialUrl });
  await lightPage.screenshot({ path: path.join(shotDir, 'baseline-native-shorts-3440-light.png') });
  console.log('  Saved baseline-native-shorts-3440-light.png');
  const lightSnap = await lightPage.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: true });
  report.passes.light3440_default = lightSnap;
  console.log('  Light html dark attr?', 'dark' in (lightSnap.chrome.htmlAttrs || {}), 'ytd-shorts is-dark?', 'is-dark' in (lightSnap.ytdShorts?.attrs || {}), 'htmlBg=', lightSnap.chrome.htmlBg);
  await lightPage.close();

  // =========================================================================
  // PASS 3: 1920x1080 Dark Mode — Default + Comments
  // =========================================================================
  console.log('[Pass 3] Opening same Short at 1920x1080 (dark)...');
  const hdPage = await openShortsPage(browser, { width: 1920, height: 1080, dark: true, url: initialUrl });
  const hdDefault = await hdPage.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: true });
  const hdCommentClick = await clickCommentButton(hdPage);
  await sleep(4000);
  const hdComments = await hdPage.evaluate(INSPECT_SHORTS_FN, { includeTree: false, includeCssVars: false });
  report.passes.dark1920_default = hdDefault;
  report.passes.dark1920_comments = { clickResult: hdCommentClick, snapshot: hdComments };
  console.log('  1920x1080 player rect (default):', JSON.stringify(hdDefault.activeDetail?.playerChain?.find((p) => p.label === '#shorts-player')?.rect));
  console.log('  1920x1080 player rect (comments):', JSON.stringify(hdComments.activeDetail?.playerChain?.find((p) => p.label === '#shorts-player')?.rect));
  await hdPage.close();

  // =========================================================================
  // PASS 4: SPA transitions (/watch -> /shorts -> /watch -> /shorts)
  // =========================================================================
  console.log('[Pass 4] Probing SPA transitions (/watch -> Shorts via Guide -> back to /watch -> forward to /shorts)...');
  const spaPage = await browser.newPage();
  const ua = (await browser.userAgent()).replace('HeadlessChrome', 'Chrome');
  await spaPage.setUserAgent(ua);
  await spaPage.setCookie({ name: 'PREF', value: 'f6=400&hl=en', domain: '.youtube.com', path: '/' });
  await spaPage.setViewport({ width: 3440, height: 1300 });
  await spaPage.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await spaPage.goto('https://www.youtube.com/watch?v=dQw4w9WgXcQ', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await dismissConsent(spaPage);
  await spaPage.waitForSelector('ytd-watch-flexy', { timeout: 30000 });
  await sleep(4000);

  await installEventSpy(spaPage);

  const clickShortsGuide = await spaPage.evaluate(async () => {
    const findShortsEntry = () => {
      const entries = [...document.querySelectorAll('ytd-guide-entry-renderer a, ytd-mini-guide-entry-renderer a')];
      return entries.find((a) => /shorts/i.test((a.getAttribute('title') || '') + ' ' + (a.innerText || '')) || a.getAttribute('href') === '/shorts');
    };
    let link = findShortsEntry();
    if (!link || link.getBoundingClientRect().width === 0) {
      const guideBtn = document.querySelector('#guide-button button, yt-icon-button#guide-button');
      if (guideBtn) guideBtn.click();
      await new Promise((r) => setTimeout(r, 1200));
      link = findShortsEntry();
    }
    if (!link) return { clicked: false, reason: 'no Shorts guide entry' };
    link.click();
    return { clicked: true, title: link.getAttribute('title'), text: link.innerText.trim() };
  });
  console.log('  Guide Shorts click:', JSON.stringify(clickShortsGuide));
  await spaPage.waitForSelector('ytd-shorts:not([hidden])', { timeout: 20000 }).catch(() => {});
  await sleep(5000);
  const spaToShortsEvents = await getAndClearEvents(spaPage);
  const spaOnShorts = await spaPage.evaluate(() => ({
    url: location.href,
    pathname: location.pathname,
    pageManagerChildren: [...(document.querySelector('ytd-page-manager')?.children || [])].map((c) => ({
      tag: c.localName,
      hidden: c.hidden || c.hasAttribute('hidden'),
      display: getComputedStyle(c).display,
    })),
    ytdShortsAttrs: document.querySelector('ytd-shorts')?.getAttributeNames() || null,
    ytdWatchFlexyHidden: document.querySelector('ytd-watch-flexy')?.hasAttribute('hidden') ?? null,
    slotCount: document.querySelectorAll('#shorts-inner-container > *').length,
  }));

  await spaPage.evaluate(() => history.back());
  await sleep(4500);
  const spaBackToWatchEvents = await getAndClearEvents(spaPage);
  const spaBackOnWatch = await spaPage.evaluate(() => ({
    url: location.href,
    pathname: location.pathname,
    pageManagerChildren: [...(document.querySelector('ytd-page-manager')?.children || [])].map((c) => ({
      tag: c.localName,
      hidden: c.hidden || c.hasAttribute('hidden'),
      display: getComputedStyle(c).display,
    })),
    ytdShortsHidden: document.querySelector('ytd-shorts')?.hasAttribute('hidden') ?? null,
    ytdWatchFlexyHidden: document.querySelector('ytd-watch-flexy')?.hasAttribute('hidden') ?? null,
    ytdShortsReelCount: document.querySelectorAll('ytd-reel-video-renderer').length,
  }));

  await spaPage.evaluate(() => history.forward());
  await sleep(4500);
  const spaForwardToShortsEvents = await getAndClearEvents(spaPage);
  const spaForwardOnShorts = await spaPage.evaluate(() => ({
    url: location.href,
    pathname: location.pathname,
    pageManagerChildren: [...(document.querySelector('ytd-page-manager')?.children || [])].map((c) => ({
      tag: c.localName,
      hidden: c.hidden || c.hasAttribute('hidden'),
      display: getComputedStyle(c).display,
    })),
    ytdShortsHidden: document.querySelector('ytd-shorts')?.hasAttribute('hidden') ?? null,
    ytdWatchFlexyHidden: document.querySelector('ytd-watch-flexy')?.hasAttribute('hidden') ?? null,
    slotCount: document.querySelectorAll('#shorts-inner-container > *').length,
  }));

  report.passes.spaTransitions = {
    clickShortsGuide,
    watchToShorts: { events: spaToShortsEvents, state: spaOnShorts },
    shortsBackToWatch: { events: spaBackToWatchEvents, state: spaBackOnWatch },
    watchForwardToShorts: { events: spaForwardToShortsEvents, state: spaForwardOnShorts },
  };
  await spaPage.close();

  await fs.writeFile(outJsonPath, JSON.stringify(report, null, 2), 'utf8');
  console.log('Wrote full probe report to:', outJsonPath);
} finally {
  await browser.close();
}
