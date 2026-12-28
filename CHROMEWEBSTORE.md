# Chrome Web Store Listing — WidePane — Ultrawide Layout for YouTube

> Last Updated: 2026-12-28
> Status: **Submission-ready** — all branding (`WidePane`), publisher metadata (`Fahrurrozy27`), privacy URLs, and asset filenames are finalized.

## Store Listing

**Extension Name** [REQUIRED]
<!-- Resolved from extension/_locales/en/messages.json via manifest.json "__MSG_extName__". Max 75 characters. Exact: 39/75 characters. -->
WidePane — Ultrawide Layout for YouTube

**Short Description** [REQUIRED]
<!-- Resolved from extension/_locales/en/messages.json via manifest.json "__MSG_extDescription__". Max 132 characters. Exact: 131/132 characters. -->
Watch YouTube videos, comments, live chat, and recommendations side by side in a calm 3-column layout built for ultrawide monitors.

**Detailed Description** [REQUIRED]
<!-- Max 16,000 characters. Plain text only — Chrome Web Store strips Markdown formatting.
     Copy the exact plain-text block inside the fenced block below into the CWS dashboard. -->

```text
Turn wasted ultrawide screen space on YouTube into a calm three-column layout that keeps your video pinned in view while you read comments, follow live chat, and browse what to watch next.

FEATURES
• Three side-by-side columns — Watch the video on the left with the title, channel, and action buttons underneath, read comments or live chat in the center, and explore descriptions, playlists, chapters, transcripts, and recommendations on the right.
• No more page scrolling — Each side column scrolls independently so your video stays completely visible while you browse hundreds of comments or recommendations.
• Works with every video type — Automatically adapts to regular videos, livestreams (including direct /live/ links), premieres, and livestream replays with chat replay.
• Familiar reading order — On regular videos, the expandable video description sits right above the comments so everything stays easy to find. When you close a live chat panel, a native reopen card stays at the top of the center column.
• Focus mode — Hide the recommendations column in one click to give comments or live chat extra breathing room.
• Smart ultrawide activation — Turns on automatically only on wide browser windows (such as 21:9 and 32:9 monitors at 2560×1080, 3440×1440, or 5120×1440, including 125% display scaling). Standard 16:9 screens and half-screen split windows stay completely unchanged.
• Respects native YouTube — Home, Search, Shorts, Subscriptions, Studio, Theater mode, Fullscreen, and Miniplayer remain 100% untouched. Matches YouTube's Light and Dark themes automatically.
• Automatic English & Indonesian interface — The toolbar popup automatically displays in English (default) or Bahasa Indonesia based on your Chrome browser language.
• Instant on/off toggle — Turn the layout off anytime from the toolbar popup and YouTube returns to its original look immediately with no page reload.
• Built-in safety fallback — If YouTube tests an experimental page layout, the extension steps aside cleanly so your video stays watchable.

HOW TO USE
1. Open any YouTube video or livestream in an ultrawide browser window.
2. The three-column layout activates automatically—no setup required.
3. Click the WidePane icon in your toolbar anytime to turn the layout on or off, show or hide the recommendations column, or check the current tab status.

PRIVACY
WidePane does not collect personal information, browsing history, watch activity, or analytics, and it contains no ads or tracking. Only your two layout preferences (layout on/off and whether to show the recommendations column) are saved using Chrome's built-in settings storage so your choices stay synced across your Chrome browsers when Chrome Sync is enabled. No data is ever sent to us or any third party.

PERMISSIONS
• "Read and change your data on www.youtube.com" — Needed solely to arrange the YouTube watch page into three side-by-side columns on ultrawide monitors and restore the original layout when turned off. WidePane never runs on or reads any other website.
• Settings storage — Used only to remember your two on/off preferences.

SUPPORT
Found a bug or have a suggestion? Contact ilmifahrurrozynur@gmail.com or open an issue at https://github.com/Fahrurrozy27/widepane/issues.

Note: WidePane is an independent open-source project and is not affiliated with, endorsed by, or sponsored by YouTube or Google.

Version 1.1.0 — WidePane release with full support for /live/ links, reopening closed live chat panels, moving video descriptions, tagged product shelves, and info panels neatly into the side columns, automatic English & Indonesian popup localization, and automatic fallback for experimental YouTube layouts.
```

**Category** [REQUIRED]
<!-- Pick one from CWS template list: Accessibility, Blogging, Developer Tools, Fun,
     News & Weather, Photos, Productivity, Search Tools, Shopping, Social & Communication, Sports -->
Productivity

