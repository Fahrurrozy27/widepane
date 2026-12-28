// Evaluates qa/metrics.json against PRD acceptance criteria (as far as the harness can measure).
// Usage: node check.mjs   -> prints PASS/FAIL per check, writes ../check-report.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const qa = path.resolve(here, '..');
const M = JSON.parse(fs.readFileSync(path.join(qa, 'metrics.json'), 'utf8'));
const rows = [];
const check = (scenario, id, desc, ok, detail = '') => rows.push({ scenario, id, desc, ok: !!ok, detail });

const MAST = 56;
const inView = (r, m) => r && !r.hidden && r.x >= 0 && r.y >= 0 && r.x + r.w <= m.viewport[0] + 1 && r.y + r.h <= m.viewport[1] + 1;
const fills = (m) => m.video && m.player && Math.abs(m.video.w - m.player.w) <= 2 || (m.video && m.player && Math.abs(m.video.h - m.player.h) <= 2);
const dupOk = (m) => Object.fromEntries(m.duplicateIds).comments <= 1 && Object.fromEntries(m.duplicateIds).movie_player === 1 && Object.fromEntries(m.duplicateIds).chat <= 1;

function a1(name, m) {
  check(name, 'A1', 'active', m.active === 'true', `active=${m.active} mode=${m.mode}`);
  check(name, 'A1', 'no document scroll', m.docScrollable === false, `docScrollHeight=${m.docScrollHeight}`);
  check(name, 'A1', 'player fully visible', inView(m.player, m), JSON.stringify(m.player));
  check(name, 'F4', 'video fills player box', fills(m), `video=${JSON.stringify(m.video)}`);
  check(name, 'A1', 'title/owner/actions visible', inView(m.title, m) && inView(m.owner, m) && inView(m.actions, m));
}

