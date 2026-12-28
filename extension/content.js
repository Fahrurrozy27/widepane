// WidePane - wide-screen layout for the YouTube watch page on ultrawide monitors (v1.1).
// CSS (content.css) is the layout engine. This script only:
//   1) decides whether the layout is active (gate) and exposes it as attributes on <html>,
//   2) moves a few nodes into the right columns (and restores them exactly),
//   3) syncs the two settings from chrome.storage.sync and answers the popup's status question,
//   4) nudges the YouTube player to re-measure after a layout switch.
(() => {
  'use strict';

  const TAG = '[WidePane]';
  const MQ = '(min-width: 2300px) and (min-aspect-ratio: 2/1)'; // same string as content.css (design-spec K10)
  const DEFAULTS = { enabled: true, showContext: true };

  // ---------- configuration: all YouTube selectors / attributes live here (PRD 5) ----------
  const SEL = {
    flexy: 'ytd-watch-flexy',
    columns: '#columns',
    primary: '#primary',
    below: '#below',
    player: '#player',
    secondary: '#secondary',
    secondaryInner: '#secondary-inner',
    related: '#related',
    panels: ':scope > #panels',
    comments: '#below ytd-comments#comments',
    description: [
      '#below ytd-watch-metadata.watch-active-metadata #bottom-row > #description',
      '#below ytd-watch-metadata #bottom-row > #description',
    ],
    // "Live chat - Open panel" card YouTube shows after the user closes the chat (M1)
    teaser: [
      '#below ytd-watch-metadata.watch-active-metadata #bottom-row > #teaser-carousel',
      '#below ytd-watch-metadata #bottom-row > #teaser-carousel',
    ],
    merch: '#below ytd-merch-shelf-renderer', // "tagged products" shelf (S3)
    info: '#below #clarify-box', // info panel / clarification (S3)
    chatFrame: 'ytd-live-chat-frame#chat',
  };
  // YouTube A/B layout variants we do not support -> stay native (M3a).
  const UNSUPPORTED_ATTRS = ['side-rail-with-border', 'using-fixed-panel', 'split-scroll'];
  const FLEXY_ATTRS = [
    'theater', 'fullscreen', 'hidden', 'video-id',
    'live-chat-present-and-expanded', 'live-chat-present', 'should-stamp-chat', 'response-has-comments',
    ...UNSUPPORTED_ATTRS,
  ];

  const root = document.documentElement;
  const mql = window.matchMedia(MQ);
  const settings = { ...DEFAULTS };
  const moved = new Map(); // key -> { node, ph }
  const marked = new Set(); // YouTube elements we put data-uw-col on

  let conv = null; // our conversation column wrapper
  let flexy = null;
  let flexyObserver = null;
  let structObserver = null;
  let bootObserver = null;
  let observedStruct = [];
  let panelObserver = null;
  let observedPanels = null;
  let active = false;
  let layoutKey = '';
  let lastVideoId = null;
  let navigated = false;
  let pageDataSeen = false; // yt-page-data-updated seen for the current navigation (S5)
  let bootGaveUp = false; // navigation finished without ytd-watch-flexy (M3c)
  let geomLatch = null; // video-id for which the geometry check failed (M3b)
  let lastReason = 'not-watch'; // for the popup status line (S2)
  let scheduled = 0;
  const warned = new Set();

  const warnOnce = (key, msg) => {
    if (warned.has(key)) return;
    warned.add(key);
    console.warn(TAG, msg);
  };

  const setAttr = (el, name, value) => {
    if (value == null) { if (el.hasAttribute(name)) el.removeAttribute(name); }
    else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  // Move preserving state where possible (Element.moveBefore keeps iframes/focus alive).
  const moveNode = (parent, node, before) => {
    if (typeof parent.moveBefore === 'function' && node.isConnected && parent.isConnected) {
      try { parent.moveBefore(node, before); return; } catch { /* fall through */ }
    }
    parent.insertBefore(node, before);
  };

  // M2: watch pages are /watch?v=... and /live/<id> share links (not the channel tab "/live").
  const isWatchPath = (p = location.pathname) => p === '/watch' || /^\/live\/[\w-]+/.test(p);
  const urlVideoId = () => {
    if (location.pathname === '/watch') return new URLSearchParams(location.search).get('v');
    const m = location.pathname.match(/^\/live\/([\w-]+)/);
    return m ? m[1] : null;
  };
  const first = (f, list) => {
    for (const s of list) { const el = f.querySelector(s); if (el) return el; }
    return null;
  };

  // ---------- gate ----------
  function gateReason(f) {
    if (!settings.enabled) return 'disabled';
    if (!isWatchPath()) return 'not-watch';
    if (!mql.matches) return 'viewport';
    if (document.fullscreenElement) return 'fullscreen';
    if (!f) return 'no-flexy';
    if (f.hasAttribute('hidden')) return 'hidden';
    if (f.hasAttribute('theater')) return 'theater';
    if (f.hasAttribute('fullscreen')) return 'fullscreen';
    if (UNSUPPORTED_ATTRS.some((a) => f.hasAttribute(a))) return 'unsupported-layout';
    if (geomLatch !== null && geomLatch === f.getAttribute('video-id')) return 'geometry';
    return '';
  }

  function getEls(f) {
    const els = {
      columns: f.querySelector(SEL.columns),
      primary: f.querySelector(SEL.primary),
      below: f.querySelector(SEL.below),
      player: f.querySelector(SEL.player),
      secondary: f.querySelector(SEL.secondary),
      secondaryInner: f.querySelector(SEL.secondaryInner),
      related: f.querySelector(SEL.related),
    };
    const missing = Object.entries(els).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length) return { missing };
    if (els.primary.parentElement !== els.columns || els.secondary.parentElement !== els.columns) {
      return { missing: ['columns-structure'] };
    }
    return els;
  }

  // S5: decide the mode only once YouTube has applied the page data of the current video
  // (flexy video-id = URL video id; the chat/comment attributes are stamped in the same batch).
  function dataReady(f) {
    const want = urlVideoId();
    return want ? f.getAttribute('video-id') === want : pageDataSeen;
  }

  function computeMode(f) {
    const frame = f.querySelector(SEL.chatFrame);
    const hasChat = f.hasAttribute('live-chat-present-and-expanded') ||
      f.hasAttribute('should-stamp-chat') || (frame && !frame.hidden);
    if (!hasChat) return 'vod';
    return f.hasAttribute('response-has-comments') ? 'replay' : 'live';
  }

  function chatCollapsed(f) {
    const frame = f.querySelector(SEL.chatFrame);
    return frame ? frame.hasAttribute('collapsed') : !f.hasAttribute('live-chat-present-and-expanded');
  }

  // ---------- node moving ----------
  function restore(key) {
    const rec = moved.get(key);
    if (!rec) return;
    moved.delete(key);
    const { node, ph } = rec;
    if (node.isConnected && ph.parentNode) {
      if (node.parentNode !== ph.parentNode || node.nextSibling !== ph) moveNode(ph.parentNode, node, ph);
    } else if (node.isConnected && conv && conv.contains(node)) {
      // Original home is gone (YouTube re-rendered): never leave a stale copy in our column.
      node.remove();
    }
    ph.remove();
  }

  // target: null (leave native) | { parent, first?: true, before?: Node|null }
  function place(key, fresh, target) {
    let rec = moved.get(key);
    if (rec && !rec.node.isConnected) { rec.ph.remove(); moved.delete(key); rec = null; }
    if (rec && fresh && fresh !== rec.node) { restore(key); rec = null; }
    if (!target) { if (rec) restore(key); return null; }
    const node = rec ? rec.node : fresh;
    if (!node || !node.parentNode) return null;
    let before = target.first ? target.parent.firstChild : (target.before ?? null);
    if (before && before.parentNode !== target.parent) before = null;
    const inPlace = node.parentNode === target.parent &&
      (target.first ? target.parent.firstElementChild === node
        : before ? node.nextElementSibling === before : true);
    if (inPlace) return node;
    if (!rec) {
      const ph = document.createComment(`uw-placeholder:${key}`);
      node.parentNode.insertBefore(ph, node);
      moved.set(key, { node, ph });
    }
    if (before !== node) moveNode(target.parent, node, before);
    return node;
  }

  function mark(el, col) {
    setAttr(el, 'data-uw-col', col);
    marked.add(el);
  }

  function unmarkAll() {
    for (const el of marked) el.removeAttribute('data-uw-col');
    marked.clear();
  }

  // ---------- activate / deactivate ----------
  function activate(f, els) {
    const mode = computeMode(f);
    const ctxOn = settings.showContext;
    const si = els.secondaryInner;

    if (!conv) {
      conv = document.createElement('div');
      conv.id = 'uw-conversation';
      conv.setAttribute('data-uw-col', 'conversation');
    }
    if (conv.parentNode !== els.columns || conv.previousElementSibling !== els.primary) {
      moveNode(els.columns, conv, els.primary.nextSibling);
    }
    mark(els.primary, 'stage');
    if (ctxOn) mark(si, 'context');
    else { si.removeAttribute('data-uw-col'); marked.delete(si); }

    // M6 description: vod -> top of Conversation (next to the video, native reading order);
    // chat modes -> top of Context (hidden when Context is off).
    const descTarget = mode === 'vod' ? { parent: conv, first: true }
      : ctxOn ? { parent: si, first: true } : null;
    place('description', first(f, SEL.description), descTarget);

    // M1: closed chat -> YouTube's "Live chat - Open panel" card at the top of Conversation.
    const teaserTarget = mode !== 'vod' && chatCollapsed(f) ? { parent: conv, first: true } : null;
    place('teaser', first(f, SEL.teaser), teaserTarget);

    // S3: merch shelf + info panel -> Context, after the description, above playlist/panels.
    const anchor = si.querySelector(SEL.panels) || els.related;
    const info = place('info', f.querySelector(SEL.info), ctxOn ? { parent: si, before: anchor } : null);
    place('merch', f.querySelector(SEL.merch), ctxOn ? { parent: si, before: info || anchor } : null);

    // Comments: Conversation (vod); bounded box in Context above recommendations (replay).
    const comTarget = mode === 'vod' ? { parent: conv, before: null }
      : mode === 'replay' && ctxOn ? { parent: si, before: els.related } : null;
    place('comments', f.querySelector(SEL.comments), comTarget);

    setAttr(root, 'data-uw-mode', mode);
    setAttr(root, 'data-uw-context', ctxOn ? null : 'off');
    setAttr(root, 'data-uw-active', 'true');

    const videoId = f.getAttribute('video-id');
    if (active && videoId !== lastVideoId) {
      conv.scrollTop = 0;
      si.scrollTop = 0;
    }
    lastVideoId = videoId;

    const key = `on|${mode}|${ctxOn}|${videoId}`;
    const layoutChanged = key.replace(/\|[^|]*$/, '') !== layoutKey.replace(/\|[^|]*$/, '');
    if (key !== layoutKey) {
      if (!active) console.info(TAG, `Cockpit on (${mode}${ctxOn ? '' : ', context off'})`);
      if (layoutChanged || !active) kickPlayer();
      layoutKey = key;
      checkGeometrySoon(els, ctxOn);
    }
    active = true;
    lastReason = '';
    observeStructure(els);
  }

  function deactivate() {
    const wasActive = active;
    for (const key of [...moved.keys()]) restore(key);
    if (conv && conv.parentNode) {
      // Anything still inside is ours to drop (all YouTube nodes were restored above).
      conv.replaceChildren();
      conv.remove();
    }
    unmarkAll();
    setAttr(root, 'data-uw-active', null);
    setAttr(root, 'data-uw-mode', null);
    setAttr(root, 'data-uw-context', null);
    disconnectStructure();
    active = false;
    layoutKey = '';
    if (wasActive) {
      console.info(TAG, 'Cockpit off');
      kickPlayer();
    }
  }

  // M3b: once per layout/video change, verify the columns really are on screen; if YouTube's
  // DOM no longer fits our CSS, go native for this video (latched: no on/off loop).
  let geomRaf = 0;
  function checkGeometrySoon(els, ctxOn) {
    cancelAnimationFrame(geomRaf);
    geomRaf = requestAnimationFrame(() => {
      if (!active) return;
      const boxes = { player: els.player, stage: els.primary, conversation: conv, context: ctxOn ? els.secondaryInner : null };
      const bad = Object.entries(boxes).filter(([, el]) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return !(r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= window.innerWidth + 1);
      }).map(([k]) => k);
      if (!bad.length) return;
      geomLatch = flexy?.getAttribute('video-id') ?? '';
      warnOnce('geometry', `layout check failed (${bad.join(', ')} off screen); using the native layout for this video`);
      lastReason = 'geometry';
      deactivate();
    });
  }

  // One resize after each layout switch so the player re-measures its box.
  let kickRaf = 0;
  function kickPlayer() {
    cancelAnimationFrame(kickRaf);
    kickRaf = requestAnimationFrame(() => {
      kickRaf = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    });
  }

  // ---------- evaluation ----------
  function evaluate() {
    scheduled = 0;
    try {
      const f = document.querySelector(SEL.flexy);
      watchFlexy(f);
      const reason = gateReason(f);
      if (reason === 'no-flexy' && !bootGaveUp) {
        // Page still booting: provisional attribute (CSS needs a visible flexy, so nothing is locked).
        waitForFlexy();
        setAttr(root, 'data-uw-active', 'true');
        lastReason = 'pending';
        return;
      }
      if (reason === 'unsupported-layout') {
        warnOnce('unsupported', `unsupported YouTube layout variant (${UNSUPPORTED_ATTRS.filter((a) => f.hasAttribute(a)).join(', ')}); using the native layout`);
      }
      if (reason) { lastReason = reason; deactivate(); return; }
      const els = getEls(f);
      if (els.missing) {
        if (navigated) warnOnce('missing', `key elements missing (${els.missing.join(', ')}); using the native layout`);
        lastReason = 'missing';
        deactivate();
        return;
      }
      if (!dataReady(f)) {
        // S5: wait for this video's data; keep the current state (or the provisional attribute).
        if (!active) setAttr(root, 'data-uw-active', 'true');
        lastReason = active ? '' : 'pending';
        return;
      }
      activate(f, els);
    } catch (e) {
      console.error(TAG, 'evaluate failed', e);
      try { deactivate(); } catch (e2) { console.error(TAG, 'deactivate failed', e2); }
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = requestAnimationFrame(evaluate);
  }

  // ---------- observers (scoped, no polling) ----------
  function watchFlexy(f) {
    if (f === flexy) return;
    flexyObserver?.disconnect();
    flexy = f;
    if (!f) return;
    flexyObserver = new MutationObserver(schedule);
    flexyObserver.observe(f, { attributes: true, attributeFilter: FLEXY_ATTRS });
  }

  function waitForFlexy() {
    if (bootObserver) return;
    bootObserver = new MutationObserver(() => {
      if (!document.querySelector(SEL.flexy)) return;
      stopBootObserver();
      schedule();
    });
    bootObserver.observe(root, { childList: true, subtree: true });
  }

  function stopBootObserver() {
    bootObserver?.disconnect();
    bootObserver = null;
  }

  // Watch only direct children of the few containers whose content we rely on (+ the chat frame's
  // "collapsed" flag), so YouTube re-renders and chat open/close are re-synced.
  function observeStructure(els) {
    const targets = [els.columns, els.secondaryInner, els.below];
    const com = flexy.querySelector(SEL.comments) || moved.get('comments')?.ph.parentNode;
    if (com && com.parentNode) targets.push(com.parentNode === els.below ? com : com.parentNode);
    const meta = moved.get('description')?.ph.parentNode || first(flexy, SEL.description)?.parentNode;
    if (meta) targets.push(meta);
    const box = moved.get('info')?.ph.parentNode || flexy.querySelector(SEL.info)?.parentNode;
    if (box) targets.push(box);
    const frame = flexy.querySelector(SEL.chatFrame);
    if (frame) targets.push(frame);
    if (targets.length === observedStruct.length && targets.every((t, i) => t === observedStruct[i])) { observePanels(els); return; }
    disconnectStructure();
    structObserver = new MutationObserver(schedule);
    for (const t of new Set(targets)) {
      if (t === frame) structObserver.observe(t, { attributes: true, attributeFilter: ['collapsed'] });
      else structObserver.observe(t, { childList: true });
    }
    observedStruct = targets;
    observePanels(els);
  }

  function disconnectStructure() {
    structObserver?.disconnect();
    structObserver = null;
    observedStruct = [];
    panelObserver?.disconnect();
    panelObserver = null;
    observedPanels = null;
  }

  // When an engagement panel (chapters, transcript, ...) opens, bring it into view inside Context.
  function observePanels(els) {
    const panels = els.secondaryInner.querySelector(SEL.panels);
    if (!panels || panels === observedPanels) return;
    panelObserver?.disconnect();
    observedPanels = panels;
    panelObserver = new MutationObserver((records) => {
      if (!active || !settings.showContext) return;
      const opened = records.map((r) => r.target).find((t) =>
        t.localName === 'ytd-engagement-panel-section-list-renderer' &&
        t.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED');
      if (!opened) return;
      requestAnimationFrame(() => {
        const scroller = els.secondaryInner;
        const p = opened.getBoundingClientRect();
        const s = scroller.getBoundingClientRect();
        if (p.top >= s.top && p.bottom <= s.bottom) return;
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        scroller.scrollTo({ top: scroller.scrollTop + (p.top - s.top), behavior: smooth ? 'smooth' : 'auto' });
      });
    });
    panelObserver.observe(panels, { attributes: true, subtree: true, attributeFilter: ['visibility'] });
  }

  // ---------- settings & popup status ----------
  function applySettings(s) {
    settings.enabled = s.enabled !== false;
    settings.showContext = s.showContext !== false;
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (!('enabled' in changes) && !('showContext' in changes)) return;
    for (const k of ['enabled', 'showContext']) {
      if (k in changes) settings[k] = changes[k].newValue !== false;
    }
    schedule();
  });

  // S2: the popup asks why the layout is (not) active in this tab. No extra permission needed.
  // Single listener for both Watch and Shorts (reads shared isolated-world Shorts status) so
  // two content scripts never race to call sendResponse.
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.uw !== 'status') return;
    if (location.pathname === '/shorts' || location.pathname.startsWith('/shorts/')) {
      const st = globalThis.__uwShortsStatus;
      const sActive = Boolean(st?.active);
      sendResponse({
        active: sActive,
        reason: sActive ? '' : (st?.reason || 'pending'),
        mode: 'shorts',
      });
      return;
    }
    sendResponse({ active, reason: active ? '' : lastReason, mode: root.getAttribute('data-uw-mode') });
  });

  mql.addEventListener('change', schedule);
  document.addEventListener('fullscreenchange', schedule);
  window.addEventListener('yt-navigate-start', () => {
    pageDataSeen = false;
    bootGaveUp = false;
    schedule();
  });
  window.addEventListener('yt-navigate-finish', () => {
    navigated = true;
    if (!document.querySelector(SEL.flexy)) {
      // M3c: no watch page element after navigation -> drop the provisional state, stop waiting.
      bootGaveUp = true;
      stopBootObserver();
    }
    schedule();
  });
  window.addEventListener('yt-page-data-updated', () => { pageDataSeen = true; schedule(); });
  window.addEventListener('popstate', schedule);

  (async () => {
    try {
      applySettings(await chrome.storage.sync.get(DEFAULTS));
    } catch (e) {
      console.error(TAG, 'failed to read settings; using defaults', e);
    }
    evaluate();
  })();
})();