<!-- Rationale: Fits best among the official Chrome Web Store categories because the extension optimizes
     ultrawide desktop workspace ergonomics (reading transcripts, chapters, descriptions, comments, and
     playlists alongside video without scrolling). If the CWS dashboard displays the newer tiered taxonomy,
     select Productivity → Tools (or Make Chrome Yours → Functionality & UI). -->

**Single Purpose** [REQUIRED]
<!-- One sentence. Narrow and easy to understand. -->
Arranges the YouTube video watch page into a side-by-side three-column layout on ultrawide monitors.

**Primary Language** [REQUIRED]
English *(with automatic Bahasa Indonesia localization bundled in `_locales/id`)*

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `store-assets/icon-proposal-128.png` *(matches `extension/icons/icon-128.png`)* |
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | `store-assets/screenshot-1-cockpit-3440.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 | ✅ Ready | `store-assets/screenshot-2-before-after.png` |
| Screenshot 3 [RECOMMENDED] | 1280×800 | ✅ Ready | `store-assets/screenshot-3-livestream.png` |
| Screenshot 4 | 1280×800 | ✅ Ready | `store-assets/screenshot-4-light-and-controls.png` |
| Screenshot 5 | 1280×800 | ⬜ Optional | — |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | `store-assets/promo-small-440x280.png` |
| Marquee Promo Tile | 1400×560 | ⬜ Optional | — |

<!-- Status options: ⬜ Not created | 🟡 Needs update | ✅ Ready -->
<!-- All store-assets/*.png files are verified exact dimensions (1280×800 and 440×280, 24-bit RGB PNG without alpha;
     icon-proposal-128.png is 128×128 RGBA PNG with 16px transparent margin and Crimson-Coral squircle branding). -->

### Screenshot Notes

- **Store Icon (`store-assets/icon-proposal-128.png` / `extension/icons/icon-128.png`)**: 128×128 RGBA PNG with 16px transparent outer margin (96×96 anti-aliased squircle) and independent Crimson-Coral brand accent matching WidePane's 3-column mark.
- **Screenshot 1 (`store-assets/screenshot-1-cockpit-3440.png`)**: Hero 3440×1440 dark-mode watch page showing all three columns side by side (16:9 video player + title/channel bar on the left, description + independently scrollable comments in the center, compact recommendations on the right).
- **Screenshot 2 (`store-assets/screenshot-2-before-after.png`)**: Side-by-side Before vs. After comparison contrasting YouTube's default vertical single-scroll layout on ultrawide against WidePane's three-column layout.
- **Screenshot 3 (`store-assets/screenshot-3-livestream.png`)**: Livestream view showing full-height live chat next to the video player while keeping descriptions, tagged products/panels, and recommendations accessible in the third column.
- **Screenshot 4 (`store-assets/screenshot-4-light-and-controls.png`)**: Light-theme YouTube watch page paired with WidePane's two-toggle English toolbar popup.
- **Small Promo Tile (`store-assets/promo-small-440x280.png`)**: High-contrast 440×280 24-bit RGB PNG (no alpha channel) showcasing the three-column ultrawide layout and WidePane brand title.

## Permissions Justification

<!-- Every permission and host access pattern in manifest.json needs a specific, feature-tied justification. -->

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | `permissions` | Stores only two user preference booleans (`enabled` to toggle the ultrawide layout on or off, and `showContext` to show or hide the right-hand recommendations column) via `chrome.storage.sync`. This allows settings to persist across browser restarts, sync across the user's Chrome browsers via Chrome Sync, and apply instantly to open YouTube tabs without reloading. |
| `https://www.youtube.com/*` | `content_scripts.matches` (host access) | Required to load the extension's stylesheet (`content.css`) and layout script (`content.js`) exclusively on YouTube so that watch pages (`/watch` and `/live/<id>`) can be arranged into a three-column layout on ultrawide browser windows (width ≥ 2300px and aspect ratio ≥ 2:1) and restored cleanly to YouTube's native layout when disabled, in Theater/Fullscreen mode, or on non-watch pages. The extension runs on no other domain, makes zero network requests, and does not read or collect page content. |

<!-- Minimal-permission note: manifest.json intentionally does NOT request `tabs`, `activeTab`,
     `host_permissions`, `scripting`, `cookies`, or `<all_urls>`. The popup queries only the active
     tab ID and sends an extension-internal message to its own content script to display status text,
     without ever reading tab URLs or titles. -->

## Privacy & Data Use

<!-- Maps directly to the Chrome Web Store Developer Dashboard "Privacy practices" tab.
     Verified against extension/content.js, extension/popup/popup.js, and extension/manifest.json:
     ZERO fetch(), XMLHttpRequest, WebSocket, sendBeacon, analytics, or external endpoints. -->