for (const [name, r] of Object.entries(M)) {
  const m = r.metrics;
  if (!m) { check(name, '-', 'scenario ran', false, r.error); continue; }
  // verify.mjs collects with a loose /uw|ultrawatch|widepane/i regex (also matches random ad URLs containing "uw");
  // only messages that are really from the extension count here. Unattributed ones are listed as info.
  const extErr = (r.extErrors || []).filter((e) => /\[(WidePane|UltraWatch)\]|chrome-extension:\/\//.test(e));
  const other = (r.extErrors || []).length - extErr.length;
  check(name, 'A9', 'no extension console errors', !extErr.length, extErr.join(' | ') + (other ? ` (ignored ${other} non-extension message(s) matching /uw/)` : ''));
  check(name, 'A5', 'no duplicate key nodes', dupOk(m), JSON.stringify(m.duplicateIds));
  if (/^vod-(3440|2560|5120)(-light)?$/.test(name)) {
    a1(name, m);
    check(name, 'A1', '>= 4 comment threads visible', m.visibleCommentThreads >= 4, `visible=${m.visibleCommentThreads}`);
    check(name, 'A1', '>= 4 recommendations visible', m.visibleRecs >= 4, `visible=${m.visibleRecs}`);
    check(name, 'F2', 'conversation scrolls', m.convScroll && m.convScroll.height > m.convScroll.client);
    if (name === 'vod-5120') {
      const left = m.stage.x, right = m.viewport[0] - (m.context.x + m.context.w);
      check(name, 'F4', 'grid centred on 32:9', Math.abs(left - right) <= 4, `left=${left} right=${right}`);
    }
  }
  if (name === 'vod-3440' && r.afterScroll) {
    const s = r.afterScroll;
    check(name, 'A2', 'more comments loaded inside column', s.totalCommentThreads > m.totalCommentThreads, `${m.totalCommentThreads} -> ${s.totalCommentThreads}`);
    check(name, 'A2', 'player still visible after scroll', inView(s.player, s) && s.docScrollable === false, JSON.stringify(s.player));
  }
  if (/^live-/.test(name)) {
    a1(name, m);
    check(name, 'A3', 'mode live', m.mode === 'live', m.mode);
    const need = 0.9 * (m.viewport[1] - MAST);
    check(name, 'A3', 'chat height >= 90% (viewport - masthead)', m.chat && m.chat.h >= need, `chat.h=${m.chat?.h} need>=${Math.round(need)}`);
    check(name, 'A3', 'chat in conversation column', m.chat && m.conversation && Math.abs(m.chat.x - m.conversation.x) <= 2, `chat.x=${m.chat?.x} conv.x=${m.conversation?.x}`);
    if (!name.includes('nocontext')) {
      check(name, 'A3', 'recommendations visible', m.visibleRecs >= 1, `visible=${m.visibleRecs}`);
    }
  }
  if (name === 'replay-3440') {
    a1(name, m);
    check(name, 'A4', 'mode replay', m.mode === 'replay', m.mode);
    check(name, 'A4', 'chat in conversation column', m.chat && Math.abs(m.chat.x - m.conversation.x) <= 2);
    check(name, 'A4', 'comments in context column', m.comments && m.context && m.comments.x >= m.context.x && m.comments.y < m.related.y, `comments=${JSON.stringify(m.comments)} related.y=${m.related?.y}`);
  }
  if (name === 'vod-1920-native') {
    check(name, 'A8', 'inactive', m.active !== 'true', `active=${m.active}`);
    check(name, 'A8', 'no column markers', !m.stage && !m.conversation && !m.context);
    check(name, 'A8', 'page scrolls natively', m.docScrollable === true);
  }
  if (name === 'vod-3440-theater') {
    check(name, 'A6', 'inactive in theater', m.active !== 'true' && /\btheater\b/.test(m.flexyAttrs), `active=${m.active}`);
    const x = r.afterExitTheater;
    if (x) {
      check(name, 'A6', 'Cockpit back after leaving theater', x.active === 'true' && x.docScrollable === false && inView(x.player, x), `active=${x.active} player=${JSON.stringify(x.player)}`);
      check(name, 'A6', 'video fills player after theater', fills(x), `video=${JSON.stringify(x.video)}`);
    }
  }
  if (name === 'vod-3440-nocontext') {
    a1(name, m);
    check(name, 'F7', 'context hidden', !m.context || m.context.hidden || m.context.w === 0, JSON.stringify(m.context));
    check(name, 'F7', 'conversation widened (<= 800)', m.conversation && m.conversation.w > 720 && m.conversation.w <= 800, `conv.w=${m.conversation?.w}`);
  }
  if (name === 'vod-3440-off') {
    check(name, 'A7', 'inactive when disabled', m.active !== 'true' && !m.stage, `active=${m.active}`);
    check(name, 'A7', 'native page scroll', m.docScrollable === true);
  }
  if (name === 'vod-3440-spa') {
    a1(name, m);
    check(name, 'A5', 'still vod after SPA hops', m.mode === 'vod' || m.mode === 'replay' || m.mode === 'live', m.mode);
    check(name, 'A5', 'comments present after hops', m.totalCommentThreads > 0 || m.mode !== 'vod', `total=${m.totalCommentThreads}`);
  }
  if (name === 'vod-3440-playlist') {
    a1(name, m);
    check(name, 'A10', 'playlist panel inside context column', m.playlist && !m.playlist.hidden && m.context && m.playlist.x >= m.context.x, JSON.stringify(m.playlist));
  }
  if (name === 'chapters-3440') {
    a1(name, m);
    const p = m.openPanel;
    check(name, 'A10', 'opened panel visible inside context column', p && !p.hidden && m.context && p.x >= m.context.x - 1 && p.x + p.w <= m.context.x + m.context.w + 1 && p.y >= m.context.y - 1 && p.y < m.context.y + m.context.h, `panel=${JSON.stringify(p)} context=${JSON.stringify(m.context)}`);
  }
  if (name === 'spa-results-3440') {
    a1(name, m);
    check(name, 'A5', 'comments visible after SPA entry', m.visibleCommentThreads >= 4, `visible=${m.visibleCommentThreads}`);
    const off = r.switchedOff, on = r.switchedOn;
    if (off) {
      check(name, 'A5', 'back to results: inactive, no markers', off.active !== 'true' && !off.stage && !off.conversation, `active=${off.active}`);
      check(name, 'A5', 'back to results: no leftovers', off.uwWrappers === 0 && off.uwPlaceholders === 0, `wrappers=${off.uwWrappers} placeholders=${off.uwPlaceholders}`);
      check(name, 'A5', 'back to results: page scrolls natively', off.docScrollable === true);
    } else check(name, 'A5', 'back step ran', false);
    if (on) {
      check(name, 'A5', 'forward to watch: active again', on.active === 'true' && on.docScrollable === false && inView(on.player, on), `active=${on.active}`);
      check(name, 'F4', 'forward: video fills player', fills(on), `player=${JSON.stringify(on.player)} video=${JSON.stringify(on.video)}`);
      check(name, 'A5', 'forward: no duplicates, single wrapper', dupOk(on) && on.uwWrappers === 1, `${JSON.stringify(on.duplicateIds)} wrappers=${on.uwWrappers}`);
      check(name, 'A5', 'forward: comments visible', on.visibleCommentThreads >= 4, `visible=${on.visibleCommentThreads}`);
    } else check(name, 'A5', 'forward step ran', false);
  }
  if (name === 'vod-3440-toggle' || name === 'vod-3440-resize') {
    a1(name, m);
    const off = r.switchedOff, on = r.switchedOn;
    const id = name.endsWith('toggle') ? 'A7' : 'A8';
    if (off) {
      check(name, id, 'switched off: inactive & native', off.active !== 'true' && !off.stage && !off.conversation && off.docScrollable === true, `active=${off.active}`);
      check(name, id, 'switched off: nodes restored, no leftovers', off.commentsInBelow && off.descriptionInMeta && off.uwWrappers === 0 && off.uwPlaceholders === 0, `commentsInBelow=${off.commentsInBelow} descInMeta=${off.descriptionInMeta} wrappers=${off.uwWrappers} placeholders=${off.uwPlaceholders}`);
      check(name, id, 'switched off: no duplicates', dupOk(off), JSON.stringify(off.duplicateIds));
      check(name, 'F4', 'switched off: video fills native player', fills(off), `player=${JSON.stringify(off.player)} video=${JSON.stringify(off.video)}`);
    } else check(name, id, 'switch-off step ran', false);
    if (on) {
      check(name, id, 'switched on again: active', on.active === 'true' && on.docScrollable === false && inView(on.player, on), `active=${on.active}`);
      check(name, 'F4', 'switched on: video fills player', fills(on), `player=${JSON.stringify(on.player)} video=${JSON.stringify(on.video)}`);
      check(name, id, 'switched on: no duplicates, single wrapper', dupOk(on) && on.uwWrappers === 1, `wrappers=${on.uwWrappers}`);
      check(name, id, 'switched on: comments visible', on.visibleCommentThreads >= 4, `visible=${on.visibleCommentThreads}`);
    } else check(name, id, 'switch-on step ran', false);
  }
}

// ======================= QC Inspector additions =======================
// SKIP = could not be measured in this environment (reported, not counted as pass or fail).
const skip = (scenario, id, desc, detail = '') => rows.push({ scenario, id, desc, ok: null, skip: true, detail });
const parseC = (s) => { const m = s && s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const contrast = (fgS, bgS, baseS) => {
  const base = parseC(baseS) || { r: 255, g: 255, b: 255, a: 1 };
  let bg = parseC(bgS); let fg = parseC(fgS);
  if (!fg || !bg) return null;
  bg = over(bg, base); fg = over(fg, bg);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
};
const within = (r, box, tol = 2) => r && box && !r.hidden && !box.hidden && r.x >= box.x - tol && r.x + r.w <= box.x + box.w + tol && r.y >= box.y - tol && r.y + r.h <= box.y + box.h + tol;
const activeOk = (m) => m.active === 'true' && m.docScrollable === false && inView(m.player, m);

function metaRow(name, m, x) {
  check(name, 'K5', 'meta row on one line (no wrap)', x.topRow && !x.topRowWrapped, `topRow=${JSON.stringify(x.topRow)} kids=${JSON.stringify(x.topRowKids)}`);
  // scrollWidth overflow alone can come from YouTube's own hidden measuring buttons: if native YouTube (reference run,
  // extension disabled) overflows the same way, only the visible-button checks below are decisive.
  const ref = M['qc-ref-native-2400']?.qc?.base;
  const nativeAlso = ref && ref.actionsOverflow === true;
  check(name, 'K5', 'meta row does not overflow' + (nativeAlso ? ' (scrollWidth overflow also native -> judged on visible buttons)' : ''), (x.topRowOverflow === false && x.actionsOverflow === false) || nativeAlso, `topRowOverflow=${x.topRowOverflow} actionsOverflow=${x.actionsOverflow} nativeRef.actionsOverflow=${ref?.actionsOverflow}`);
  const stageR = m.stage ? m.stage.x + m.stage.w : m.viewport[0];
  const bad = (x.buttons || []).filter((b) => !b.r || b.r.hidden || b.r.x < 0 || b.r.x + b.r.w > stageR + 1 || b.r.y + b.r.h > m.viewport[1]);
  check(name, 'K5', 'all meta buttons inside stage & viewport', x.buttons?.length && !bad.length, `buttons=${x.buttons?.length} outside=${JSON.stringify(bad)}`);
  const sub = x.subscribe; const subR = sub && !sub.hidden ? sub.x + sub.w : 0;
  const overlap = (x.buttons || []).filter((b) => b.r && !b.r.hidden && b.r.x > (sub?.x ?? 0) + 2 && b.r.x < subR - 1 && !/subscribe/i.test(b.label + b.text));
  check(name, 'K5', 'action buttons do not overlap channel/subscribe', !overlap.length, JSON.stringify(overlap));
  check(name, 'K4', 'meta block exactly 116px', x.belowRect && x.belowRect.h === 116, JSON.stringify(x.belowRect));
  check(name, 'K4', 'title max 2 lines (h1 <= 56px)', x.titleH1 && x.titleH1.h <= 57, JSON.stringify(x.titleH1));
}
function themeChecks(name, x, minText = 4.5) {
  const v = x.uwVars || {};
  const empty = Object.entries(v).filter(([, val]) => !val).map(([k]) => k);
  check(name, 'F8', 'all --uw-c-* colour tokens resolve (YouTube vars exist)', x.uwVars && !empty.length, empty.length ? `unresolved: ${empty.join(', ')}` : JSON.stringify(v));
  const c = x.colors || {};
  const base = c.pageBg;
  if (c.headerBg) {
    const hb = parseC(c.headerBg);
    check(name, 'F9', 'sticky comments header has an opaque background', hb && hb.a === 1, `headerBg=${c.headerBg} pageBg=${base}`);
    const cr = contrast(c.headerText, c.headerBg, base);
    check(name, 'F8', `header text contrast >= ${minText}`, cr >= minText, `ratio=${cr} (${c.headerText} on ${c.headerBg})`);
  }
  if (c.commentText) { const cr = contrast(c.commentText, c.commentBg, base); check(name, 'F8', `comment text contrast >= ${minText}`, cr >= minText, `ratio=${cr} (${c.commentText} on ${c.commentBg})`); }
  if (c.descText) { const cr = contrast(c.descText, c.descBg, base); check(name, 'F8', `description text contrast >= ${minText}`, cr >= minText, `ratio=${cr} (${c.descText} on ${c.descBg})`); }
  const sb = c.convScrollbar || c.ctxScrollbar;
  if (sb && sb !== 'auto') { const thumb = sb.match(/rgba?\([^)]+\)/)?.[0]; const cr = contrast(thumb, base, base); check(name, 'F9', 'scrollbar thumb contrast >= 3:1 vs page', cr >= 3, `ratio=${cr} scrollbar-color=${sb}`); }
  else check(name, 'F9', 'scrollbar-color set on columns', false, `scrollbar-color=${sb}`);
}

for (const [name, r] of Object.entries(M)) {
  // generic QC guard for every active scenario: all three tracks inside the viewport; flags YouTube's
  // "side-rail" A/B layout (ytd-watch-flexy[side-rail-with-border|using-fixed-panel]) which broke Cockpit in one session.
  const gm = r.metrics;
  if (gm && gm.active === 'true' && gm.context) {
    const variant = /side-rail|using-fixed-panel|split-scroll/.test(gm.flexyAttrs || '');
    check(name, 'F1', `context column inside viewport${variant ? ' [YouTube side-rail layout variant detected]' : ''}`, !gm.context.hidden && gm.context.x + gm.context.w <= gm.viewport[0] + 1, `context=${JSON.stringify(gm.context)} vp=${gm.viewport}`);
  }
}

for (const [name, r] of Object.entries(M)) {
  if (!name.startsWith('qc-') || !r.metrics) continue;
  const m = r.metrics, x = r.qc?.base || {}, steps = r.qc?.steps || [];
  const st = (label) => steps.find((s) => s.label === label);
  if (name === 'qc-nocomments-3440') {
    a1(name, m);
    check(name, 'A10', 'scenario valid: video really has comments off (0 threads)', m.totalCommentThreads === 0, `threads=${m.totalCommentThreads} comments=${JSON.stringify(x.commentsEl)}`);
    check(name, 'A10', 'conversation column kept (>= 400px, K2)', m.conversation && m.conversation.w >= 400, JSON.stringify(m.conversation));
    check(name, 'A10', '"comments are turned off" message visible inside conversation column', x.commentsMsg?.vis && within(x.commentsMsg.r, m.conversation), `msg=${JSON.stringify(x.commentsMsg)} convKids=${JSON.stringify(x.convKids)}`);
    check(name, 'A1', '>= 4 recommendations visible', m.visibleRecs >= 4, `visible=${m.visibleRecs}`);
    themeChecks(name, x);
  }
  if (name.startsWith('qc-hidechat-')) {
    a1(name, m);
    const h = st('chat-hidden'), s = st('chat-shown');
    check(name, 'K11', 'native hide-chat control found & clicked', r.qc.hideMethod && !/^no-/.test(r.qc.hideMethod), r.qc.hideMethod);
    if (h) {
      check(name, 'K11', 'chat collapsed after hide', h.x.chatCollapsed === true, `collapsed=${h.x.chatCollapsed} mode=${h.m.mode} flexy=${h.m.flexyAttrs}`);
      check(name, 'K11', 'layout intact after hide (active, no page scroll, player visible)', activeOk(h.m), `active=${h.m.active} docScroll=${h.m.docScrollable}`);
      check(name, 'K11', 'user can re-open chat: some visible "Show chat"/"Open panel" control', (h.x.chatReopen || []).some((b) => b.vis), `reopen=${JSON.stringify(h.x.chatReopen)}`);
      // Backlog M1 (orchestrator-approved): YouTube no longer renders ytd-live-chat-frame #show-hide-button (see REF SKIP),
      // so the re-open control may be either that button or the native "Live chat - Open panel" teaser button,
      // and it must sit inside the conversation column within its top 160px.
      const reopen = (h.x.chatReopen || []).filter((b) => b.vis && b.r && !b.r.hidden);
      const ctl = (h.x.showHide?.vis ? [{ r: h.x.showHide.r, text: 'show-hide-button' }] : []).concat(reopen);
      const conv = h.m.conversation;
      const atTop = conv && ctl.find((b) => b.r.x >= conv.x - 2 && b.r.x + b.r.w <= conv.x + conv.w + 2 && b.r.y >= conv.y - 2 && b.r.y + b.r.h <= conv.y + 160);
      check(name, 'K11', '"Show chat"/"Open panel" control visible at top of conversation column (<= 160px)', !!atTop, `controls=${JSON.stringify(ctl)} conv=${JSON.stringify(conv)} chatContainer=${JSON.stringify(h.x.chatContainer)}`);
      if (name.includes('replay')) check(name, 'A4', 'replay: comments still in context after hiding chat', h.m.comments && h.m.context && h.m.comments.x >= h.m.context.x, JSON.stringify(h.m.comments));
    } else check(name, 'K11', 'hide step ran', false);
    if (s) {
      const need = 0.9 * (s.m.viewport[1] - MAST);
      check(name, 'A3', 'chat back at full height after re-open ("Show chat" / teaser "Open panel")', s.x.chatCollapsed === false && s.m.chat && s.m.chat.h >= need && Math.abs(s.m.chat.x - s.m.conversation.x) <= 2, `method=${r.qc.showMethod} chat=${JSON.stringify(s.m.chat)} need>=${Math.round(need)}`);
      check(name, 'K11', 'after re-open: teaser card returned to its native place', s.m.teaserIn !== 'conversation', `teaserIn=${s.m.teaserIn}`);
    } else check(name, 'A3', 'show step ran', false);
  }
  if (['qc-vod-2400', 'qc-live-2400', 'qc-vod-2752', 'qc-vod-2560-light'].includes(name)) {
    a1(name, m);
    const left = m.stage.x, right = m.viewport[0] - (m.context.x + m.context.w);
    check(name, 'F4', 'grid fits inside 24px page padding (no track overflow)', left >= 23 && right >= 23, `left=${left} right=${right} stage=${m.stage.w} conv=${m.conversation.w} ctx=${m.context.w}`);
    metaRow(name, m, x);
    if (!name.includes('live')) {
      check(name, 'A1', '>= 4 comment threads visible', m.visibleCommentThreads >= 4, `visible=${m.visibleCommentThreads}`);
      check(name, 'A1', '>= 4 recommendations visible', m.visibleRecs >= 4, `visible=${m.visibleRecs}`);
    } else {
      const need = 0.9 * (m.viewport[1] - MAST);
      check(name, 'A3', 'chat height >= 90% (viewport - masthead)', m.chat && m.chat.h >= need, `chat.h=${m.chat?.h}`);
    }
    if (name.endsWith('light')) check(name, 'F8', 'light theme really active (no html[dark])', x.dark === false, `dark=${x.dark}`);
    themeChecks(name, x);
  }
  if (name === 'qc-spa10-3440') {
    const hops = steps.filter((s) => /^hop/.test(s.label));
    check(name, 'A5', '10 SPA hops executed', hops.length === 10 && hops.every((s) => !s.error), `hops=${hops.length} ${JSON.stringify(steps.filter((s) => s.error))}`);
    let vodWithComments = 0;
    for (const s of steps) {
      if (s.error) continue;
      const { m: sm, x: sx } = s;
      const tag = `[${s.label}]`;
      check(name, 'A5', `${tag} URL = expected video = flexy video-id`, sx.urlV === s.expectedV && sx.flexyVid === sx.urlV, `url=${sx.urlV} expected=${s.expectedV} flexy=${sx.flexyVid}`);
      check(name, 'A5', `${tag} Cockpit active & intact`, activeOk(sm) && fills(sm), `active=${sm.active} mode=${sm.mode} player=${JSON.stringify(sm.player)}`);
      check(name, 'A5', `${tag} no duplicates / single wrapper / <=5 unique placeholders`, dupOk(sm) && sm.uwWrappers === 1 && sm.uwPlaceholders <= 5 && sm.duplicatePlaceholders === 0, `${JSON.stringify(sm.duplicateIds)} wrappers=${sm.uwWrappers} placeholders=${sm.uwPlaceholders} dupPh=${sm.duplicatePlaceholders} keys=${JSON.stringify(sm.uwPlaceholderKeys)}`);
      if (sm.mode === 'vod') {
        const commentsOff = !!sx.commentsMsg?.vis;
        const zeroThreadsNative = !commentsOff && sm.totalCommentThreads === 0 && sx.commentsEl?.parent === 'uw-conversation' && /\b[01] Comments?\b/.test(sx.commentsEl.text || '');
        if (commentsOff || zeroThreadsNative) {
          check(name, 'A5', `${tag} no stale comments on ${commentsOff ? 'comments-off' : '0-thread'} video`, sx.commentVids.length === 0, `ids=${[...new Set(sx.commentVids)].join(',')} msg=${sx.commentsMsg?.text || sx.commentsEl?.text?.slice(0, 40)}`);
          check(name, 'A5', `${tag} comments block inside conversation column`, sm.comments && sm.conversation && Math.abs(sm.comments.x - sm.conversation.x) <= 2 && (!commentsOff || within(sx.commentsMsg.r, sm.conversation)), `comments=${JSON.stringify(sm.comments)} msg=${JSON.stringify(sx.commentsMsg)}`);
        } else {
          const okIds = sx.commentVids.length > 0 && sx.commentVids.every((v) => v === sx.urlV);
          if (okIds && sm.visibleCommentThreads >= 1) vodWithComments++;
          check(name, 'A5', `${tag} comments belong to current video`, okIds, `ids=${[...new Set(sx.commentVids)].join(',')} n=${sx.commentVids.length} url=${sx.urlV} commentsInBelow=${sm.commentsInBelow}`);
          check(name, 'A5', `${tag} comments inside conversation column`, sm.comments && sm.conversation && Math.abs(sm.comments.x - sm.conversation.x) <= 2 && sm.visibleCommentThreads >= 1, `comments=${JSON.stringify(sm.comments)} visible=${sm.visibleCommentThreads}`);
        }
      }
      if (s.convTopAfterNav != null && /^hop/.test(s.label)) check(name, 'K-6', `${tag} conversation scrolled back to top on new video`, s.convTopAfterNav === 0, `scrollTop after nav=${s.convTopAfterNav}`);
    }
    check(name, 'A5', 'at least 4 VOD hops loaded current-video comments', vodWithComments >= 4, `vodWithComments=${vodWithComments}`);
  }
  if (name === 'qc-fullscreen-3440') {
    const f = steps.find((s) => s.label.startsWith('fullscreen-') && s.label !== 'fullscreen-exit'), e = st('fullscreen-exit');
    if (f && f.x.fullscreenElement) {
      check(name, 'A6', `fullscreen entered (${f.method}) -> Cockpit inactive`, f.m.active !== 'true' && !f.m.stage && !f.m.conversation, `fsEl=${f.x.fullscreenElement} active=${f.m.active} vp=${f.m.viewport} flexy=${f.m.flexyAttrs}`);
      check(name, 'A6', 'fullscreen: video fills player (native)', fills(f.m), `player=${JSON.stringify(f.m.player)} video=${JSON.stringify(f.m.video)}`);
    } else skip(name, 'A6', 'fullscreen could not be entered in headless Chrome', `fKeyFailed=${r.qc.fKeyFailed} requestFullscreen=${r.qc.requestFullscreenResult}`);
    if (e) {
      check(name, 'A6', 'after leaving fullscreen: Cockpit back & video fills', activeOk(e.m) && fills(e.m) && e.m.uwWrappers === 1 && dupOk(e.m), `active=${e.m.active} player=${JSON.stringify(e.m.player)} video=${JSON.stringify(e.m.video)}`);
    }
  }
  if (name === 'qc-miniplayer-3440') {
    const mi = st('miniplayer'), ex = st('miniplayer-expanded');
    if (mi && (mi.x.path !== '/watch' || mi.x.flexyHidden)) {
      check(name, 'A6', 'miniplayer: Cockpit off, nothing left behind', mi.m.active !== 'true' && !mi.m.stage && mi.m.uwWrappers === 0 && mi.m.uwPlaceholders === 0, `path=${mi.x.path} active=${mi.m.active} wrappers=${mi.m.uwWrappers} placeholders=${mi.m.uwPlaceholders}`);
      check(name, 'A6', 'miniplayer visible (native)', mi.x.miniplayerVisible, JSON.stringify(mi.x.miniplayer));
    } else skip(name, 'A6', 'miniplayer did not open via "i" key', `path=${mi?.x.path} flexyHidden=${mi?.x.flexyHidden}`);
    if (ex) {
      check(name, 'A6', 'miniplayer expanded: Cockpit back, video fills, single wrapper', ex.x.path === '/watch' && activeOk(ex.m) && fills(ex.m) && ex.m.uwWrappers === 1 && dupOk(ex.m), `path=${ex.x.path} active=${ex.m.active} player=${JSON.stringify(ex.m.player)} video=${JSON.stringify(ex.m.video)}`);
      check(name, 'A6', 'miniplayer expanded: comments visible', ex.m.visibleCommentThreads >= 4, `visible=${ex.m.visibleCommentThreads}`);
    }
  }
  if (name === 'qc-perf-3440') {
    const q = r.qc;
    check(name, 'NFR', 'idle 8s: no node moves / data-uw flips / synthetic resizes (no feedback loop)', q.idle && q.idle.moves === 0 && q.idle.uwAttr === 0 && q.idle.resize === 0, JSON.stringify(q.idle));
    check(name, 'NFR', 'infinite comment loading: no node moves / data-uw flips', q.duringScroll && q.duringScroll.moves === 0 && q.duringScroll.uwAttr === 0, JSON.stringify(q.duringScroll));
    const b = st('desc-before'), a = st('desc-expanded');
    if (b && a) {
      check(name, 'NFR', 'description "...more" expands natively inside its column', q.descExpandClick === 'clicked' && a.descH > b.descH + 20, `click=${q.descExpandClick} h ${b.descH} -> ${a.descH}`);
      check(name, 'NFR', 'expanding description does not move the stage / page', JSON.stringify(a.m.player) === JSON.stringify(b.m.player) && a.m.docScrollable === false, `player ${JSON.stringify(b.m.player)} -> ${JSON.stringify(a.m.player)}`);
    }
    const off = st('rapid-off'), on = st('rapid-on');
    if (off) check(name, 'A7', 'after rapid toggling -> OFF: native, nodes restored, no leftovers', off.m.active !== 'true' && off.m.commentsInBelow && off.m.descriptionInMeta && off.m.uwWrappers === 0 && off.m.uwPlaceholders === 0 && off.x.htmlOverflow !== 'hidden' && off.x.columnsDisplay !== 'grid', `active=${off.m.active} commentsInBelow=${off.m.commentsInBelow} desc=${off.m.descriptionInMeta} wrappers=${off.m.uwWrappers} ph=${off.m.uwPlaceholders} htmlOverflow=${off.x.htmlOverflow} columns=${off.x.columnsDisplay}`);
    if (on) check(name, 'A7', 'after rapid toggling -> ON: Cockpit correct', activeOk(on.m) && fills(on.m) && on.m.uwWrappers === 1 && dupOk(on.m) && on.m.visibleCommentThreads >= 4, `active=${on.m.active} wrappers=${on.m.uwWrappers} visible=${on.m.visibleCommentThreads}`);
  }
  if (name === 'qc-ref-native-hidechat-3440') {
    const h = st('chat-hidden'), s = st('chat-shown');
    check(name, 'REF', 'native reference: extension inactive', m.active !== 'true', `active=${m.active}`);
    if (h) {
      check(name, 'REF', 'native: a visible control to re-open chat exists after hiding it', (h.x.chatReopen || []).some((b) => b.vis), `method=${r.qc.hideMethod} reopen=${JSON.stringify(h.x.chatReopen)}`);
      skip(name, 'REF', 'native: legacy ytd-live-chat-frame #show-hide-button is NOT shown by current YouTube (info)', `showHide=${JSON.stringify(h.x.showHide)}`);
    }
  }
  if (name === 'qc-live-path-3440') {
    check(name, 'A3', `/live/<id> share link: Cockpit active (final path ${x.path})`, activeOk(m) && m.mode === 'live', `path=${x.path} active=${m.active} mode=${m.mode} flexyHidden=${x.flexyHidden}`);
  }
  if (name === 'qc-live-to-vod-3440') {
    const l = st('live'), v = st('vod-after-live');
    if (l) check(name, 'A5', 'start: live mode', l.m.mode === 'live', l.m.mode);
    if (v) {
      check(name, 'A5', 'live -> results -> vod (SPA): mode vod, Cockpit intact', v.x.path === '/watch' && v.m.mode === 'vod' && activeOk(v.m) && fills(v.m), `path=${v.x.path} mode=${v.m.mode} flexy=${v.m.flexyAttrs}`);
      check(name, 'A5', 'live -> vod: comments visible in conversation column, no stale chat', v.m.visibleCommentThreads >= 4 && v.m.comments && Math.abs(v.m.comments.x - v.m.conversation.x) <= 2 && (!v.m.chat || v.m.chat.hidden), `visible=${v.m.visibleCommentThreads} chat=${JSON.stringify(v.m.chat)}`);
      check(name, 'A5', 'live -> vod: no duplicates, single wrapper', dupOk(v.m) && v.m.uwWrappers === 1, `${JSON.stringify(v.m.duplicateIds)} wrappers=${v.m.uwWrappers}`);
    }
  }
}

// ======================= Iteration 2 (qa/backlog.md M1-M8, S1-S5) =======================
{
  const extDir = path.resolve(qa, '..', 'extension');
  const read = (f) => fs.readFileSync(path.join(extDir, f));
  const V = (n) => M[n]?.metrics;
  const r0 = (n) => M[n];
  const near = (a, b, tol = 1) => typeof a === 'number' && Math.abs(a - b) <= tol;

  // ---- static checks ----
  const css = read('content.css').toString('utf8');
  check('static', 'M3', 'page scroll lock requires a visible watch page (selector has :has(ytd-watch-flexy...))',
    /html\[data-uw-active="true"\]:has\(ytd-watch-flexy[^{]*\{\s*overflow:\s*hidden/.test(css) &&
    !/html\[data-uw-active="true"\]\s*(,|body\s*[,{]|\{)/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')),
    'overflow:hidden on html/body only under html[data-uw-active="true"]:has(ytd-watch-flexy:not([theater]):not([fullscreen]):not([hidden]))');
  const popupHtml = read('popup/popup.html').toString('utf8');
  const popupVisibleText = popupHtml.replace(/<[^>]+>/g, ' ');
  const jargonRe = /cockpit|context|rasio|≥|px/gi;
  const jargon = popupVisibleText.match(jargonRe);
  check('static', 'M7', 'popup.html has no jargon (Cockpit, Context, px, rasio, ≥)', !jargon, jargon ? `found: ${[...new Set(jargon)].join(', ')}` : 'clean');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const textFiles = walk(extDir).filter((f) => /\.(js|css|html|json|md)$/.test(f));
  const bom = textFiles.filter((f) => { const b = fs.readFileSync(f); return b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf; });
  const moji = textFiles.filter((f) => /\u00e2\u20ac|\u00c2/.test(fs.readFileSync(f, 'utf8')));
  check('static', 'M8', 'extension/** saved as UTF-8 without BOM', !bom.length, bom.map((f) => path.relative(extDir, f)).join(', ') || `${textFiles.length} files`);
  check('static', 'M8', 'no mojibake (â€ / Â) in extension/**', !moji.length, moji.map((f) => path.relative(extDir, f)).join(', ') || 'clean');
  const manifest = JSON.parse(read('manifest.json').toString('utf8'));
  check('static', 'S2', 'manifest permissions=["storage"], version=1.2.0, default_locale="en", minimum_chrome_version="123"',
    JSON.stringify(manifest.permissions) === '["storage"]' &&
    !manifest.host_permissions &&
    manifest.version === '1.2.0' &&
    manifest.default_locale === 'en' &&
    manifest.minimum_chrome_version === '123' &&
    manifest.name === '__MSG_extName__' &&
    manifest.description === '__MSG_extDescription__' &&
    manifest.action?.default_title === 'WidePane',
    `permissions=${JSON.stringify(manifest.permissions)} version=${manifest.version} locale=${manifest.default_locale} minChrome=${manifest.minimum_chrome_version}`);

  // ---- i18n locale checks (_locales/en & _locales/id) ----
  const locEn = JSON.parse(read('_locales/en/messages.json').toString('utf8'));
  const locId = JSON.parse(read('_locales/id/messages.json').toString('utf8'));
  const enKeys = Object.keys(locEn).sort();
  const idKeys = Object.keys(locId).sort();
  const missingInId = enKeys.filter((k) => !(k in locId));
  const missingInEn = idKeys.filter((k) => !(k in locEn));
  const emptyVals = [...enKeys.map((k) => ['en', k, locEn[k]?.message]), ...idKeys.map((k) => ['id', k, locId[k]?.message])]
    .filter(([, , v]) => typeof v !== 'string' || !v.trim());
  check('static', 'I18N', '_locales en/id key parity & non-empty messages', !missingInId.length && !missingInEn.length && !emptyVals.length,
    `keys=${enKeys.length} missingInId=${missingInId.join(',')} missingInEn=${missingInEn.join(',')} empty=${emptyVals.length}`);
  check('static', 'I18N', 'extName <= 75 chars (en & id)',
    (locEn.extName?.message?.length ?? 999) <= 75 && (locId.extName?.message?.length ?? 999) <= 75,
    `en=${locEn.extName?.message?.length} id=${locId.extName?.message?.length}`);
  check('static', 'I18N', 'extDescription <= 132 chars (en & id)',
    (locEn.extDescription?.message?.length ?? 999) <= 132 && (locId.extDescription?.message?.length ?? 999) <= 132,
    `en=${locEn.extDescription?.message?.length} id=${locId.extDescription?.message?.length}`);
  const locJargon = [...enKeys.map((k) => `en.${k}:${locEn[k]?.message}`), ...idKeys.map((k) => `id.${k}:${locId[k]?.message}`)]
    .filter((entry) => /cockpit|context|rasio|≥|px/i.test(entry.slice(entry.indexOf(':') + 1)));
  check('static', 'M7', '_locales en/id have zero jargon (Cockpit, Context, px, rasio, ≥)', !locJargon.length, locJargon.join(' | ') || 'clean');

  // ---- S2 popup status (qa/popup-metrics.json written by popup-shot.mjs) ----
  let P = null;
  try { P = JSON.parse(fs.readFileSync(path.join(qa, 'popup-metrics.json'), 'utf8')); } catch { /* not run */ }
  if (P) {
    const enP = P.en || P;
    check('popup', 'S2', 'EN watch tab (3440x1300) -> "Active on this tab"', enP.statusWatch === 'Active on this tab', `status="${enP.statusWatch}"`);
    check('popup', 'S2', 'EN non-YouTube tab -> "Open a YouTube video or Short"', enP.statusOther === 'Open a YouTube video or Short', `status="${enP.statusOther}"`);
    check('popup', 'S2', 'EN popup console: 0 errors', !(enP.errors || []).length, (enP.errors || []).join(' | '));
    check('popup', 'M7', 'EN popup labels in plain language (WidePane, 3 toggles, zero jargon)',
      /WidePane/.test(enP.text) && /Ultrawide layout/.test(enP.text) && /Show recommendations column/.test(enP.text) && /Shorts wide layout/.test(enP.text) && !/Reel Filmstrip|\bStory\b/i.test(enP.text),
      enP.text?.slice(0, 220));
    check('popup', 'M7', 'EN popup has 3rd toggle #enableShorts', enP.hasShortsToggle === true, `hasShortsToggle=${enP.hasShortsToggle}`);
    check('popup', 'M7', 'EN popup height <= 290px', enP.height <= 290, `height=${enP.height}`);

    const idP = P.id;
    if (idP) {
      check('popup', 'I18N', 'ID watch tab (3440x1300) -> "Aktif di tab ini"', idP.statusWatch === 'Aktif di tab ini', `status="${idP.statusWatch}" uiLang=${idP.uiLang}`);
      check('popup', 'I18N', 'ID non-YouTube tab -> "Buka video atau Shorts di YouTube"', idP.statusOther === 'Buka video atau Shorts di YouTube', `status="${idP.statusOther}"`);
      check('popup', 'I18N', 'ID popup console: 0 errors', !(idP.errors || []).length, (idP.errors || []).join(' | '));
      check('popup', 'I18N', 'ID popup labels in Bahasa Indonesia (WidePane, 3 toggles, zero jargon)',
        /WidePane/.test(idP.text) && /Tata letak layar lebar/.test(idP.text) && /Tampilkan kolom rekomendasi/.test(idP.text) && /Tata letak Shorts lebar/.test(idP.text) && !/Reel Filmstrip|Shorts Studio/i.test(idP.text),
        idP.text?.slice(0, 220));
      check('popup', 'I18N', 'ID popup has 3rd toggle #enableShorts', idP.hasShortsToggle === true, `hasShortsToggle=${idP.hasShortsToggle}`);
      check('popup', 'I18N', 'ID popup height <= 290px', idP.height <= 290, `height=${idP.height}`);
    } else {
      check('popup', 'I18N', 'ID locale check ran (qa/popup-metrics.json.id)', false, 'run: node popup-shot.mjs');
    }
  } else check('popup', 'S2', 'popup-shot.mjs ran (qa/popup-metrics.json)', false, 'run: node popup-shot.mjs');

  // ---- M4 / M5: one set of widths for every mode; tracks unchanged at the main viewports ----
  const tracks = (m) => m && m.stage && m.conversation && m.context ? `${m.stage.w}/${m.conversation.w}/${m.context.w}` : JSON.stringify([m?.stage, m?.conversation, m?.context]);
  for (const [n, want] of [['vod-3440', [1948, 720, 560]], ['vod-2560', [1326, 632, 517]], ['vod-5120', [2020, 720, 560]], ['live-3440', [1948, 720, 560]], ['live-2560', [1326, 632, 517]]]) {
    const m = V(n);
    if (!m) continue;
    check(n, n.startsWith('live') ? 'M5' : 'M4', `tracks stage/conv/ctx = ${want.join('/')}`, m.stage && near(m.stage.w, want[0]) && near(m.conversation?.w, want[1]) && near(m.context?.w, want[2]), tracks(m));
  }
  if (V('live-3440') && V('vod-3440')) {
    const l = V('live-3440'), v = V('vod-3440');
    check('live-3440', 'M5', 'no grid shift vod <-> live (same stage.x), chat width = conversation width', l.stage?.x === v.stage?.x && l.chat && near(l.chat.w, l.conversation.w), `stage.x live=${l.stage?.x} vod=${v.stage?.x} chat.w=${l.chat?.w} conv.w=${l.conversation?.w}`);
  }
  if (V('live-3440-nocontext')) {
    const m = V('live-3440-nocontext');
    a1('live-3440-nocontext', m);
    const need = 0.9 * (m.viewport[1] - MAST);
    check('live-3440-nocontext', 'M5', 'F7 live: conversation & chat 800px, full height', m.mode === 'live' && near(m.conversation?.w, 800) && m.chat && near(m.chat.w, 800) && m.chat.h >= need && near(m.chat.x, m.conversation.x, 2), `conv=${JSON.stringify(m.conversation)} chat=${JSON.stringify(m.chat)}`);
    check('live-3440-nocontext', 'F7', 'context hidden', !m.context, JSON.stringify(m.context));
  }
  for (const n of ['qc-vod-2400', 'qc-live-2400']) {
    const m = V(n);
    if (!m?.stage || !m.context) continue;
    const left = m.stage.x, right = m.viewport[0] - (m.context.x + m.context.w);
    check(n, 'M4', 'grid inside the 24px padding on both sides (left = right = 24)', near(left, 24) && near(right, 24), `left=${left} right=${right} tracks=${tracks(m)}`);
  }

  // ---- M6: description next to the video in vod; top of Context in chat modes ----
  for (const n of ['vod-3440', 'vod-2560', 'vod-3440-light', 'vod-3440-nocontext', 'qc-vod-2400']) {
    const m = V(n);
    if (!m) continue;
    check(n, 'M6', 'vod: description card = first block of the conversation column, above the first comment', m.descIn === 'conversation' && m.description && m.firstThread && near(m.description.y, m.conversation.y, 2) && m.description.y < m.firstThread.y && near(m.description.x, m.conversation.x, 2), `descIn=${m.descIn} desc=${JSON.stringify(m.description)} conv.y=${m.conversation?.y} firstThread=${JSON.stringify(m.firstThread)}`);
  }
  for (const [n, min] of [['vod-3440', 6], ['vod-2560', 4]]) {
    const m = V(n);
    if (m) check(n, 'M6', `>= ${min} comments visible with the description above them`, m.visibleCommentThreads >= min, `visible=${m.visibleCommentThreads}`);
  }
  for (const n of ['live-3440', 'replay-3440']) {
    const m = V(n);
    if (m) check(n, 'M6', 'chat mode: description at the top of Context', m.descIn === 'context' && m.description && m.context && near(m.description.y, m.context.y, 2), `descIn=${m.descIn} desc=${JSON.stringify(m.description)}`);
  }

  // ---- S1: density (whitespace only) ----
  if (V('vod-3440')) {
    const m = V('vod-3440'), d = m.density || {};
    check('vod-3440', 'S1', '>= 7 comments visible (with description above)', m.visibleCommentThreads >= 7, `visible=${m.visibleCommentThreads}`);
    if (d.oneLinePitches?.length) check('vod-3440', 'S1', 'one-line thread (no replies) pitch <= 80px', d.oneLinePitches.every((p) => p <= 80), `pitches=${d.oneLinePitches.join(',')}`);
    else skip('vod-3440', 'S1', 'one-line thread pitch', 'no one-line comment without replies visible in this run (live YouTube data)');
    check('vod-3440', 'S1', 'like/dislike/reply click targets >= 32px', d.minActionBtnH >= 32, `min=${d.minActionBtnH}`);
    if (r0('vod-3440')?.afterScroll?.density?.oneLinePitches?.length) {
      const p = r0('vod-3440').afterScroll.density.oneLinePitches;
      check('vod-3440', 'S1', 'one-line thread pitch <= 80px (after scrolling)', p.every((x) => x <= 80), `pitches=${p.join(',')}`);
    }
  }

  // ---- S4: recommendation titles <= 2 lines ----
  for (const n of ['vod-3440', 'vod-3440-light', 'qc-vod-2400', 'live-3440']) {
    const m = V(n);
    if (m && m.maxRecTitleH != null) check(n, 'S4', 'recommendation titles max 2 lines (<= 40px)', m.maxRecTitleH <= 41, `maxTitleH=${m.maxRecTitleH} visibleRecs=${m.visibleRecs}`);
  }
  if (V('vod-3440')) check('vod-3440', 'S4', 'visible recommendations >= v1.0 (10)', V('vod-3440').visibleRecs >= 10, `visible=${V('vod-3440').visibleRecs}`);

  // ---- S3: merch shelf / info panel moved to Context and back ----
  if (V('live-3440')) {
    const m = V('live-3440');
    if (m.merch && !m.merch.hidden) check('live-3440', 'S3', 'merch shelf visible inside the Context column', m.merchIn === 'context' && m.context && m.merch.x >= m.context.x - 1 && m.merch.x + m.merch.w <= m.context.x + m.context.w + 1, `merch=${JSON.stringify(m.merch)} in=${m.merchIn}`);
    else skip('live-3440', 'S3', 'merch shelf in Context', `YouTube served no merch shelf this run (merch=${JSON.stringify(m.merch)})`);
    check('live-3440', 'S3', 'info panel container moved to Context', m.infoIn === 'context', `infoIn=${m.infoIn}`);
  }
  {
    const r = M['live-3440-toggle'];
    if (r?.metrics) {
      a1('live-3440-toggle', r.metrics);
      const off = r.switchedOff, on = r.switchedOn;
      if (off) {
        check('live-3440-toggle', 'S3', 'OFF: merch shelf + info panel back below the video', off.active !== 'true' && (off.merchIn === 'below' || off.merchIn === null) && off.infoIn === 'below' && off.descriptionInMeta && off.uwPlaceholders === 0, `merchIn=${off.merchIn} infoIn=${off.infoIn} desc=${off.descriptionInMeta} ph=${off.uwPlaceholders}`);
        check('live-3440-toggle', 'A7', 'OFF: chat back in the native sidebar', off.chat && !off.chat.hidden && off.chat.w < 720, `chat=${JSON.stringify(off.chat)}`);
      } else check('live-3440-toggle', 'A7', 'switch-off step ran', false);
      if (on) {
        check('live-3440-toggle', 'A7', 'ON again: live layout, chat full height in conversation column', on.active === 'true' && on.mode === 'live' && on.chat && on.chat.h >= 0.9 * (on.viewport[1] - MAST) && near(on.chat.x, on.conversation.x, 2), `mode=${on.mode} chat=${JSON.stringify(on.chat)}`);
        if (on.merch && !on.merch.hidden) check('live-3440-toggle', 'S3', 'ON again: merch shelf in Context', on.merchIn === 'context', `merchIn=${on.merchIn}`);
      } else check('live-3440-toggle', 'A7', 'switch-on step ran', false);
    }
  }

  // ---- S5: live pages start in their final mode; comments never pass through the conversation column ----
  for (const n of ['qc-hidechat-live-3440', 'qc-live-2400', 'qc-hidechat-replay-3440', 'live-3440', 'live-2560']) {
    const r = M[n];
    if (!r?.metrics) continue;
    const log = r.extLog || [];
    const firstOn = log.find((l) => /Cockpit on/.test(l));
    if (log.length) check(n, 'S5', 'first layout log line is already the chat mode', firstOn && /Cockpit on \((live|replay)/.test(firstOn) && log.indexOf(firstOn) === log.findIndex((l) => /Cockpit (on|off)/.test(l)), `first=${firstOn} log=${log.slice(0, 3).join(' / ')}`);
    if (r.commentMovesToConv != null) check(n, 'S5', '0 moves of ytd-comments into the conversation column', r.commentMovesToConv === 0, `moves=${r.commentMovesToConv}`);
  }

  // ---- M3: fallback for unknown layouts ----
  {
    const r = M['qc-variant-sim-3440'];
    if (r?.qc) {
      const st = (l) => r.qc.steps.find((s) => s.label === l);
      const on = st('variant-on'), on1 = st('variant-on-1s'), off = st('variant-off');
      check('qc-variant-sim-3440', 'M3', 'baseline active before the variant attribute', r.metrics.active === 'true', `active=${r.metrics.active}`);
      if (on) check('qc-variant-sim-3440', 'M3', 'side-rail attribute -> native within 1 frame (inactive, html not locked)', on.m.active !== 'true' && on.x.htmlOverflow !== 'hidden' && on.x.columnsDisplay !== 'grid' && on.m.uwWrappers === 0, `active=${on.m.active} htmlOverflow=${on.x.htmlOverflow} columns=${on.x.columnsDisplay}`);
      if (on1) check('qc-variant-sim-3440', 'M3', 'still native 1s later (no flip-flop)', on1.m.active !== 'true', `active=${on1.m.active}`);
      const warns = (r.extLog || []).filter((l) => l.startsWith('warn'));
      check('qc-variant-sim-3440', 'M3', 'exactly 1 warning line (unsupported layout)', warns.length === 1 && /unsupported/.test(warns[0]), warns.join(' | '));
      if (off) check('qc-variant-sim-3440', 'M3', 'attribute removed -> layout active again', activeOk(off.m) && fills(off.m) && off.m.uwWrappers === 1, `active=${off.m.active}`);
    } else if (M['qc-variant-sim-3440']) check('qc-variant-sim-3440', 'M3', 'scenario ran', false, M['qc-variant-sim-3440'].error);
  }
  {
    const r = M['qc-geom-break-3440'];
    if (r?.qc) {
      const s = r.qc.steps.find((x) => x.label === 'geom-after-5s');
      const log = r.extLog || [];
      const warns = log.filter((l) => l.startsWith('warn'));
      if (s) check('qc-geom-break-3440', 'M3', 'broken geometry -> native after 5s (inactive, page scrolls, nothing left)', s.m.active !== 'true' && s.x.htmlOverflow !== 'hidden' && s.m.uwWrappers === 0 && s.m.uwPlaceholders === 0, `active=${s.m.active} htmlOverflow=${s.x.htmlOverflow} wrappers=${s.m.uwWrappers} ph=${s.m.uwPlaceholders}`);
      check('qc-geom-break-3440', 'M3', 'exactly 1 warning line (geometry)', warns.length === 1 && /layout check failed/.test(warns[0]), warns.join(' | '));
      const ons = log.filter((l) => /Cockpit on/.test(l)).length, offs = log.filter((l) => /Cockpit off/.test(l)).length;
      check('qc-geom-break-3440', 'M3', 'no on/off loop (<= 1 "Cockpit on", <= 1 "Cockpit off")', ons <= 1 && offs <= 1, `on=${ons} off=${offs}`);
    } else if (M['qc-geom-break-3440']) check('qc-geom-break-3440', 'M3', 'scenario ran', false, M['qc-geom-break-3440'].error);
  }

  // ---- M1: teaser placement while the chat is closed ----
  for (const n of ['qc-hidechat-live-3440', 'qc-hidechat-replay-3440']) {
    const h = M[n]?.qc?.steps.find((s) => s.label === 'chat-hidden');
    if (h) check(n, 'M1', 'closed chat: "Live chat - Open panel" card is the first block of the conversation column', h.m.teaserIn === 'conversation' && h.x.convKids?.[0]?.tag === 'div#teaser-carousel', `teaserIn=${h.m.teaserIn} first=${h.x.convKids?.[0]?.tag}`);
  }
}

let pass = 0, skipped = 0;
for (const r of rows) {
  if (r.skip) skipped++;
  else if (r.ok) pass++;
  console.log(`${r.skip ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}  ${r.scenario.padEnd(20)} ${r.id.padEnd(4)} ${r.desc}${r.detail ? '  [' + r.detail + ']' : ''}`);
}
console.log(`\n${pass}/${rows.length - skipped} checks passed${skipped ? ` (${skipped} skipped: not measurable here)` : ''}`);
fs.writeFileSync(path.join(qa, 'check-report.json'), JSON.stringify(rows, null, 2));
