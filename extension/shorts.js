// WidePane Shorts Studio (v1.2) - 3-column ultrawide layout for YouTube Shorts (/shorts/*).
// CSS (shorts.css) is the Golden Triptych layout engine. This script:
//   1) gates activation and sets html[data-uw-shorts-active|variant|panel],
//   2) never reparents any YouTube Shorts node; injects one clean <aside id="uw-shorts-left">,
//   3) syncs Story Card (creator, subscribe proxy, full title, factoids, scrollable description)
//      and Live Reel Filmstrip (Variant A Polymer Sequence + Variant B COW Carousel),
//   4) auto-opens comments once per Shorts session while respecting manual close (X),
//   5) syncs --uw-s-canvas-w / --uw-s-col-top via ResizeObserver and runs geometry safety check.
// Security: zero innerHTML anywhere — all injected DOM uses createElement/textContent + URL whitelist.
(() => {
  'use strict';

  const TAG = '[WidePane]';
  const MQ = '(min-width: 2300px) and (min-aspect-ratio: 2/1)';
  const DEFAULTS = { enabled: true, enableShorts: true };
  const MAX_CACHE = 30;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const SEL = {
    shorts: 'ytd-shorts',
    reel: 'ytd-reel-video-renderer-cow, ytd-reel-video-renderer',
    metapanel: 'yt-reel-metapanel-view-model',
    anchoredPanel: '#anchored-panel',
    expandedPanel: '#anchored-panel > ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]',
    descPanel: '#anchored-panel ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]',
    commentsPanel: '#anchored-panel ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]',
    navUpBtn: '#navigation-button-up button',
    navDownBtn: '#navigation-button-down button',
    playerBox: '#player-container',
    seqSlots: '#shorts-inner-container > .reel-video-in-sequence-new',
    carouselThumbs: 'ytd-shorts-carousel .ytdShortsCarouselThumbnail, .ytdShortsCarouselSlide .ytdShortsCarouselThumbnail',
  };

  const root = document.documentElement;
  const mql = window.matchMedia(MQ);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const settings = { ...DEFAULTS };

  // Session trail cache: videoId -> { title, channel, thumbUrl }
  const sessionCache = new Map();
  const warned = new Set();

  let shortsEl = null;
  let active = false;
  let currentVariant = 'a';
  let lastReason = 'not-shorts';
  let lastVideoId = null;
  let geomLatch = null;

  // Comments auto-open session state (resets when leaving /shorts completely)
  let userClosedComments = false;
  let autoOpenTimer = 0;
  let autoOpenAttempts = 0;
  let autoOpenForVideo = null;
  let isProgrammaticCommentClick = false;
  let navTransitionUntil = 0;
  let isNavigating = false;
  let wasOnShorts = false;

  // Injected UI references (never reparented from YouTube)
  let leftAside = null;
  let rightEmptyAside = null;
  let rightReopenAside = null;
  let ui = null;

  // Scoped observers & scheduling
  let evalRaf = 0;
  let syncTimer = 0;
  let geomRaf = 0;
  let geomRetryTimer = 0;
  let geomFailCount = 0;
  let bootObserver = null;
  let shortsAttrObserver = null;
  let panelObserver = null;
  let descObserver = null;
  let metaObserver = null;
  let carouselObserver = null;
  let resizeObserver = null;
  let observedPlayer = null;
  let observedAnchored = null;
  let observedPanelChildren = new WeakSet();
  let observedDescPanel = null;
  let observedReel = null;
  let observedMetaRoot = null;
  let observedActionBar = null;
  let observedCarousel = null;
  let docClickBound = false;

  // Signature caches to avoid redundant DOM rebuilds
  let lastStorySig = '';
  let lastFilmstripSig = '';

  const t = (key, fallback) => {
    try {
      return globalThis.chrome?.i18n?.getMessage?.(key) || fallback;
    } catch {
      return fallback;
    }
  };

  const warnOnce = (key, msg) => {
    if (warned.has(key)) return;
    warned.add(key);
    console.warn(TAG, msg);
  };

  const setAttr = (el, name, value) => {
    if (value == null) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
    } else if (el.getAttribute(name) !== value) {
      el.setAttribute(name, value);
    }
  };

  const publishStatus = (isActive, reason) => {
    globalThis.__uwShortsStatus = { active: isActive, reason: isActive ? '' : reason };
  };

  const isShortsPath = (p = location.pathname) => p === '/shorts' || p.startsWith('/shorts/');
  const urlVideoId = () => {
    const m = location.pathname.match(/^\/shorts\/([\w-]+)/);
    return m ? m[1] : null;
  };

  const safeHref = (raw) => {
    if (typeof raw !== 'string') return null;
    const s = raw.trim();
    if (!s) return null;
    if (s.startsWith('/') && !s.startsWith('//')) return s;
    try {
      const u = new URL(s);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch {
      return null;
    }
    return null;
  };

  const setStyleProp = (el, prop, value) => {
    if (el.style.getPropertyValue(prop) !== value) {
      el.style.setProperty(prop, value);
    }
  };

  const safeImageUrl = (raw) => {
    const href = safeHref(raw);
    if (!href || !href.startsWith('https://')) return null;
    return href;
  };

  const cacheSet = (videoId, patch) => {
    if (!videoId) return;
    const prev = sessionCache.get(videoId) || {};
    const merged = {
      title: patch.title || prev.title || '',
      channel: patch.channel || prev.channel || '',
      thumbUrl: patch.thumbUrl || prev.thumbUrl || '',
    };
    sessionCache.delete(videoId);
    sessionCache.set(videoId, merged);
    while (sessionCache.size > MAX_CACHE) {
      const oldest = sessionCache.keys().next().value;
      sessionCache.delete(oldest);
    }
  };

  // ---------- Variant & active element helpers ----------
  // Variant B = COW Carousel (ytd-shorts-carousel / [cow-carousel]); Variant A = Polymer Sequence.
  // Note: YouTube can serve ytd-reel-video-renderer-cow inside Polymer Sequence (without cow-carousel),
  // so variant detection strictly tracks the carousel container while reel selectors always support both.
  function detectVariant(s) {
    if (s.hasAttribute('cow-carousel') || s.querySelector('ytd-shorts-carousel')) {
      return 'b';
    }
    return 'a';
  }

  function getActiveReel(s) {
    const reels = [...s.querySelectorAll(SEL.reel)];
    if (reels.length <= 1) return reels[0] || null;
    const midY = window.innerHeight / 2;
    return reels.find((r) => {
      const b = r.getBoundingClientRect();
      return b.height > 100 && b.top <= midY && b.bottom >= midY;
    }) || reels[0];
  }

  function isAdShort(s, reel) {
    if (reel?.hasAttribute('is-ads-overlay')) return true;
    const adsOverlay = s.querySelector('#ads-overlay');
    if (adsOverlay && adsOverlay.childElementCount > 0) {
      const r = adsOverlay.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && adsOverlay.querySelector('ytd-ad-player-overlay-renderer, [class*="ad" i]')) {
        return true;
      }
    }
    return Boolean(s.querySelector('[is-ads-overlay]'));
  }

  function findCommentsButton(s, reel) {
    const scope = reel || s;
    const bar = scope.querySelector('reel-action-bar-view-model');
    if (!bar) return null;
    const direct = bar.querySelector(
      '#comments-button button, button[aria-label*="comment" i], button[aria-label*="komentar" i]'
    );
    if (direct) return direct;
    // Locale-independent structural match ONLY for a button-view-model positioned
    // strictly between like-button-view-model and toggle-button-view-model (Save).
    // Never blindly clicks index 1 (which is Save/Share on Made-for-Kids Shorts!).
    const children = [...bar.children];
    const likeIdx = children.findIndex((c) => c.localName === 'like-button-view-model');
    const saveIdx = children.findIndex((c) => c.localName === 'toggle-button-view-model');
    if (likeIdx >= 0 && saveIdx > likeIdx + 1) {
      for (let i = likeIdx + 1; i < saveIdx; i++) {
        const child = children[i];
        if (child.localName !== 'button-view-model') continue;
        const btn = child.querySelector('button');
        if (!btn) continue;
        const aria = btn.getAttribute('aria-label') || '';
        if (/like|suka|save|simpan|share|bagikan|remix/i.test(aria)) continue;
        return btn;
      }
    }
    return null;
  }

  function isCommentsDisabled(s, reel) {
    if (!reel || isAdShort(s, reel)) return false;
    const btn = findCommentsButton(s, reel);
    if (btn) {
      return btn.disabled || btn.getAttribute('aria-disabled') === 'true';
    }
    // Check if comments panel itself reports comments are turned off
    const cPanel = s.querySelector(SEL.commentsPanel);
    if (cPanel) {
      const msgEl = cPanel.querySelector('ytd-message-renderer');
      if (msgEl && !cPanel.querySelector('ytd-comment-thread-renderer')) {
        const txt = (msgEl.textContent || '').trim();
        if (/turned off|disabled|dinonaktifkan|dimatikan/i.test(txt)) return true;
      }
    }
    // Made-for-Kids / comments-off Shorts: action bar is rendered (>= 2 buttons such as Like & Share/Save)
    // yet YouTube omitted the Comments button entirely.
    const bar = reel.querySelector('reel-action-bar-view-model');
    if (bar && bar.querySelectorAll('button').length >= 2) {
      return true;
    }
    return false;
  }

  function isAnyPanelExpanded(s) {
    return Boolean(s.querySelector(SEL.expandedPanel));
  }

  // ---------- Gate ----------
  function gateReason(s) {
    if (!settings.enabled) return 'disabled';
    if (!settings.enableShorts) return 'shorts-disabled';
    if (!isShortsPath()) return 'not-shorts';
    if (!mql.matches) return 'viewport';
    if (document.fullscreenElement) return 'fullscreen';
    if (!s) return 'no-shorts';
    if (s.hasAttribute('hidden')) return 'hidden';
    const vid = urlVideoId() || '';
    if (geomLatch !== null && geomLatch === vid) return 'geometry';
    return '';
  }

  // ---------- SVG icon factory (no innerHTML) ----------
  function makeSvgIcon(pathD, size = 18) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'currentColor');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', pathD);
    svg.appendChild(p);
    return svg;
  }

  // ---------- Build Left Studio Panel (once per activation) ----------
  function createStudioUI() {
    const aside = document.createElement('aside');
    aside.id = 'uw-shorts-left';
    aside.setAttribute('data-uw-shorts-col', 'left');
    aside.setAttribute('aria-label', 'WidePane Shorts Studio');

    // --- 1A. Story Card ---
    const story = document.createElement('section');
    story.className = 'uw-s-story';
    story.setAttribute('data-uw-shorts-part', 'story');

    const head = document.createElement('div');
    head.className = 'uw-s-story-head';

    const creator = document.createElement('div');
    creator.className = 'uw-s-creator';

    const avatarWrap = document.createElement('a');
    avatarWrap.className = 'uw-s-avatar-wrap';
    avatarWrap.setAttribute('aria-hidden', 'true');
    avatarWrap.tabIndex = -1;

    const channelMeta = document.createElement('div');
    channelMeta.className = 'uw-s-channel-meta';

    const channelLink = document.createElement('a');
    channelLink.className = 'uw-s-channel';

    const handleEl = document.createElement('span');
    handleEl.className = 'uw-s-handle';
    handleEl.hidden = true;

    channelMeta.append(channelLink, handleEl);

    const subBtn = document.createElement('button');
    subBtn.type = 'button';
    subBtn.className = 'uw-s-sub';
    subBtn.hidden = true;
    subBtn.addEventListener('click', (e) => {
      if (!shortsEl) return;
      const reel = getActiveReel(shortsEl);
      const nativeSub = reel?.querySelector(
        'yt-reel-channel-bar-view-model yt-subscribe-button-view-model button, yt-reel-channel-bar-view-model ytd-subscribe-button-renderer button, yt-reel-channel-bar-view-model button-view-model button, yt-reel-channel-bar-view-model button'
      );
      if (nativeSub) {
        nativeSub.click();
        if (e.detail > 0) subBtn.blur();
        setTimeout(() => scheduleSync(40), 150);
        setTimeout(() => scheduleSync(40), 600);
      }
    });

    creator.append(avatarWrap, channelMeta, subBtn);

    const titleEl = document.createElement('h2');
    titleEl.className = 'uw-s-title';

    const chipsEl = document.createElement('div');
    chipsEl.className = 'uw-s-chips';

    head.append(creator, titleEl, chipsEl);

    const descScroll = document.createElement('div');
    descScroll.className = 'uw-s-desc';
    descScroll.setAttribute('data-uw-shorts-part', 'description');

    const descBody = document.createElement('div');
    descBody.className = 'uw-s-desc-body';
    descScroll.appendChild(descBody);

    story.append(head, descScroll);

    // --- 1B. Live Reel Filmstrip Card ---
    const filmstrip = document.createElement('section');
    filmstrip.className = 'uw-s-filmstrip';
    filmstrip.setAttribute('data-uw-shorts-part', 'filmstrip');

    const fsHead = document.createElement('div');
    fsHead.className = 'uw-s-fs-head';

    const fsHeading = document.createElement('div');
    fsHeading.className = 'uw-s-fs-heading';

    const fsTitle = document.createElement('h3');
    fsTitle.className = 'uw-s-fs-title';
    fsTitle.textContent = t('shortsFilmstripTitle', 'Up next & history');

    const fsMeta = document.createElement('span');
    fsMeta.className = 'uw-s-fs-meta';

    fsHeading.append(fsTitle, fsMeta);

    const navGroup = document.createElement('div');
    navGroup.className = 'uw-s-nav-group';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'uw-s-nav-btn';
    prevBtn.setAttribute('aria-label', t('shortsPrevLabel', 'Previous Short (↑)'));
    prevBtn.title = t('shortsPrevLabel', 'Previous Short (↑)');
    prevBtn.appendChild(makeSvgIcon('M12 5l-7 7 1.41 1.41L11 8.83V19h2V8.83l4.59 4.58L19 12z', 20));
    prevBtn.addEventListener('click', (e) => {
      if (e.detail > 0) prevBtn.blur();
      triggerNativeNav(-1);
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'uw-s-nav-btn';
    nextBtn.setAttribute('aria-label', t('shortsNextLabel', 'Next Short (↓)'));
    nextBtn.title = t('shortsNextLabel', 'Next Short (↓)');
    nextBtn.appendChild(makeSvgIcon('M12 19l7-7-1.41-1.41L13 15.17V5h-2v10.17l-4.59-4.58L5 12z', 20));
    nextBtn.addEventListener('click', (e) => {
      if (e.detail > 0) nextBtn.blur();
      triggerNativeNav(1);
    });

    navGroup.append(prevBtn, nextBtn);
    fsHead.append(fsHeading, navGroup);

    const track = document.createElement('div');
    track.className = 'uw-s-track';
    track.setAttribute('role', 'list');

    const keys = document.createElement('div');
    keys.className = 'uw-s-keys';
    const shortcuts = [
      [['↑', '↓'], t('shortsKeyNav', 'Navigate')],
      [['Space'], t('shortsKeyPause', 'Pause')],
      [['M'], t('shortsKeyMute', 'Mute')],
      [['C'], t('shortsKeyCaptions', 'Captions')],
    ];
    for (const [kList, label] of shortcuts) {
      const item = document.createElement('span');
      item.className = 'uw-s-key-item';
      for (const kText of kList) {
        const kbd = document.createElement('kbd');
        kbd.textContent = kText;
        item.appendChild(kbd);
      }
      item.appendChild(document.createTextNode(label));
      keys.appendChild(item);
    }

    filmstrip.append(fsHead, track, keys);
    aside.append(story, filmstrip);

    return {
      aside,
      avatarWrap,
      channelLink,
      handleEl,
      subBtn,
      titleEl,
      chipsEl,
      descScroll,
      descBody,
      fsMeta,
      prevBtn,
      nextBtn,
      track,
    };
  }

  // ---------- Safe DOM text/link cloning (ZERO innerHTML) ----------
  const LINK_TOKEN_RE = /(https?:\/\/[^\s<>"'`]+)|(^|[\s(\[{])(#[A-Za-z0-9_\u00C0-\u024F]+)/g;

  function trimTrailingUrlPunct(rawUrl) {
    let url = rawUrl;
    let suffix = '';
    while (url.length > 0) {
      const ch = url[url.length - 1];
      if (/[.,;:!?"'\]}]/.test(ch)) {
        suffix = ch + suffix;
        url = url.slice(0, -1);
        continue;
      }
      if (ch === ')') {
        const opens = (url.match(/\(/g) || []).length;
        const closes = (url.match(/\)/g) || []).length;
        if (closes > opens) {
          suffix = ch + suffix;
          url = url.slice(0, -1);
          continue;
        }
      }
      break;
    }
    return { url, suffix };
  }

  function appendLinkedText(text, out) {
    LINK_TOKEN_RE.lastIndex = 0;
    let last = 0;
    let m;
    while ((m = LINK_TOKEN_RE.exec(text)) !== null) {
      const [full, rawUrl, preSpace, hashtag] = m;
      const start = m.index;
      if (start > last) {
        out.appendChild(document.createTextNode(text.slice(last, start)));
      }
      if (rawUrl) {
        const { url, suffix } = trimTrailingUrlPunct(rawUrl);
        const href = safeHref(url);
        if (href) {
          const a = document.createElement('a');
          a.className = 'uw-s-link';
          a.href = href;
          a.textContent = url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          out.appendChild(a);
          if (suffix) out.appendChild(document.createTextNode(suffix));
        } else {
          out.appendChild(document.createTextNode(rawUrl));
        }
      } else if (hashtag) {
        if (preSpace) out.appendChild(document.createTextNode(preSpace));
        const a = document.createElement('a');
        a.className = 'uw-s-link';
        a.href = `/hashtag/${encodeURIComponent(hashtag.slice(1))}`;
        a.textContent = hashtag;
        out.appendChild(a);
      } else {
        out.appendChild(document.createTextNode(full));
      }
      last = start + full.length;
    }
    if (last < text.length) {
      out.appendChild(document.createTextNode(text.slice(last)));
    }
  }

  function appendSafeDescriptionNodes(sourceNode, targetEl) {
    const walk = (node, out) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = node.nodeValue;
        if (txt) appendLinkedText(txt, out);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.localName;
      if (tag === 'style' || tag === 'script' || tag === 'svg' || tag === 'button') return;
      if (node.hasAttribute('hidden')) return;
      if (tag === 'br') {
        out.appendChild(document.createElement('br'));
        return;
      }
      if (tag === 'a') {
        const text = (node.textContent || '').trim();
        if (!text) return;
        const href = safeHref(node.getAttribute('href'));
        if (href) {
          const a = document.createElement('a');
          a.className = 'uw-s-link';
          a.href = href;
          a.textContent = text;
          if (!href.startsWith('/')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          out.appendChild(a);
        } else {
          appendLinkedText(text, out);
        }
        return;
      }
      const isBlock = tag === 'div' || tag === 'p' || tag === 'li';
      if (isBlock && out.childNodes.length > 0 && out.lastChild?.nodeName !== 'BR') {
        out.appendChild(document.createTextNode('\n'));
      }
      for (const child of node.childNodes) walk(child, out);
    };
    walk(sourceNode, targetEl);
  }

  // ---------- Story Card Data Extraction ----------
  function extractStoryData(s, reel) {
    const vid = urlVideoId() || '';
    const isAd = isAdShort(s, reel);
    const meta = reel?.querySelector(SEL.metapanel) || s.querySelector(SEL.metapanel);
    const descPanel = s.querySelector(SEL.descPanel);

    // 1) Channel, avatar, handle, Subscribe state from active metapanel
    const channelBar = meta?.querySelector('yt-reel-channel-bar-view-model');
    const channelAnchor = channelBar?.querySelector('a[href]');
    const handleText = (channelAnchor?.textContent || '').trim();
    const channelHref = safeHref(channelAnchor?.getAttribute('href'));
    const avatarSrc = safeImageUrl(
      channelBar?.querySelector('img')?.currentSrc ||
      channelBar?.querySelector('img')?.getAttribute('src')
    );

    const nativeSub = channelBar?.querySelector(
      'yt-subscribe-button-view-model button, ytd-subscribe-button-renderer button, button-view-model button, button'
    );
    const subText = (nativeSub?.textContent || '').trim();
    const subAria = (nativeSub?.getAttribute('aria-label') || '').toLowerCase();
    const subscribed = Boolean(
      nativeSub && (
        subAria.includes('unsubscribe') ||
        subAria.includes('berhenti') ||
        /\bsubscribed\b|disubscribe/i.test(subText)
      )
    );

    const metaTitle = (
      meta?.querySelector(
        'yt-shorts-video-title-view-model h1, yt-shorts-video-title-view-model h2, .ytShortsVideoTitleViewModelShortsVideoTitle'
      )?.textContent || ''
    ).trim();

    // 2) Full title, display channel name, factoids, full description from structured-description panel
    let descTitle = '';
    let descChannel = '';
    const factoids = [];
    let descSourceEl = null;
    let descPlainText = '';

    if (descPanel) {
      descTitle = (
        descPanel.querySelector(
          'yt-video-title-header-view-model h2, ytd-video-description-header-renderer #title yt-formatted-string, ytd-video-description-header-renderer #title'
        )?.textContent || ''
      ).trim();

      const descHeader = descPanel.querySelector('ytd-video-description-header-renderer');
      if (descHeader) {
        // Read strictly #text (NOT whole ytd-channel-name, which includes hidden tp-yt-paper-tooltip duplicate!)
        descChannel = (
          descHeader.querySelector(
            '#channel-name yt-formatted-string#text, #channel-name #text-container yt-formatted-string, ytd-channel-name yt-formatted-string#text, #channel-name a'
          )?.textContent || ''
        ).replace(/\s+/g, ' ').trim();

        for (const f of descHeader.querySelectorAll('factoid-renderer')) {
          const val = (f.querySelector('.ytwFactoidRendererValue, .factoid-value')?.textContent || '').replace(/\s+/g, ' ').trim();
          const lbl = (f.querySelector('.ytwFactoidRendererLabel, .factoid-label')?.textContent || '').replace(/\s+/g, ' ').trim();
          const aria = f.querySelector('[aria-label]')?.getAttribute('aria-label')?.trim();
          const combined = [val, lbl].filter(Boolean).join(' ') || aria || '';
          if (combined && !factoids.includes(combined)) factoids.push(combined);
        }
      }

      const isHiddenInsideDesc = (el) => {
        let cur = el;
        while (cur && cur !== descPanel) {
          if (cur.hasAttribute('hidden')) return true;
          cur = cur.parentElement;
        }
        return false;
      };

      const bodyCandidates = [
        'ytd-expandable-video-description-body-renderer #expanded yt-formatted-string:not([hidden])',
        'ytd-expandable-video-description-body-renderer #expanded yt-attributed-string:not([hidden])',
        'ytd-expandable-video-description-body-renderer #formatted-snippet-text:not([hidden])',
        'ytd-expandable-video-description-body-renderer #plain-snippet-text:not([hidden])',
        'ytd-expandable-video-description-body-renderer #snippet-text yt-attributed-string:not([hidden])',
        'ytd-expandable-video-description-body-renderer yt-attributed-string:not([hidden])',
        'ytd-expandable-video-description-body-renderer #description:not([hidden])',
      ];
      for (const sel of bodyCandidates) {
        const el = descPanel.querySelector(sel);
        if (el && !isHiddenInsideDesc(el) && (el.textContent || '').trim()) {
          descSourceEl = el;
          descPlainText = (el.textContent || '').trim();
          break;
        }
      }
    }

    // Prefer structured-description title only when it doesn't look stale against a freshly changed metapanel title
    // (When user just ArrowDown'd, metapanel updates first while descPanel catches up ~150ms later).
    let title = descTitle || metaTitle;
    if (metaTitle && descTitle) {
      const metaPrefix = metaTitle.replace(/…|\.{3}$/, '').trim().slice(0, 20).toLowerCase();
      const descNorm = descTitle.trim().toLowerCase();
      if (metaPrefix && !descNorm.includes(metaPrefix)) {
        // descPanel is still showing the previous Short -> trust live metapanel until descPanel updates
        title = metaTitle;
        descSourceEl = null;
        descPlainText = '';
        factoids.length = 0;
        descChannel = '';
      }
    }

    // Fallback advertiser title for Ads if metapanel title is absent
    if (!title && isAd) {
      title = (
        s.querySelector('#ads-overlay h1, #ads-overlay h2, #ads-overlay [class*="title" i]')?.textContent ||
        t('shortsSponsored', 'Sponsored')
      ).trim();
    }

    // Context pills from active metapanel (location/suggested action, related Short link, sound)
    const contextPills = [];
    if (isAd) {
      contextPills.push({ kind: 'sponsored', text: t('shortsSponsored', 'Sponsored'), href: null });
    }
    const suggested = meta?.querySelector('yt-shorts-suggested-action-view-model');
    if (suggested) {
      const st = (suggested.textContent || '').replace(/\s+/g, ' ').trim();
      const sh = safeHref(suggested.querySelector('a[href]')?.getAttribute('href'));
      if (st) contextPills.push({ kind: 'meta', text: st, href: sh });
    }
    const relatedLink = meta?.querySelector('yt-reel-carousel-view-model a[href]');
    if (relatedLink) {
      const rt = (relatedLink.textContent || '').replace(/\s+/g, ' ').trim();
      const rh = safeHref(relatedLink.getAttribute('href'));
      if (rt && rh) contextPills.push({ kind: 'related', text: rt, href: rh });
    }

    const channelDisplay = descChannel || handleText || (isAd ? t('shortsSponsored', 'Sponsored') : '');
    const channelSub = descChannel && handleText && descChannel.toLowerCase() !== handleText.toLowerCase()
      ? handleText
      : '';

    return {
      vid,
      isAd,
      title,
      channelDisplay,
      channelSub,
      channelHref,
      avatarSrc,
      hasSub: Boolean(nativeSub && subText),
      subText,
      subscribed,
      factoids,
      contextPills,
      descSourceEl,
      descPlainText,
    };
  }

  function renderStoryCard(data) {
    if (!ui) return;
    const sig = JSON.stringify([
      data.vid, data.isAd, data.title, data.channelDisplay, data.channelSub,
      data.channelHref, data.avatarSrc, data.subText, data.subscribed,
      data.factoids, data.contextPills, data.descPlainText.slice(0, 400), data.descPlainText.length,
    ]);
    if (sig === lastStorySig) return;
    lastStorySig = sig;

    // Avatar
    ui.avatarWrap.replaceChildren();
    if (data.channelHref) ui.avatarWrap.href = data.channelHref;
    else ui.avatarWrap.removeAttribute('href');
    if (data.avatarSrc) {
      const img = document.createElement('img');
      img.className = 'uw-s-avatar';
      img.src = data.avatarSrc;
      img.alt = '';
      img.decoding = 'async';
      ui.avatarWrap.appendChild(img);
    } else {
      const initial = (data.channelDisplay || '?').replace(/^@/, '').charAt(0).toUpperCase() || '?';
      ui.avatarWrap.textContent = initial;
    }

    // Channel & handle
    ui.channelLink.textContent = data.channelDisplay || 'YouTube';
    if (data.channelHref) ui.channelLink.href = data.channelHref;
    else ui.channelLink.removeAttribute('href');

    if (data.channelSub) {
      ui.handleEl.textContent = data.channelSub;
      ui.handleEl.hidden = false;
    } else {
      ui.handleEl.textContent = '';
      ui.handleEl.hidden = true;
    }

    // Subscribe proxy button
    if (data.hasSub) {
      ui.subBtn.hidden = false;
      ui.subBtn.textContent = data.subText;
      ui.subBtn.setAttribute('data-subscribed', data.subscribed ? 'true' : 'false');
    } else {
      ui.subBtn.hidden = true;
    }

    // Full title
    ui.titleEl.textContent = data.title || 'YouTube Shorts';
    ui.titleEl.title = data.title || '';

    // Factoids & context pills
    ui.chipsEl.replaceChildren();
    for (const f of data.factoids) {
      const span = document.createElement('span');
      span.className = 'uw-s-chip';
      span.setAttribute('data-kind', 'factoid');
      span.textContent = f;
      ui.chipsEl.appendChild(span);
    }
    for (const p of data.contextPills) {
      const el = p.href ? document.createElement('a') : document.createElement('span');
      el.className = 'uw-s-chip';
      el.setAttribute('data-kind', p.kind);
      el.textContent = p.text;
      if (p.href) {
        el.href = p.href;
        if (!p.href.startsWith('/')) {
          el.target = '_blank';
          el.rel = 'noopener noreferrer';
        }
      }
      ui.chipsEl.appendChild(el);
    }

    // Description body (safe DOM clone, zero innerHTML)
    ui.descBody.replaceChildren();
    if (data.descSourceEl && data.descPlainText) {
      appendSafeDescriptionNodes(data.descSourceEl, ui.descBody);
    }
    if (!(ui.descBody.textContent || '').trim()) {
      ui.descBody.replaceChildren();
      const empty = document.createElement('p');
      empty.className = 'uw-s-desc-empty';
      empty.textContent = t('shortsNoDescription', 'No additional description');
      ui.descBody.appendChild(empty);
    }

    // Cache current Short for session Prev trail in Filmstrip
    if (data.vid && (data.title || data.channelDisplay)) {
      cacheSet(data.vid, { title: data.title, channel: data.channelDisplay });
    }
  }

  // ---------- Live Reel Filmstrip (Variant A + Variant B) ----------
  function parseThumbInfo(el) {
    if (!el) return null;
    const raw = el.style?.backgroundImage || getComputedStyle(el).backgroundImage || '';
    const m = raw.match(/url\(["']?(https:\/\/i\.ytimg\.com\/vi\/([\w-]+)\/[^"')]+)["']?\)/i);
    if (!m) return null;
    return { thumbUrl: m[1], videoId: m[2] };
  }

  function extractFilmstripItems(s, variant) {
    const curVid = urlVideoId();
    const items = [];
    let activeIdx = -1;

    const collectCarousel = () => {
      const thumbs = [...s.querySelectorAll(SEL.carouselThumbs)];
      const unique = [];
      const seenEl = new Set();
      for (const th of thumbs) {
        if (seenEl.has(th)) continue;
        seenEl.add(th);
        const info = parseThumbInfo(th);
        if (!info) continue;
        const rect = th.getBoundingClientRect();
        unique.push({
          videoId: info.videoId,
          thumbUrl: info.thumbUrl,
          slotEl: th.closest('.ytdShortsCarouselSlide') || th,
          isDomActive: th.classList.contains('ytdShortsCarouselActiveThumbnail'),
          top: rect.top,
        });
      }
      unique.sort((a, b) => a.top - b.top);
      const seenVid = new Set();
      for (const u of unique) {
        if (seenVid.has(u.videoId)) continue;
        seenVid.add(u.videoId);
        if ((curVid && u.videoId === curVid) || (activeIdx === -1 && u.isDomActive)) {
          activeIdx = items.length;
        }
        items.push(u);
      }
    };

    const collectSequence = () => {
      const slots = [...s.querySelectorAll(SEL.seqSlots)];
      const seenVid = new Set();
      for (const slot of slots) {
        const th = slot.querySelector('.reel-video-in-sequence-thumbnail');
        const info = parseThumbInfo(th);
        const hasReel = Boolean(slot.querySelector(SEL.reel));
        const videoId = info?.videoId || (hasReel && curVid ? curVid : '');
        if (!videoId || seenVid.has(videoId)) continue;
        seenVid.add(videoId);
        const thumbUrl = info?.thumbUrl || `https://i.ytimg.com/vi/${videoId}/frame0.jpg`;
        if ((curVid && videoId === curVid) || (activeIdx === -1 && hasReel)) {
          activeIdx = items.length;
        }
        items.push({ videoId, thumbUrl, slotEl: slot, isDomActive: hasReel });
      }
    };

    if (variant === 'b') {
      collectCarousel();
      if (!items.length) collectSequence();
    } else {
      collectSequence();
      if (!items.length) collectCarousel();
    }

    // Fallback: if DOM thumbnails haven't populated yet, show at least the active Short
    if (!items.length && curVid) {
      items.push({
        videoId: curVid,
        thumbUrl: `https://i.ytimg.com/vi/${curVid}/frame0.jpg`,
        slotEl: null,
        isDomActive: true,
      });
      activeIdx = 0;
    }

    if (activeIdx < 0 && items.length) {
      activeIdx = curVid ? Math.max(0, items.findIndex((it) => it.videoId === curVid)) : 0;
    }

    // Store active thumbnail in sessionCache too
    const activeItem = items[activeIdx];
    if (activeItem?.videoId && activeItem?.thumbUrl) {
      cacheSet(activeItem.videoId, { thumbUrl: activeItem.thumbUrl });
    }

    return { items, activeIdx };
  }

  function renderFilmstrip(s, variant) {
    if (!ui) return;
    const { items, activeIdx } = extractFilmstripItems(s, variant);
    const upDisabled = s.hasAttribute('is-up-arrow-hidden') || activeIdx === 0;
    ui.prevBtn.disabled = upDisabled;
    ui.nextBtn.disabled = items.length > 0 && activeIdx >= items.length - 1 && !s.querySelector(SEL.navDownBtn);

    const watchedCount = sessionCache.size;
    ui.fsMeta.textContent = watchedCount > 0 ? `${t('shortsWatchedLabel', 'Watched')}: ${watchedCount}` : '';

    const sig = JSON.stringify([
      activeIdx,
      upDisabled,
      watchedCount,
      items.map((it) => {
        const cached = sessionCache.get(it.videoId);
        return [it.videoId, it.thumbUrl, cached?.title || '', cached?.channel || ''];
      }),
    ]);
    if (sig === lastFilmstripSig) return;
    lastFilmstripSig = sig;

    const nowBadge = t('shortsNowBadge', 'NOW');
    const upNextFallback = t('shortsUpNext', 'Up next');
    const prevFallback = t('shortsPrevious', 'Previous');

    const frag = document.createDocumentFragment();
    items.forEach((it, idx) => {
      const delta = idx - activeIdx;
      const state = delta === 0 ? 'active' : delta < 0 ? 'prev' : 'next';
      const cached = sessionCache.get(it.videoId);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'uw-s-card';
      btn.setAttribute('role', 'listitem');
      btn.setAttribute('data-state', state);
      btn.setAttribute('data-video-id', it.videoId);
      btn.setAttribute('data-delta', String(delta));
      if (state === 'active') btn.setAttribute('aria-current', 'true');

      const realTitle = cached?.title || cached?.channel || '';
      const ariaTitle = realTitle || (state === 'prev' ? prevFallback : upNextFallback);
      const badgeText = state === 'active' ? nowBadge : (delta > 0 ? `+${delta}` : String(delta));
      btn.setAttribute('aria-label', `${badgeText}: ${ariaTitle}`);
      btn.title = ariaTitle;

      const watermark = document.createElement('span');
      watermark.className = 'uw-s-card-watermark';
      watermark.setAttribute('aria-hidden', 'true');
      watermark.appendChild(makeSvgIcon('M8 5v14l11-7z', 24));

      const img = document.createElement('img');
      img.className = 'uw-s-card-img';
      img.src = it.thumbUrl;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';

      const badge = document.createElement('span');
      badge.className = 'uw-s-badge';
      badge.textContent = badgeText;

      btn.append(watermark, img, badge);

      if (state !== 'active') {
        const playWrap = document.createElement('span');
        playWrap.className = 'uw-s-card-play';
        const pill = document.createElement('span');
        pill.className = 'uw-s-card-play-pill';
        pill.appendChild(makeSvgIcon('M8 5v14l11-7z', 14));
        playWrap.appendChild(pill);
        btn.appendChild(playWrap);
      }

      // Show bottom title overlay ONLY on cards with a real title (NOW & watched history cards)
      // — removes repetitive "Up next" clutter on unvisited +1/+2/+3... cards.
      if (realTitle) {
        const cap = document.createElement('span');
        cap.className = 'uw-s-card-cap';
        const capInner = document.createElement('span');
        capInner.className = 'uw-s-card-cap-text';
        capInner.textContent = realTitle;
        cap.appendChild(capInner);
        btn.appendChild(cap);
      }

      btn.addEventListener('click', (e) => {
        if (e.detail > 0) btn.blur();
        if (delta === 0) return;
        navigateToFilmstripCard(idx, activeIdx, it, variant);
      });

      frag.appendChild(btn);
    });

    ui.track.replaceChildren(frag);

    // Keep the active card comfortably centered inside the horizontal filmstrip track
    const activeCard = ui.track.querySelector('.uw-s-card[data-state="active"]');
    if (activeCard) {
      requestAnimationFrame(() => {
        if (!activeCard.isConnected) return;
        const tr = ui.track.getBoundingClientRect();
        const cr = activeCard.getBoundingClientRect();
        if (cr.left < tr.left + 28 || cr.right > tr.right - 28) {
          const targetScroll = activeCard.offsetLeft - (ui.track.clientWidth - activeCard.offsetWidth) / 2;
          ui.track.scrollTo({
            left: Math.max(0, targetScroll),
            behavior: reducedMotion.matches ? 'auto' : 'smooth',
          });
        }
      });
    }
  }

  // ---------- Programmatic Navigation (Filmstrip click & Up/Down buttons) ----------
  function triggerNativeNav(dir) {
    if (!shortsEl) return false;
    const btn = shortsEl.querySelector(dir > 0 ? SEL.navDownBtn : SEL.navUpBtn);
    if (btn && !btn.disabled) {
      btn.click();
      return true;
    }
    const key = dir > 0 ? 'ArrowDown' : 'ArrowUp';
    document.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true }));
    return true;
  }

  function waitForShortChange(prevVid, timeoutMs = 450) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener('yt-navigate-finish', onNav);
        clearTimeout(timer);
        resolve(urlVideoId() !== prevVid);
      };
      const onNav = () => {
        if (urlVideoId() !== prevVid) finish();
      };
      window.addEventListener('yt-navigate-finish', onNav);
      const timer = setTimeout(finish, timeoutMs);
    });
  }

  async function navigateToFilmstripCard(targetIdx, activeIdx, item, variant) {
    if (isNavigating || !shortsEl) return;
    const delta = targetIdx - activeIdx;
    if (delta === 0) return;

    isNavigating = true;
    try {
      const startVid = urlVideoId();
      const absDelta = Math.abs(delta);
      const dir = Math.sign(delta);

      // Variant A jump > 1 slot: try instant scrollIntoView first, verify landed on target videoId
      if (variant === 'a' && absDelta > 1 && item.slotEl && item.slotEl.isConnected) {
        item.slotEl.scrollIntoView({ behavior: 'instant', block: 'start' });
        const changed = await waitForShortChange(startVid, 550);
        if (changed && (!item.videoId || urlVideoId() === item.videoId)) {
          scheduleSync(120);
          return;
        }
      }

      // Single-step or Variant B (or Variant A fallback): step cleanly via native Up/Down buttons
      const steps = Math.min(absDelta, 8);
      for (let i = 0; i < steps; i++) {
        const before = urlVideoId();
        triggerNativeNav(dir);
        await waitForShortChange(before, 420);
        if (item.videoId && urlVideoId() === item.videoId) break;
      }
      scheduleSync(120);
    } finally {
      isNavigating = false;
    }
  }

  // ---------- Column 3: Panel state, Auto-open, Empty-state & Reopen cards ----------
  function createReopenCard() {
    const aside = document.createElement('aside');
    aside.id = 'uw-shorts-right-reopen';
    aside.setAttribute('data-uw-shorts-col', 'right-reopen');

    const label = document.createElement('span');
    label.className = 'uw-s-reopen-label';
    label.appendChild(makeSvgIcon('M20 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z', 16));
    label.appendChild(document.createTextNode(t('shortsCommentsHidden', 'Comments hidden')));

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'uw-s-reopen-btn';
    btn.textContent = t('shortsShowComments', 'Show comments');
    btn.addEventListener('click', (e) => {
      if (e.detail > 0) btn.blur();
      if (!shortsEl) return;
      userClosedComments = false;
      autoOpenAttempts = 0;
      autoOpenForVideo = null;
      const reel = getActiveReel(shortsEl);
      const cBtn = findCommentsButton(shortsEl, reel);
      if (cBtn && !cBtn.disabled && cBtn.getAttribute('aria-disabled') !== 'true') {
        isProgrammaticCommentClick = true;
        try { cBtn.click(); } finally { isProgrammaticCommentClick = false; }
      }
      scheduleSync(120);
    });

    aside.append(label, btn);
    return aside;
  }

  function syncPanelState(s, reel) {
    const expanded = isAnyPanelExpanded(s);
    setAttr(root, 'data-uw-shorts-panel', expanded ? 'open' : 'closed');

    // Calm empty-state card when comments are truly disabled & no panel is open
    const disabled = !expanded && isCommentsDisabled(s, reel);
    if (disabled) {
      if (!rightEmptyAside) {
        rightEmptyAside = document.createElement('aside');
        rightEmptyAside.id = 'uw-shorts-right-empty';
        rightEmptyAside.setAttribute('data-uw-shorts-col', 'right-empty');
        rightEmptyAside.textContent = t('shortsCommentsOff', 'Comments are turned off for this Short.');
      }
      if (rightEmptyAside.parentNode !== s) s.appendChild(rightEmptyAside);
      if (rightReopenAside?.parentNode) rightReopenAside.remove();
      return;
    }
    if (rightEmptyAside?.parentNode) rightEmptyAside.remove();

    // Calm reopen pill at top of Column 3 when user explicitly closed Comments (X)
    const showReopen = !expanded && userClosedComments && Boolean(reel) && !isAdShort(s, reel);
    if (showReopen) {
      if (!rightReopenAside) rightReopenAside = createReopenCard();
      if (rightReopenAside.parentNode !== s) s.appendChild(rightReopenAside);
    } else if (rightReopenAside?.parentNode) {
      rightReopenAside.remove();
    }
  }

  function clearAutoOpenTimer() {
    if (autoOpenTimer) {
      clearTimeout(autoOpenTimer);
      autoOpenTimer = 0;
    }
  }

  function maybeAutoOpenComments(s) {
    if (!active || userClosedComments) return;
    if (isAnyPanelExpanded(s)) {
      clearAutoOpenTimer();
      return;
    }
    const vid = urlVideoId() || '';
    if (autoOpenForVideo !== vid) {
      autoOpenForVideo = vid;
      autoOpenAttempts = 0;
    }
    if (autoOpenAttempts >= 8) return;

    const reel = getActiveReel(s);
    if (!reel || isAdShort(s, reel)) return;
    if (isCommentsDisabled(s, reel)) {
      clearAutoOpenTimer();
      return;
    }

    const btn = findCommentsButton(s, reel);
    if (btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true') {
      autoOpenAttempts++;
      isProgrammaticCommentClick = true;
      try {
        btn.click();
      } finally {
        isProgrammaticCommentClick = false;
      }
      // Verify shortly after in case YouTube hadn't finished binding the action handler yet
      clearAutoOpenTimer();
      autoOpenTimer = setTimeout(() => {
        autoOpenTimer = 0;
        if (!active || !shortsEl || userClosedComments) return;
        if (!isAnyPanelExpanded(shortsEl) && autoOpenAttempts < 8) {
          maybeAutoOpenComments(shortsEl);
        } else {
          syncPanelState(shortsEl, getActiveReel(shortsEl));
        }
      }, 450);
    } else if (autoOpenAttempts < 8) {
      autoOpenAttempts++;
      clearAutoOpenTimer();
      autoOpenTimer = setTimeout(() => {
        autoOpenTimer = 0;
        if (active && shortsEl) maybeAutoOpenComments(shortsEl);
      }, 350);
    }
  }

  // Capturing click listener to detect explicit user close (X) vs explicit re-open (locale-independent)
  function onDocumentClick(e) {
    if (!active || !shortsEl) return;
    const target = e.target;
    if (!(target instanceof Element)) return;

    // 1) User clicked Close (X) button inside #anchored-panel header
    const closeBtn = target.closest(
      '#anchored-panel #visibility-button button, #anchored-panel #visibility-button, #anchored-panel button[aria-label*="Close" i], #anchored-panel button[aria-label*="Tutup" i]'
    );
    if (closeBtn) {
      userClosedComments = true;
      clearAutoOpenTimer();
      setTimeout(() => {
        if (active && shortsEl) syncPanelState(shortsEl, getActiveReel(shortsEl));
      }, 80);
      return;
    }

    // 2) User clicked inside Action Rail (ignore our own programmatic auto-open click)
    if (!isProgrammaticCommentClick) {
      const actionBar = target.closest('reel-action-bar-view-model');
      const clickedBtn = actionBar ? target.closest('button') : null;
      if (clickedBtn) {
        const reel = getActiveReel(shortsEl);
        const commentsBtn = findCommentsButton(shortsEl, reel);
        const commentsPanel = shortsEl.querySelector(SEL.commentsPanel);
        const wasOpen = commentsPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';
        if (commentsBtn && clickedBtn === commentsBtn) {
          userClosedComments = wasOpen; // clicking while open closes it; clicking while closed opens it
          clearAutoOpenTimer();
          setTimeout(() => {
            if (active && shortsEl) syncPanelState(shortsEl, getActiveReel(shortsEl));
          }, 120);
        } else {
          // Locale-independent fallback: detect if clicking in action bar toggled commentsPanel visibility
          setTimeout(() => {
            if (!active || !shortsEl) return;
            const curPanel = shortsEl.querySelector(SEL.commentsPanel);
            const nowOpen = curPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';
            if (wasOpen && !nowOpen && !isAnyPanelExpanded(shortsEl)) {
              userClosedComments = true;
              clearAutoOpenTimer();
              syncPanelState(shortsEl, getActiveReel(shortsEl));
            } else if (!wasOpen && nowOpen) {
              userClosedComments = false;
              syncPanelState(shortsEl, getActiveReel(shortsEl));
            }
          }, 160);
        }
      }
    }
  }

  // ---------- Canvas width, player measured width, & vertical top sync ----------
  function syncCanvasMetrics(s) {
    const sr = s.getBoundingClientRect();
    if (sr.width > 0) {
      setStyleProp(s, '--uw-s-canvas-w', `${Math.round(sr.width)}px`);
    }
    const reel = getActiveReel(s);
    const player = reel?.querySelector(SEL.playerBox) || s.querySelector(SEL.playerBox);
    if (player) {
      const pr = player.getBoundingClientRect();
      if (pr.height > 100) {
        const topOff = Math.max(0, Math.round(pr.top - sr.top));
        setStyleProp(s, '--uw-s-col-top', `${topOff}px`);
      }
      if (pr.width > 200) {
        setStyleProp(s, '--uw-s-player-w-measured', `${Math.round(pr.width)}px`);
      }
      if (resizeObserver && player !== observedPlayer) {
        if (observedPlayer) {
          try { resizeObserver.unobserve(observedPlayer); } catch { /* ignore */ }
        }
        observedPlayer = player;
        resizeObserver.observe(player);
      }
    }
  }

  // ---------- Geometry safety check (2 consecutive fails required, never latches mid-nav) ----------
  function checkGeometrySoon(s) {
    cancelAnimationFrame(geomRaf);
    if (geomRetryTimer) { clearTimeout(geomRetryTimer); geomRetryTimer = 0; }
    geomRaf = requestAnimationFrame(() => {
      if (!active || !shortsEl || shortsEl !== s || !leftAside) return;
      // Never latch during SPA/Short navigation transitions
      if (isNavigating || Date.now() < navTransitionUntil) {
        const waitMs = Math.max(120, navTransitionUntil - Date.now() + 60);
        geomRetryTimer = setTimeout(() => {
          geomRetryTimer = 0;
          if (active && shortsEl === s) checkGeometrySoon(s);
        }, waitMs);
        return;
      }

      syncCanvasMetrics(s);
      const lr = leftAside.getBoundingClientRect();
      const reel = getActiveReel(s);
      const player = reel?.querySelector(SEL.playerBox) || s.querySelector(SEL.playerBox);
      const pr = player?.getBoundingClientRect();
      // Do not falsely latch while YouTube is still hydrating the player box (0x0)
      if (!pr || pr.width < 100 || pr.height < 200) return;

      const bad = [];
      if (lr.width < 300 || lr.height < 300 || lr.left < -2 || lr.right > window.innerWidth + 2) {
        bad.push('left-panel');
      }
      if (pr.left < lr.right - 2 || pr.right > window.innerWidth + 2) {
        bad.push('player-overlap');
      }
      const anchored = s.querySelector(SEL.anchoredPanel);
      if (anchored && isAnyPanelExpanded(s)) {
        const ar = anchored.getBoundingClientRect();
        if (ar.width < 300 || ar.left < pr.right - 2 || ar.right > window.innerWidth + 2) {
          bad.push('right-panel');
        }
      }
      if (!bad.length) {
        geomFailCount = 0;
        return;
      }
      geomFailCount++;
      if (geomFailCount < 2) {
        // Require a 2nd consecutive failed check after settle before latching native fallback
        geomRetryTimer = setTimeout(() => {
          geomRetryTimer = 0;
          if (active && shortsEl === s) checkGeometrySoon(s);
        }, 220);
        return;
      }
      geomLatch = urlVideoId() || '';
      warnOnce('shorts-geometry', `Shorts Studio layout check failed (${bad.join(', ')}); using native Shorts`);
      lastReason = 'geometry';
      deactivate();
    });
  }

  // ---------- Content sync (debounced) ----------
  function syncContent() {
    syncTimer = 0;
    if (!active || !shortsEl || !shortsEl.isConnected) return;

    const variant = detectVariant(shortsEl);
    if (variant !== currentVariant) {
      currentVariant = variant;
      setAttr(root, 'data-uw-shorts-variant', variant);
    }

    syncCanvasMetrics(shortsEl);

    const reel = getActiveReel(shortsEl);
    const vid = urlVideoId();
    if (vid && vid !== lastVideoId) {
      lastVideoId = vid;
      geomFailCount = 0;
      if (ui?.descScroll) ui.descScroll.scrollTop = 0;
      lastStorySig = '';
    }

    const storyData = extractStoryData(shortsEl, reel);
    renderStoryCard(storyData);
    renderFilmstrip(shortsEl, variant);
    syncPanelState(shortsEl, reel);
    attachDynamicObservers(shortsEl, reel);

    if (!userClosedComments && Date.now() >= navTransitionUntil) {
      maybeAutoOpenComments(shortsEl);
    }
    checkGeometrySoon(shortsEl);
  }

  function scheduleSync(delayMs = 40) {
    if (!active) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(syncContent, delayMs);
  }

  // ---------- Scoped observers ----------
  function attachBaseObservers(s) {
    if (!resizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        if (!active || !shortsEl) return;
        syncCanvasMetrics(shortsEl);
      });
    }
    resizeObserver.disconnect();
    observedPlayer = null;
    resizeObserver.observe(s);

    shortsAttrObserver?.disconnect();
    shortsAttrObserver = new MutationObserver(() => {
      scheduleEvaluate();
      scheduleSync(40);
    });
    shortsAttrObserver.observe(s, {
      attributes: true,
      attributeFilter: ['hidden', 'is-up-arrow-hidden', 'is-watch-while-mode', 'cow-carousel'],
    });

    if (!docClickBound) {
      document.addEventListener('click', onDocumentClick, true);
      docClickBound = true;
    }
  }

  function observeDirectPanel(panelEl) {
    if (!panelObserver || observedPanelChildren.has(panelEl)) return;
    observedPanelChildren.add(panelEl);
    panelObserver.observe(panelEl, {
      attributes: true,
      subtree: false,
      attributeFilter: ['visibility'],
    });
  }

  function attachPanelObserver(s) {
    const anchored = s.querySelector(SEL.anchoredPanel);
    if (!anchored) return;
    if (anchored !== observedAnchored) {
      panelObserver?.disconnect();
      observedAnchored = anchored;
      observedPanelChildren = new WeakSet();
      panelObserver = new MutationObserver((records) => {
        if (!active || !shortsEl) return;
        let childChanged = false;
        for (const rec of records) {
          if (rec.type === 'childList') {
            childChanged = true;
            for (const node of rec.addedNodes) {
              if (node instanceof Element && node.localName === 'ytd-engagement-panel-section-list-renderer') {
                observeDirectPanel(node);
              }
            }
          }
        }
        syncPanelState(shortsEl, getActiveReel(shortsEl));
        if (childChanged || (!isAnyPanelExpanded(shortsEl) && !userClosedComments && Date.now() >= navTransitionUntil)) {
          scheduleSync(childChanged ? 60 : 160);
        }
      });
      // Direct children only (NEVER subtree: true over comment threads!) -> 0 wakeups during comment scroll
      panelObserver.observe(anchored, { childList: true, subtree: false });
    }
    for (const child of anchored.children) {
      if (child.localName === 'ytd-engagement-panel-section-list-renderer') {
        observeDirectPanel(child);
      }
    }
  }

  function attachDynamicObservers(s, reel) {
    attachPanelObserver(s);

    const descPanel = s.querySelector(SEL.descPanel);
    if (descPanel && descPanel !== observedDescPanel) {
      descObserver?.disconnect();
      observedDescPanel = descPanel;
      descObserver = new MutationObserver(() => scheduleSync(60));
      descObserver.observe(descPanel, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['hidden'],
      });
    }

    const metaRoot = reel?.querySelector(SEL.metapanel) || null;
    const actionBar = reel?.querySelector('reel-action-bar-view-model') || null;
    if (reel && (reel !== observedReel || metaRoot !== observedMetaRoot || actionBar !== observedActionBar)) {
      metaObserver?.disconnect();
      observedReel = reel;
      observedMetaRoot = metaRoot;
      observedActionBar = actionBar;
      metaObserver = new MutationObserver(() => scheduleSync(60));
      // Always observe is-ads-overlay directly on the active reel (BUG-S6)
      metaObserver.observe(reel, {
        attributes: true,
        attributeFilter: ['is-ads-overlay'],
        childList: !metaRoot || !actionBar,
      });
      if (metaRoot) {
        metaObserver.observe(metaRoot, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['aria-label', 'disabled'],
        });
      }
      if (actionBar) {
        metaObserver.observe(actionBar, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['disabled', 'aria-disabled', 'aria-label'],
        });
      }
    }

    const seqRoot = s.querySelector('ytd-shorts-carousel, #shorts-inner-container');
    if (seqRoot && seqRoot !== observedCarousel) {
      carouselObserver?.disconnect();
      observedCarousel = seqRoot;
      carouselObserver = new MutationObserver(() => scheduleSync(80));
      carouselObserver.observe(seqRoot, { childList: true, subtree: false });
    }
  }

  function disconnectObservers() {
    clearAutoOpenTimer();
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = 0; }
    if (geomRetryTimer) { clearTimeout(geomRetryTimer); geomRetryTimer = 0; }
    geomFailCount = 0;
    cancelAnimationFrame(geomRaf);
    resizeObserver?.disconnect();
    observedPlayer = null;
    shortsAttrObserver?.disconnect();
    shortsAttrObserver = null;
    panelObserver?.disconnect();
    panelObserver = null;
    observedAnchored = null;
    observedPanelChildren = new WeakSet();
    descObserver?.disconnect();
    descObserver = null;
    observedDescPanel = null;
    metaObserver?.disconnect();
    metaObserver = null;
    observedReel = null;
    observedMetaRoot = null;
    observedActionBar = null;
    carouselObserver?.disconnect();
    carouselObserver = null;
    observedCarousel = null;
    if (docClickBound) {
      document.removeEventListener('click', onDocumentClick, true);
      docClickBound = false;
    }
  }

  function waitForShorts() {
    if (bootObserver) return;
    bootObserver = new MutationObserver(() => {
      if (!document.querySelector(SEL.shorts)) return;
      stopBootObserver();
      scheduleEvaluate();
    });
    bootObserver.observe(root, { childList: true, subtree: true });
  }

  function stopBootObserver() {
    bootObserver?.disconnect();
    bootObserver = null;
  }

  // ---------- Activate / Deactivate ----------
  function activate(s) {
    const firstTurn = !active || shortsEl !== s;
    shortsEl = s;
    currentVariant = detectVariant(s);

    if (!ui) ui = createStudioUI();
    leftAside = ui.aside;
    // Ensure zero duplicate <aside id="uw-shorts-left"> anywhere
    for (const stale of document.querySelectorAll('#uw-shorts-left')) {
      if (stale !== leftAside) stale.remove();
    }
    if (leftAside.parentNode !== s) s.appendChild(leftAside);

    syncCanvasMetrics(s);
    setAttr(root, 'data-uw-shorts-variant', currentVariant);
    setAttr(root, 'data-uw-shorts-panel', isAnyPanelExpanded(s) ? 'open' : 'closed');
    setAttr(root, 'data-uw-shorts-active', 'true');

    active = true;
    lastReason = '';
    publishStatus(true, '');

    if (firstTurn) {
      console.info(TAG, `Shorts Studio on (variant ${currentVariant.toUpperCase()})`);
      attachBaseObservers(s);
    }

    syncContent();
  }

  function deactivate() {
    const wasActive = active;
    disconnectObservers();

    for (const el of document.querySelectorAll('#uw-shorts-left, #uw-shorts-right-empty, #uw-shorts-right-reopen')) {
      el.remove();
    }
    leftAside = null;
    rightEmptyAside = null;
    rightReopenAside = null;
    ui = null;
    lastStorySig = '';
    lastFilmstripSig = '';

    if (shortsEl) {
      shortsEl.style.removeProperty('--uw-s-canvas-w');
      shortsEl.style.removeProperty('--uw-s-col-top');
      shortsEl.style.removeProperty('--uw-s-player-w-measured');
    }

    setAttr(root, 'data-uw-shorts-active', null);
    setAttr(root, 'data-uw-shorts-variant', null);
    setAttr(root, 'data-uw-shorts-panel', null);

    active = false;
    publishStatus(false, lastReason);
    if (wasActive) console.info(TAG, 'Shorts Studio off');
  }

  // ---------- Evaluation ----------
  function evaluate() {
    evalRaf = 0;
    try {
      const onShorts = isShortsPath();
      if (!onShorts) {
        if (wasOnShorts) {
          // Left Shorts completely: reset per-session comments preference & geometry latch
          wasOnShorts = false;
          userClosedComments = false;
          autoOpenForVideo = null;
          autoOpenAttempts = 0;
          geomLatch = null;
          lastVideoId = null;
        }
        stopBootObserver();
        lastReason = 'not-shorts';
        deactivate();
        return;
      }
      wasOnShorts = true;

      const s = document.querySelector(SEL.shorts);
      const reason = gateReason(s);
      if (reason === 'no-shorts') {
        waitForShorts();
        lastReason = 'pending';
        publishStatus(false, 'pending');
        return;
      }
      stopBootObserver();

      if (reason) {
        lastReason = reason;
        deactivate();
        return;
      }

      activate(s);
    } catch (e) {
      console.error(TAG, 'Shorts evaluate failed', e);
      try { deactivate(); } catch (e2) { console.error(TAG, 'Shorts deactivate failed', e2); }
    }
  }

  function scheduleEvaluate() {
    if (evalRaf) return;
    evalRaf = requestAnimationFrame(evaluate);
  }

  // ---------- Settings & lifecycle events ----------
  function applySettings(s) {
    settings.enabled = s.enabled !== false;
    settings.enableShorts = s.enableShorts !== false;
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (!('enabled' in changes) && !('enableShorts' in changes)) return;
    if ('enabled' in changes) settings.enabled = changes.enabled.newValue !== false;
    if ('enableShorts' in changes) settings.enableShorts = changes.enableShorts.newValue !== false;
    scheduleEvaluate();
  });

  mql.addEventListener('change', scheduleEvaluate);
  document.addEventListener('fullscreenchange', scheduleEvaluate);

  window.addEventListener('yt-navigate-start', () => {
    navTransitionUntil = Date.now() + 700;
    scheduleEvaluate();
  });

  window.addEventListener('yt-navigate-finish', () => {
    navTransitionUntil = Date.now() + 450;
    scheduleEvaluate();
    if (active) {
      scheduleSync(80);
      setTimeout(() => scheduleSync(40), 480);
    }
  });

  window.addEventListener('yt-page-data-updated', () => {
    scheduleEvaluate();
    if (active) scheduleSync(60);
  });

  window.addEventListener('popstate', () => {
    navTransitionUntil = Date.now() + 500;
    scheduleEvaluate();
  });

  // Boot
  publishStatus(false, 'not-shorts');
  (async () => {
    try {
      applySettings(await chrome.storage.sync.get(DEFAULTS));
    } catch (e) {
      console.error(TAG, 'Shorts: failed to read settings; using defaults', e);
    }
    evaluate();
  })();
})();