### Data Collection

**Does the extension collect user data?** No

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | N/A | No |
| Health info | No | No | N/A | No |
| Financial info | No | No | N/A | No |
| Authentication info | No | No | N/A | No |
| Personal communications | No | No | N/A | No |
| Location | No | No | N/A | No |
| Web history | No | No | N/A | No |
| User activity | No | No | N/A | No |
| Website content | No | No | N/A | No |

**Chrome Sync Storage Transparency Note:** While WidePane collects none of the personal or sensitive user data categories above and runs zero backend servers or analytics, it stores two non-personal boolean UI preferences (`enabled` and `showContext`) via Chrome's built-in `chrome.storage.sync` API. When a user is signed into Google Chrome with Chrome Sync enabled, Chrome transmits these two preference flags to Google's Chrome Sync servers solely to sync the user's own settings across their Chrome devices. Neither the developer (`Fahrurrozy27`) nor any third party ever receives or accesses this data. This behavior is disclosed identically in `PRIVACY.md` and `docs/privacy.html`.

### Data Use Certification

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

`https://fahrurrozy27.github.io/widepane/privacy.html`

<!-- Hosted directly from docs/privacy.html via GitHub Pages (Markdown mirror in PRIVACY.md).
     Verify HTTP 200 public access (incognito window, no login wall) before clicking Submit for Review. -->

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
`Fahrurrozy27`

**Contact Email** [REQUIRED]
<!-- Displayed publicly on the store listing and used by Google for review/policy notices. -->
`ilmifahrurrozynur@gmail.com`

**Support URL** [RECOMMENDED]
`https://github.com/Fahrurrozy27/widepane/issues`

**Homepage URL** [RECOMMENDED]
`https://github.com/Fahrurrozy27/widepane`

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.1.0 | 2026-12-28 | Initial Chrome Web Store release: WidePane three-column ultrawide layout for YouTube `/watch` and `/live/<id>` pages, independent scrolling for comments/live chat and recommendations, focus mode toggle, light & dark theme support, automatic English & Bahasa Indonesia popup localization, Crimson-Coral icon set, and automatic fallback for experimental YouTube layouts. | Ready |

<!-- Status options: Draft | Ready | Submitted | In Review | Published | Rejected -->

## Review Notes

<!-- Internal notes for the publisher and "Testing instructions" for the Chrome Web Store review team.
     Not displayed publicly on the store listing. -->

### Testing Instructions for Chrome Web Store Reviewers

Because WidePane is specifically designed for ultrawide monitors, its three-column layout **intentionally activates only when the browser window width is ≥ 2300px and the viewport aspect ratio is ≥ 2:1** (for example, `3440×1300` or `2560×1080`). On a standard 16:9 laptop or desktop screen (e.g., `1440×900` or `1920×1080`), YouTube remains in its native layout by design and the popup status indicates the window is too narrow.

To verify the extension on a standard monitor without an ultrawide display:
1. Open any YouTube video (`https://www.youtube.com/watch?v=...`) or livestream (`https://www.youtube.com/live/...`).
2. Open Chrome DevTools (`F12`) → toggle Device Toolbar (`Ctrl+Shift+M` / `Cmd+Shift+M`) → select **Responsive** → set dimensions to `3440 × 1300` (or `2560 × 1080`) with zoom set to **Fit to window** (ensure desktop User-Agent so YouTube serves `www.youtube.com` rather than `m.youtube.com`).
3. Confirm the watch page rearranges into three independently scrollable columns (video + metadata on the left, description + comments or live chat in the center, recommendations/playlists on the right).
4. Click the WidePane toolbar icon to test toggling the layout off/on (restores native YouTube immediately without reloading) and hiding/showing the recommendations column.

### Known Issues / Limitations

- **Final manual pre-submit check:** Before clicking **Submit for Review**, confirm GitHub Pages is enabled from `main` → `/docs` and that `https://fahrurrozy27.github.io/widepane/privacy.html` returns HTTP 200 in an Incognito window.
- **YouTube A/B layout experiments:** If YouTube serves an unsupported experimental side-rail layout variant or if post-activation geometry falls outside the viewport, WidePane intentionally falls back to native YouTube for that video.
- **No remote code / no obfuscation:** All code (`content.js`, `content.css`, `popup.js`, `popup.css`, `popup.html`, `_locales/{en,id}/messages.json`) is plain, readable, unminified source bundled directly inside `dist/widepane-v1.1.0.zip`.

### Rejection History

| Date | Reason | Fix Applied | Resubmitted |
|------|--------|-------------|-------------|
| — | None yet | — | — |
