// Evaluates qa/shorts-metrics.json + static security/i18n checks against S-A1..S-A10.
// Usage: node check-shorts.mjs   -> prints PASS/FAIL/SKIP, writes ../shorts-check-report.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const qa = path.resolve(here, '..');
const extDir = path.resolve(qa, '..', 'extension');
const M = JSON.parse(fs.readFileSync(path.join(qa, 'shorts-metrics.json'), 'utf8'));

const rows = [];
const check = (scenario, id, desc, ok, detail = '') => rows.push({ scenario, id, desc, ok: !!ok, detail });
const skip = (scenario, id, desc, detail = '') => rows.push({ scenario, id, desc, ok: null, skip: true, detail });

const inView = (r, m) => r && !r.hidden && r.x >= -1 && r.y >= 0 && r.right <= m.viewport[0] + 2 && r.bottom <= m.viewport[1] + 2;
const parseC = (s) => {
  const m = s && s.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
};
const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
const lum = (c) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
};
const contrast = (fgS, bgS, baseS) => {
  const base = parseC(baseS) || { r: 255, g: 255, b: 255, a: 1 };
  let bg = parseC(bgS);
  let fg = parseC(fgS);
  if (!fg || !bg) return null;
  bg = over(bg, base);
  fg = over(fg, bg);
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100;
};

// ---------- Static security & CWS compliance checks ----------
{
  const shortsJs = fs.readFileSync(path.join(extDir, 'shorts.js'), 'utf8');
  const shortsCss = fs.readFileSync(path.join(extDir, 'shorts.css'), 'utf8');
  check('static', 'SEC', 'shorts.js has zero innerHTML / outerHTML / insertAdjacentHTML',
    !/\.(innerHTML|outerHTML|insertAdjacentHTML)\b/.test(shortsJs), 'clean');
  check('static', 'CSS', 'shorts.css page scroll lock gated by :has(ytd-shorts:not([hidden]))',
    /html\[data-uw-shorts-active="true"\]:has\(ytd-shorts:not\(\[hidden\]\)\)/.test(shortsCss), 'clean');
  // Verify zero hardcoded hex colors outside photographic poster scrim overlays
  const cssNoComments = shortsCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const hexes = [...cssNoComments.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
  const nonPosterHexes = hexes.filter((h) => h.toLowerCase() !== '#fff');
  check('static', 'S-A1', 'shorts.css uses only YouTube theme tokens on UI chrome (no hardcoded hex besides #fff poster scrim)',
    nonPosterHexes.length === 0, nonPosterHexes.length ? `found: ${nonPosterHexes.join(', ')}` : `only poster #fff (${hexes.length})`);
}

function checkTriptych(name, m, { requireComments = true, aspectRange = [0.53, 0.60] } = {}) {
  check(name, 'S-A1', 'Shorts Studio active & single <aside id="uw-shorts-left">',
    m.uwShortsActive === 'true' && (m.uwShortsVariant === 'a' || m.uwShortsVariant === 'b') && m.leftAsideCount === 1,
    `active=${m.uwShortsActive} variant=${m.uwShortsVariant} panel=${m.uwShortsPanel} leftCount=${m.leftAsideCount}`);
  check(name, 'S-A1', 'no document scroll (vertical or horizontal)',
    m.docScrollable === false && m.docHorizontalScroll === false,
    `vScroll=${m.docScrollable} hScroll=${m.docHorizontalScroll}`);
  check(name, 'S-A1', 'Left Story+Filmstrip & Center Player fully inside viewport',
    inView(m.leftRect, m) && inView(m.playerRect, m),
    `left=${JSON.stringify(m.leftRect)} player=${JSON.stringify(m.playerRect)}`);
  check(name, 'S-A2', 'zero overlap between Left panel and Player (gap 12..30px)',
    m.leftRect && m.playerRect && m.playerRect.x >= m.leftRect.right + 10 && m.playerRect.x - m.leftRect.right <= 30,
    `gapL=${m.playerRect && m.leftRect ? m.playerRect.x - m.leftRect.right : null}`);
  check(name, 'S-A2', `video maintains expected aspect ratio (${aspectRange[0]}..${aspectRange[1]})`,
    m.playerRect && m.playerRect.h > 400 && (m.playerRect.w / m.playerRect.h) >= aspectRange[0] && (m.playerRect.w / m.playerRect.h) <= aspectRange[1],
    m.playerRect ? `${m.playerRect.w}x${m.playerRect.h} (${(m.playerRect.w / m.playerRect.h).toFixed(3)})` : 'null');
  // BUG-S2 + Persona #5b: zero peeking next-Short sliver at bottom edge, and active/next thumbnails centered with player (never shifted -384px or x=210)
  const cx = (r) => (r ? r.x + r.w / 2 : null);
  const pCx = cx(m.playerRect);
  check(name, 'BUG-S2', 'zero peeking next-Short sliver at bottom edge & thumbnails horizontally centered with player',
    (!m.nextSlotRect || m.nextSlotRect.y >= m.viewport[1] - 1) &&
    (!m.nextThumbRect || pCx === null || Math.abs(cx(m.nextThumbRect) - pCx) <= 4) &&
    (!m.activeThumbRect || pCx === null || Math.abs(cx(m.activeThumbRect) - pCx) <= 4),
    `nextSlotY=${m.nextSlotRect?.y} vpH=${m.viewport?.[1]} activeThumbX=${m.activeThumbRect?.x} nextThumbX=${m.nextThumbRect?.x} playerX=${m.playerRect?.x} thumbLeftCss=${m.nextThumbLeftCss}`);
  check(name, 'S-A6', 'metadata overlay visually hidden (zero subtitle overlap)',
    m.metaOverlayHidden === true, `metaOverlayHidden=${m.metaOverlayHidden}`);
  check(name, 'S-A6', 'top player controls and bottom scrubber remain visible',
    inView(m.controlsRect, m) && m.scrubberRect && !m.scrubberRect.hidden,
    `controls=${JSON.stringify(m.controlsRect)} scrubber=${JSON.stringify(m.scrubberRect)}`);
  check(name, 'S-A1', 'Story Card populated (channel, title, description)',
    Boolean(m.story?.title && m.story?.channel && m.story?.descLength > 0),
    `channel="${m.story?.channel}" title="${(m.story?.title || '').slice(0, 40)}" descLen=${m.story?.descLength}`);
  const realPosters = (m.filmstrip?.cards || []).filter((c) => /i\.ytimg\.com\/vi\/[\w-]+\//.test(c.imgSrc || '')).length;
  check(name, 'S-A5', 'Live Reel Filmstrip has cards with real YouTube poster URLs',
    (m.filmstrip?.cardCount || 0) >= 2 && realPosters >= 2,
    `cards=${m.filmstrip?.cardCount} realPosters=${realPosters}`);
  // BUG-S7: track position:relative & paddingLeft >= 5px (no clipped NOW outline)
  check(name, 'BUG-S7', 'Filmstrip track position:relative & paddingLeft >= 5px',
    m.filmstrip?.trackPosition === 'relative' && (m.filmstrip?.trackPaddingLeft ?? 0) >= 5,
    `pos=${m.filmstrip?.trackPosition} padL=${m.filmstrip?.trackPaddingLeft}`);
  // BUG-S9: no duplicate videoIds & no paradoxical "#N · M watched" meta badge
  const cardVids = (m.filmstrip?.cards || []).map((c) => c.videoId);
  check(name, 'BUG-S9', 'Filmstrip unique videoIds & clean Watched: N badge (no #N · M watched)',
    new Set(cardVids).size === cardVids.length && !/#\d+\s*·\s*\d+/.test(m.filmstrip?.metaText || ''),
    `meta="${m.filmstrip?.metaText}" unique=${new Set(cardVids).size}/${cardVids.length}`);
  // Persona #3: unvisited +N cards have NO repeated "Up next" overlay caption
  const unvisitedWithCap = (m.filmstrip?.cards || []).filter((c) => c.state === 'next' && c.hasCap && /^up next$/i.test(c.caption));
  check(name, 'P3', 'unvisited +N cards omit repetitive "Up next" bottom caption',
    unvisitedWithCap.length === 0,
    `offenders=${unvisitedWithCap.length}`);
  // Persona #4: plain-language heading, 36x36 nav buttons, >=12px keyboard hint
  check(name, 'P4', 'plain-language heading ("Up next & history"), 36px nav buttons, >=12px key hints',
    m.filmstrip?.heading === 'Up next & history' &&
    m.filmstrip?.prevBtnRect?.w === 36 && m.filmstrip?.nextBtnRect?.w === 36 &&
    (m.filmstrip?.keysFontSize ?? 0) >= 12,
    `heading="${m.filmstrip?.heading}" prevW=${m.filmstrip?.prevBtnRect?.w} nextW=${m.filmstrip?.nextBtnRect?.w} keysPx=${m.filmstrip?.keysFontSize}`);

  if (requireComments) {
    check(name, 'S-A1', 'Comments panel auto-opened and docked in Column 3',
      m.uwShortsPanel === 'open' && inView(m.anchoredRect, m) && m.expandedTargetId === 'engagement-panel-comments-section',
      `panel=${m.uwShortsPanel} target=${m.expandedTargetId} rect=${JSON.stringify(m.anchoredRect)}`);
    const stageRight = m.actionRailRect ? m.actionRailRect.right : (m.playerRect ? m.playerRect.right + 60 : 0);
    const gapR = m.anchoredRect ? m.anchoredRect.x - stageRight : null;
    check(name, 'S-A1', 'Stage+ActionRail <-> Comments gap <= 26px (not 936px)',
      gapR !== null && gapR >= 10 && gapR <= 26,
      `gapR=${gapR} actionRailRight=${stageRight} commentsX=${m.anchoredRect?.x}`);
    check(name, 'S-A1', 'Left and Right wing widths symmetric (diff <= 2px) & top-aligned with player',
      m.leftRect && m.anchoredRect && m.playerRect &&
      Math.abs(m.leftRect.w - m.anchoredRect.w) <= 2 &&
      Math.abs(m.leftRect.y - m.playerRect.y) <= 2 &&
      Math.abs(m.anchoredRect.y - m.playerRect.y) <= 2,
      `left=${m.leftRect?.w}@y${m.leftRect?.y} player=@y${m.playerRect?.y} right=${m.anchoredRect?.w}@y${m.anchoredRect?.y}`);
  }
}

function checkTheme(name, m, expectLight) {
  if (expectLight) check(name, 'S-A1', 'light theme active (no html[dark])', m.dark === false, `dark=${m.dark}`);
  const vars = m.uwVars || {};
  const missing = ['--uw-c-bg', '--uw-c-text-1', '--uw-c-text-2', '--uw-c-line', '--uw-c-cta'].filter((k) => !vars[k]);
  check(name, 'S-A1', 'YouTube theme variables resolve cleanly', missing.length === 0, missing.length ? `missing=${missing.join(',')}` : JSON.stringify(vars));
  if (m.colors) {
    const titleCr = contrast(m.colors.titleColor, m.colors.storyBg, m.colors.pageBg);
    const descCr = contrast(m.colors.descColor, m.colors.storyBg, m.colors.pageBg);
    check(name, 'S-A1', 'Story title contrast >= 4.5:1', titleCr >= 4.5, `ratio=${titleCr} (${m.colors.titleColor} on ${m.colors.storyBg})`);
    check(name, 'S-A1', 'Story description contrast >= 4.5:1', descCr >= 4.5, `ratio=${descCr} (${m.colors.descColor} on ${m.colors.storyBg})`);
  }
}

function checkNativeClean(name, id, label, m) {
  check(name, id, `${label}: inactive & zero data-uw-shorts-* attrs & zero injected nodes`,
    m.uwShortsActive === null && (m.allShortsAttrs || []).length === 0 && m.leftAsideCount === 0,
    `active=${m.uwShortsActive} attrs=${JSON.stringify(m.allShortsAttrs)} leftCount=${m.leftAsideCount}`);
}

const variantsSeen = new Set();

for (const [name, r] of Object.entries(M)) {
  if (!r.base) {
    check(name, '-', 'scenario executed without crash', false, r.error || 'missing base');
    continue;
  }
  const m = r.base;
  if (m.uwShortsVariant) variantsSeen.add(m.uwShortsVariant);
  check(name, 'S-A10', 'zero extension console errors', !(r.extErrors || []).length, (r.extErrors || []).join(' | '));

  if (name === 'shorts-3440') {
    checkTriptych(name, m);
    checkTheme(name, m, false);
    check(name, 'S-A1', 'Story Card extracts full real description (> 100 chars, not empty fallback)',
      (m.story?.descLength || 0) > 100 && !/No additional description/.test(m.story?.descText || ''),
      `descLen=${m.story?.descLength} preview="${(m.story?.descText || '').slice(0, 60)}"`);
    check(name, 'S-A1', 'Story Card channel name clean (no tooltip duplication) & Subscribe button present',
      Boolean(m.story?.channel && !/\n/.test(m.story.channel) && m.story.channel.length < 40 && m.story?.subText),
      `channel="${m.story?.channel}" sub="${m.story?.subText}"`);
    check(name, 'S-A1', 'comments threads actually loaded inside docked panel', m.commentsCount >= 1, `threads=${m.commentsCount}`);
    check(name, 'S-A5', 'Short #0 Up arrow disabled cleanly', m.filmstrip?.prevDisabled === true, `prevDisabled=${m.filmstrip?.prevDisabled}`);
    // Persona #3: right edge fade active when track overflows
    if (m.filmstrip?.trackScrollable) {
      check(name, 'P3', 'Filmstrip track has active right-edge mask fade when overflowing',
        parseFloat(m.filmstrip.trackFadeEnd || '0') >= 32,
        `fadeEnd=${m.filmstrip.trackFadeEnd}`);
    }
    // Persona #5a: plain-text URLs & hashtags linkified into blue clickable <a> links
    const linkStep = (r.steps || []).find((s) => s.label === 'plain-url-linkify')?.plainUrlLinkCheck;
    const urlLink = linkStep?.links?.find((l) => l.href === 'https://howcome.id/episode/63-emas-batangan');
    const tagLink = linkStep?.links?.find((l) => l.text === '#WidePaneTest');
    check(name, 'P5a', 'plain-text https:// URLs become clickable blue <a class="uw-s-link"> (trailing punct stripped)',
      Boolean(urlLink && urlLink.target === '_blank' && /noopener/.test(urlLink.rel || '') && tagLink),
      JSON.stringify({ urlLink, tagLink }));
  }

  if (name === 'shorts-3440-light') {
    checkTriptych(name, m);
    checkTheme(name, m, true);
  }

  if (name === 'shorts-2560') {
    checkTriptych(name, m);
    // BUG-S5: Filmstrip card width 76x135px at max-height: 980px
    const firstCard = m.filmstrip?.cards?.[0];
    check(name, 'BUG-S5', '@media (max-height: 980px) Filmstrip card width is 76px (76x135)',
      m.filmstrip?.cardWVar === '76px' && firstCard?.rect?.w === 76 && Math.abs((firstCard?.rect?.h || 0) - 135) <= 2,
      `cardWVar=${m.filmstrip?.cardWVar} rect=${JSON.stringify(firstCard?.rect)}`);
    // BUG-S4: scroll-state shadows active when description overflows
    const ds = m.story?.descShadows;
    const scrolled = (r.steps || []).find((s) => s.label === 'after-desc-scroll')?.scrolledShadows;
    check(name, 'BUG-S4', 'Story description overflows & scroll-state bottom shadow opacity === "1"',
      Boolean(ds && ds.scrollH > ds.clientH && ds.afterOpacity === '1'),
      JSON.stringify(ds));
    check(name, 'BUG-S4', 'after scrolling description, scroll-state top shadow opacity === "1"',
      Boolean(scrolled && scrolled.scrollTop > 0 && scrolled.beforeOpacity === '1'),
      JSON.stringify(scrolled));
  }

  if (name === 'shorts-2400') {
    checkTriptych(name, m);
    const firstCard = m.filmstrip?.cards?.[0];
    const wantW = (m.leftRect?.w || 0) < 600 ? 80 : 96;
    check(name, 'BUG-S5', `2400x1100 (leftW=${m.leftRect?.w}, h>980px) Filmstrip card width matches wing tier (${wantW}px)`,
      m.filmstrip?.cardWVar === `${wantW}px` && firstCard?.rect?.w === wantW,
      `cardWVar=${m.filmstrip?.cardWVar} rect=${JSON.stringify(firstCard?.rect)}`);
  }

  if (name === 'shorts-3440-ratio34') {
    // BUG-S1: real 3:4 Short works seamlessly in BOTH comments-open (video 3:4) & comments-closed (full 903x1204 3:4 player)
    checkTriptych(name, m, { aspectRange: [0.53, 0.85] });
    const vRatio = m.videoRect && m.videoRect.h > 0 ? m.videoRect.w / m.videoRect.h : 0;
    check(name, 'BUG-S1', '3:4 Short active with comments open (video ratio ~0.75, measured player width, wings >= 420px)',
      Boolean(vRatio >= 0.68 && vRatio <= 0.82 && m.uwVars?.['--uw-s-player-w-measured'] && m.leftRect?.w >= 420 && m.anchoredRect?.w >= 420),
      `videoRatio=${vRatio.toFixed(3)} measured=${m.uwVars?.['--uw-s-player-w-measured']} leftW=${m.leftRect?.w} rightW=${m.anchoredRect?.w}`);
    const wide = (r.steps || []).find((s) => s.label === 'ratio34-wide-closed')?.m;
    if (wide) {
      checkTriptych(`${name}:wide-closed`, wide, { requireComments: false, aspectRange: [0.68, 0.82] });
      check(name, 'BUG-S1', '3:4 Short full-width player (903x1204) updates --uw-s-player-w-measured > 800px with 0 overlap',
        Boolean(wide.uwShortsActive === 'true' && parseFloat(wide.uwVars?.['--uw-s-player-w-measured'] || '0') > 800 && wide.playerRect && wide.leftRect && wide.playerRect.x >= wide.leftRect.right + 10),
        `measured=${wide.uwVars?.['--uw-s-player-w-measured']} player=${JSON.stringify(wide.playerRect)} left=${JSON.stringify(wide.leftRect)}`);
    } else {
      check(name, 'BUG-S1', '3:4 wide-closed step ran', false);
    }
  }

  if (name === 'shorts-3440-comments-off') {
    // BUG-S3: real Made-for-Kids comments-off Short renders calm #uw-shorts-right-empty in Column 3
    checkTriptych(name, m, { requireComments: false, aspectRange: [0.50, 0.85] });
    check(name, 'BUG-S3', 'Made-for-Kids comments-off Short renders #uw-shorts-right-empty cleanly in Column 3',
      Boolean(m.uwShortsPanel === 'closed' && inView(m.rightEmptyRect, m) && /comments are turned off/i.test(m.rightEmptyText || '')),
      `panel=${m.uwShortsPanel} text="${m.rightEmptyText}" rect=${JSON.stringify(m.rightEmptyRect)}`);
  }

  if (name === 'shorts-5120') {
    checkTriptych(name, m);
    if (m.shortsRect && m.leftRect && m.anchoredRect) {
      const mL = m.leftRect.x - m.shortsRect.x;
      const mR = m.shortsRect.right - m.anchoredRect.right;
      check(name, 'S-A2', 'Studio centered inside ytd-shorts on 32:9 (|mL - mR| <= 6)', Math.abs(mL - mR) <= 6, `mL=${mL} mR=${mR}`);
    }
  }

  if (name === 'shorts-1920-native') {
    checkNativeClean(name, 'S-A3', '1920x1080 native control', m);
  }

  if (name === 'shorts-3440-nav') {
    const downs = (r.steps || []).filter((s) => s.label.startsWith('down-'));
    const ups = (r.steps || []).filter((s) => s.label.startsWith('up-'));
    const allNav = [...downs, ...ups];
    const uniqueVids = new Set([m.videoId, ...downs.map((s) => s.m.videoId)].filter(Boolean));
    check(name, 'S-A4', '5x ArrowDown navigated across multiple distinct Shorts', uniqueVids.size >= 4, `uniqueVids=${uniqueVids.size} [${[...uniqueVids].join(',')}]`);
    check(name, 'S-A4', 'all nav steps keep single <aside id="uw-shorts-left"> & Studio active',
      allNav.every((s) => s.m.uwShortsActive === 'true' && s.m.leftAsideCount === 1),
      allNav.map((s) => `${s.label}:${s.m.leftAsideCount}`).join(' '));
    const openCount = allNav.filter((s) => s.m.uwShortsPanel === 'open').length;
    check(name, 'S-A4', 'comments panel stays open across ArrowDown/ArrowUp', openCount >= allNav.length - 1, `open=${openCount}/${allNav.length}`);
    const titles = new Set([m.story?.title, ...downs.map((s) => s.m.story?.title)].filter(Boolean));
    check(name, 'S-A4', 'Story Card title updates per Short', titles.size >= 3, `uniqueTitles=${titles.size}`);
    const hasCachedPrev = downs.some((s) => (s.m.filmstrip?.cards || []).some((c) => c.state === 'prev' && c.caption && c.caption !== 'Previous'));
    check(name, 'S-A5', 'Filmstrip Prev card shows session-cached title/channel', hasCachedPrev,
      JSON.stringify(downs[0]?.m.filmstrip?.cards?.filter((c) => c.state === 'prev')));
  }

  if (name === 'shorts-3440-filmstrip-click') {
    const nextStep = (r.steps || []).find((s) => s.label === 'after-next-click');
    const prevStep = (r.steps || []).find((s) => s.label === 'after-prev-click');
    check(name, 'S-A5', 'clicking +1 Up Next card changes URL to next Short',
      Boolean(nextStep && nextStep.m.videoId && nextStep.m.videoId !== m.videoId),
      `start=${m.videoId} target=${nextStep?.targetVid} after=${nextStep?.m.videoId}`);
    check(name, 'S-A5', 'clicking -1 Prev card returns to previous Short',
      Boolean(prevStep && prevStep.m.videoId === m.videoId),
      `start=${m.videoId} target=${prevStep?.targetVid} after=${prevStep?.m.videoId}`);
    // Persona #1: Story Card shrink-wraps around short descriptions instead of stretching huge empty void
    if (nextStep?.m?.story?.descLength != null && nextStep.m.story.descLength < 350 && nextStep.m.storyCardRect && nextStep.m.leftRect && nextStep.m.filmstripCardRect) {
      const maxStretchH = nextStep.m.leftRect.h - nextStep.m.filmstripCardRect.h - 24;
      check(name, 'P1', 'Story Card shrink-wraps short description (no giant dead whitespace)',
        nextStep.m.storyCardRect.h < maxStretchH - 120,
        `storyH=${nextStep.m.storyCardRect.h} maxStretchH=${maxStretchH} descLen=${nextStep.m.story.descLength}`);
    }
  }

  if (name === 'shorts-3440-close-comments') {
    const closed = (r.steps || []).find((s) => s.label === 'after-close');
    const afterNav = (r.steps || []).find((s) => s.label === 'after-nav-still-closed');
    const afterReopen = (r.steps || []).find((s) => s.label === 'after-reopen-click');
    check(name, 'S-A10', 'clicking X closes comments panel cleanly',
      Boolean(closed?.closeClicked && closed.m.uwShortsPanel === 'closed' && !closed.m.anchoredRect),
      `clicked=${closed?.closeClicked} panel=${closed?.m.uwShortsPanel}`);
    const dx = closed && m.playerRect && closed.m.playerRect ? Math.abs(closed.m.playerRect.x - m.playerRect.x) : 999;
    check(name, 'S-A10', 'closing comments does NOT shift stage horizontally (|dx| <= 2px)', dx <= 2,
      `before.x=${m.playerRect?.x} closed.x=${closed?.m.playerRect?.x} dx=${dx}`);
    check(name, 'P2', 'closing comments renders calm reopen bar (#uw-shorts-right-reopen) at top of Column 3',
      Boolean(closed?.m?.rightReopen && inView(closed.m.rightReopen.rect, closed.m) && /show comments/i.test(closed.m.rightReopen.btnText || '')),
      JSON.stringify(closed?.m?.rightReopen));
    check(name, 'S-A10', 'after ArrowDown, comments stay closed (respects user close) with reopen bar',
      Boolean(afterNav && afterNav.m.videoId !== m.videoId && afterNav.m.uwShortsPanel === 'closed' && !afterNav.m.anchoredRect && afterNav.m.rightReopen),
      `vid=${afterNav?.m.videoId} panel=${afterNav?.m.uwShortsPanel} reopen=${Boolean(afterNav?.m.rightReopen)}`);
    const dxReopen = afterReopen && afterNav?.m?.playerRect && afterReopen.m.playerRect
      ? Math.abs(afterReopen.m.playerRect.x - afterNav.m.playerRect.x)
      : 999;
    check(name, 'P2', 'clicking "Show comments" reopens comments cleanly in Column 3 with 0 stage shift',
      Boolean(afterReopen?.reopenClicked && afterReopen.m.uwShortsPanel === 'open' && inView(afterReopen.m.anchoredRect, afterReopen.m) && !afterReopen.m.rightReopen && dxReopen <= 2),
      `clicked=${afterReopen?.reopenClicked} panel=${afterReopen?.m.uwShortsPanel} dx=${dxReopen}`);
  }

  if (name === 'shorts-3440-guide-toggle') {
    const mini = (r.steps || []).find((s) => s.label === 'guide-collapsed');
    const restored = (r.steps || []).find((s) => s.label === 'guide-restored');
    if (mini) {
      checkTriptych(`${name}:mini`, mini.m);
      if (mini.m.shortsRect && mini.m.leftRect && mini.m.anchoredRect) {
        const mL = mini.m.leftRect.x - mini.m.shortsRect.x;
        const mR = mini.m.shortsRect.right - mini.m.anchoredRect.right;
        check(name, 'S-A2', 'after guide toggle (240->72px): Studio centered (|mL - mR| <= 8)', Math.abs(mL - mR) <= 8, `mL=${mL} mR=${mR} canvasW=${mini.m.shortsRect.w}`);
      }
    } else check(name, 'S-A2', 'guide collapse step ran', false);
    if (restored) {
      checkTriptych(`${name}:restored`, restored.m);
    }
  }

  if (name === 'shorts-3440-spa') {
    const onWatch = (r.steps || []).find((s) => s.label === 'on-watch');
    const backShorts = (r.steps || []).find((s) => s.label === 'back-shorts');
    const onHome = (r.steps || []).find((s) => s.label === 'on-home');
    if (onWatch) {
      check(name, 'S-A8', '/watch: Watch Cockpit active & zero Shorts leftovers',
        onWatch.m.uwWatchActive === 'true' && onWatch.m.uwShortsActive === null && onWatch.m.leftAsideCount === 0,
        `watchActive=${onWatch.m.uwWatchActive} shortsActive=${onWatch.m.uwShortsActive} leftCount=${onWatch.m.leftAsideCount}`);
    }
    if (backShorts) {
      check(name, 'S-A8', 'SPA back to /shorts: Shorts Studio active, single <aside>, zero Watch wrappers',
        backShorts.m.uwShortsActive === 'true' && backShorts.m.leftAsideCount === 1 && backShorts.m.uwWatchActive === null && backShorts.m.watchWrapperCount === 0,
        `shortsActive=${backShorts.m.uwShortsActive} leftCount=${backShorts.m.leftAsideCount} watchActive=${backShorts.m.uwWatchActive} watchWrappers=${backShorts.m.watchWrapperCount}`);
    }
    if (onHome) {
      checkNativeClean(name, 'S-A8', 'SPA to Home (/)', onHome.m);
      check(name, 'S-A8', 'Home (/): Watch also inactive & zero wrappers',
        onHome.m.uwWatchActive === null && onHome.m.watchWrapperCount === 0,
        `watchActive=${onHome.m.uwWatchActive} watchWrappers=${onHome.m.watchWrapperCount}`);
    }
  }

  if (name === 'shorts-3440-toggle') {
    const sOff = (r.steps || []).find((s) => s.label === 'enableShorts-false');
    const sOn = (r.steps || []).find((s) => s.label === 'enableShorts-true');
    const mOff = (r.steps || []).find((s) => s.label === 'enabled-false');
    if (sOff) checkNativeClean(name, 'S-A9', 'enableShorts=false instant restore', sOff.m);
    if (sOn) check(name, 'S-A9', 'enableShorts=true restores Studio live', sOn.m.uwShortsActive === 'true' && sOn.m.leftAsideCount === 1, `active=${sOn.m.uwShortsActive}`);
    if (mOff) checkNativeClean(name, 'S-A9', 'enabled=false master off', mOff.m);
  }

  if (name === 'shorts-3440-fullscreen') {
    const fsOn = (r.steps || []).find((s) => s.label === 'fullscreen-on');
    const fsExit = (r.steps || []).find((s) => s.label === 'fullscreen-exit');
    if (fsOn?.m.fullscreenElement) {
      checkNativeClean(name, 'S-A3', 'Fullscreen entered', fsOn.m);
    } else {
      skip(name, 'S-A3', 'Fullscreen could not be entered in headless Chrome', `fsEl=${fsOn?.m.fullscreenElement}`);
    }
    if (fsExit) {
      check(name, 'S-A3', 'Fullscreen exit restores Studio cleanly',
        fsExit.m.uwShortsActive === 'true' && fsExit.m.leftAsideCount === 1,
        `active=${fsExit.m.uwShortsActive} leftCount=${fsExit.m.leftAsideCount}`);
    }
  }
}

let pass = 0, skipped = 0;
for (const r of rows) {
  if (r.skip) skipped++;
  else if (r.ok) pass++;
  console.log(`${r.skip ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}  ${r.scenario.padEnd(28)} ${r.id.padEnd(5)} ${r.desc}${r.detail ? '  [' + r.detail + ']' : ''}`);
}
const total = rows.length - skipped;
const fail = total - pass;
console.log(`\n${pass}/${total} passed, ${fail} failed${skipped ? `, ${skipped} skipped` : ''}. Variants observed: ${[...variantsSeen].sort().join(', ') || 'none'}`);
fs.writeFileSync(path.join(qa, 'shorts-check-report.json'), JSON.stringify({ pass, fail, skipped, total, variantsSeen: [...variantsSeen].sort(), rows }, null, 2));
process.exit(fail ? 1 : 0);
