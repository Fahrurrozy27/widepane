# WidePane — Ultrawide Layout for YouTube

[![Manifest V3](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](extension/manifest.json)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Coming%20Soon-FF244C?logo=googlechrome&logoColor=white)](#installation)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E.svg)](LICENSE)
[![CI](https://github.com/Fahrurrozy27/widepane/actions/workflows/ci.yml/badge.svg)](https://github.com/Fahrurrozy27/widepane/actions/workflows/ci.yml)

**Watch YouTube videos and Shorts side by side with comments, live chat, and descriptions in a calm 3-column layout built for ultrawide monitors.** WidePane transforms both YouTube **Watch** and **Shorts** pages into ergonomic three-column views — keeping your video locked in sight with zero page scrolling.

> 🇮🇩 **Bahasa Indonesia:** Popup ekstensi & antarmuka Shorts otomatis menyesuaikan bahasa Chrome (**English** & **Bahasa Indonesia**). Panduan teknis berbahasa Indonesia tersedia di [extension/README.md](extension/README.md).

<p align="center">
  <img src="store-assets/screenshot-2-before-after.png" alt="Before and After comparison of YouTube on a 3440x1440 ultrawide monitor with WidePane" width="100%" />
</p>

<p align="center">
  <img src="store-assets/screenshot-1-cockpit-3440.png" alt="WidePane 3-column ultrawide Watch layout on 3440x1440" width="100%" />
</p>

<p align="center">
  <img src="store-assets/screenshot-5-shorts.png" alt="WidePane 3-column ultrawide Shorts layout on 3440x1440 with unobstructed subtitles, description and history strip, and live comments" width="100%" />
</p>

---

## Why This Exists

On a 34″ ultrawide monitor (`3440×1440`, 21:9), YouTube's default Watch and Shorts pages are still designed around narrow single-column screens:

- **Reading comments pushes the video off-screen.** You have to scroll down and lose sight of what you're watching.
- **Wide empty margins go unused.** Huge left and right gutters sit blank while descriptions, comments, and recommendations stack vertically in a single scroll container.
- **Livestream chat feels cramped.** Even on a 3440px-wide screen, live chat is boxed into a short sidebar instead of using the full viewport height.
- **Shorts float in wasted space with cluttered overlays.** Titles and captions sit right over subtitles, descriptions hide behind a menu, and opening comments shoves the portrait video off-center.

WidePane fixes both Watch and Shorts using pure CSS Grid as the layout engine and lightweight DOM coordination — no bloat, no custom skins, and zero side effects outside ultrawide Watch and Shorts pages.

---

## Key Features

- **Watch · 3-Column Ultrawide Layout (`/watch` & `/live/<id>`)**
  - **Column 1 · Stage:** Height-driven 16:9 player, video title (up to 2 lines), and channel/action bar — locked in view with zero vertical scrolling.
  - **Column 2 · Conversation:** Comments (with description card at the top and a sticky sort header) **or** full-height Live Chat, scrolling independently.
  - **Column 3 · Context:** Recommendations, playlists, chapters/transcripts, and merch/info shelves — scrolling independently without moving the video or comments.
- **Shorts · 3-Column Wide Layout (`/shorts/*`) — *New in v1.2.0***
  - **Centered 9:16 & 3:4 Portrait Video:** Cleanly centered player with automatic support for both standard `9:16` and taller/wider `3:4` Shorts.
  - **Unobstructed Subtitles:** Video titles, channel text, and caption overlays move neatly off the video frame so subtitles stay 100% readable.
  - **Left Column · Story Card + Up Next & History Strip:** Creator header with Subscribe button, full scrollable description with clickable links and hashtags, plus an interactive **"Up next & history"** queue strip (with keyboard hints) to jump back to recently watched Shorts or ahead in the feed.
  - **Right Column · Auto-Open Comments:** Comments open automatically side by side and refresh as you navigate Shorts; manually closing them is remembered across your session with a one-click **"Show comments"** reopen bar (and a clean empty state when comments are disabled).
  - **Independent Popup Toggle:** Turn the Shorts wide layout on or off anytime without affecting Watch pages.
- **VOD, Livestreams, Premieres & Chat Replay**
  - Live Chat automatically fills Column 2 at full height on livestreams (`/watch` and `/live/<id>`), premieres, and replays with Chat Replay.
  - On Chat Replay videos, regular comments remain accessible inside a bounded scrollable card in Column 3 above recommendations.
  - Closing Live Chat cleanly reveals YouTube's native *"Live chat · Open panel"* card at the top of Column 2.
- **Native YouTube Modes Untouched**
  - **Theater (`t`)**, **Fullscreen (`f`)**, and **Miniplayer (`i`)** work 100% natively; exiting them restores the WidePane layout automatically.
  - Home, Search, Subscriptions, and YouTube Studio are never modified.
  - If YouTube serves an unsupported A/B layout variant or geometry fails a self-check, WidePane gracefully falls back to native YouTube without flicker.
- **Dark & Light Native Theming + Dual-Language Popup**
  - Inherits YouTube's native CSS color variables — zero hardcoded colors on the page.
  - Automatic **English** (default) and **Bahasa Indonesia** UI (`_locales/en` & `_locales/id`) matching your browser language.
  - Three instant toggles (no page reload): **Ultrawide layout**, **Show recommendations column** (turn off for a wider 800px Focus Mode conversation column on Watch), and **Shorts wide layout**.
- **Zero Tracking & Minimal Permissions**
  - Built on **Manifest V3** with only the `storage` permission (to sync your 3 toggles across Chrome) and content scripts scoped strictly to `https://www.youtube.com/*`.
  - Zero analytics, zero external network requests, zero remote code. Recently watched Shorts strip metadata stays strictly in temporary tab memory and clears when the tab closes.

<details>
<summary><strong>More screenshots: Livestreams & Light Theme with Popup Controls</strong></summary>
<br />
<p align="center">
  <img src="store-assets/screenshot-3-livestream.png" alt="Full-height Live Chat beside the stream in WidePane" width="100%" />
</p>
<p align="center">
  <img src="store-assets/screenshot-4-light-and-controls.png" alt="WidePane in YouTube Light theme with popup controls" width="100%" />
</p>
</details>

---

## Installation

### Option 1 — Chrome Web Store *(Coming Soon)*

> WidePane is currently being prepared for Chrome Web Store review. Once published, a direct install link will appear here.

### Option 2 — Load Unpacked in 1 Minute

1. Clone this repository or download `widepane-v1.2.0.zip` from [GitHub Releases](https://github.com/Fahrurrozy27/widepane/releases):
   ```bash
   git clone https://github.com/Fahrurrozy27/widepane.git
   ```
2. Open `chrome://extensions` in Chrome (or any Chromium-based browser such as Edge, Brave, or Vivaldi).
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `extension/` folder inside this repository (or the extracted `widepane-v1.2.0` folder containing `manifest.json`).
5. *(Optional)* Pin **WidePane** to your toolbar for quick access to the three toggles.
6. Refresh any already-open YouTube tab.

---

## Supported Resolutions & Automatic Activation

WidePane activates automatically **only** when all conditions are met:
1. You are on a Watch page (`/watch` or `/live/<id>`) or a Shorts page (`/shorts/*`).
2. Browser viewport width is **`≥ 2300px`** AND viewport aspect ratio is **`≥ 2:1`** (`width / height`).
3. YouTube is not in Theater or Fullscreen mode.
4. The extension toggle is ON (and **Shorts wide layout** is ON for `/shorts/*`).

| Display / Window Setup | Effective Viewport (approx.) | Automatic Behavior |
|---|---|---|
| **34″ Ultrawide `3440×1440`** (100% scaling) | `3440 × 1300` | **Active** — Full 3-column layout |
| **34″ Ultrawide `3440×1440`** (125% Windows scaling) | `2752 × 1040` | **Active** — Full 3-column layout |
| **29″/34″ Ultrawide `2560×1080`** (100% scaling) | `2560 × 950` | **Active** — Compact 3-column layout |
| **49″ Super Ultrawide `5120×1440`** (32:9) | `5120 × 1340` | **Active** — Columns capped at max width, grid centered |
| **16:9 `1920×1080` or 4K `3840×2160`** | `1920 × 960` / `3840 × 2040` | **Untouched** — 100% native YouTube |
| **Half-screen snapped window** on ultrawide | `1720 × 1300` | **Untouched** — 100% native YouTube |

When inactive, zero CSS overrides remain applied and every DOM element stays in its original position.

---

## Privacy

WidePane respects your privacy completely:

- **No personal data collection**, no analytics, no telemetry, and no third-party servers.
- **No external network requests** — everything runs locally in your browser on `https://www.youtube.com/*`.
- Only three boolean preferences (`enabled`, `showContext`, `enableShorts`) are stored via `chrome.storage.sync` so your toggles stay in sync across your Chrome profile.
- Recently watched Shorts titles, channels, and thumbnails shown in the on-page "Up next & history" strip stay strictly in temporary tab memory and are cleared when the tab closes or reloads.

Read the full policy in [PRIVACY.md](PRIVACY.md) or online at [https://fahrurrozy27.github.io/widepane/privacy.html](https://fahrurrozy27.github.io/widepane/privacy.html).

---

## Development & Testing

### Repository Layout

```text
.
├── extension/               # Load-unpacked Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── content.css          # Watch CSS Grid layout engine (scoped to html[data-uw-active="true"])
│   ├── content.js           # Watch activation gate, node coordination, geometry check, settings sync
│   ├── shorts.css           # Shorts 3-column layout engine (scoped to html[data-uw-shorts-active="true"])
│   ├── shorts.js            # Shorts gate, Story Card, Up Next & history strip, comments auto-open
│   ├── _locales/            # Automatic Chrome i18n: en (default) & id (Bahasa Indonesia)
│   ├── icons/               # 16, 48, 128px Crimson-Coral extension icons
│   └── popup/               # 3-toggle popup UI + live tab status indicator
├── qa/harness/              # Puppeteer automated visual & DOM verification suite (Watch & Shorts)
├── tools/                   # Icon generator, store asset generator, CWS ZIP packager
├── store-assets/            # Generated Chrome Web Store screenshots & promo graphics
└── docs/                    # PRD, visual design spec, DOM map, privacy page & launch docs
```

### Running the Automated Puppeteer Verification Suite

```bash
cd qa/harness
npm install                  # One-time setup (installs Puppeteer)
node verify.mjs              # Run Watch matrix → qa/screenshots/*.png + qa/metrics.json
node verify.mjs vod-3440     # Or run a single Watch scenario for fast iteration
node check.mjs               # Evaluate Watch qa/metrics.json against acceptance criteria A1–A10
node verify-shorts.mjs       # Run Shorts matrix → qa/screenshots/shorts-*.png + qa/shorts-metrics.json
node check-shorts.mjs        # Evaluate Shorts qa/shorts-metrics.json against criteria S-A1–S-A10
node popup-shot.mjs          # Verify Dark/Light popup & tab status states
```

### Packaging & Asset Scripts

```bash
# Build a clean Chrome Web Store submission ZIP (dist/widepane-v1.2.0.zip)
node tools/pack-cws.mjs

# Regenerate Chrome Web Store screenshots & promo assets (uses Puppeteer from qa/harness)
node tools/make-store-assets.mjs

# Regenerate extension PNG icons
node tools/make-icons.mjs
```

---

## Contributing

Bug reports (especially when YouTube rolls out DOM changes!) and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR, or report a layout issue using the [Bug Report template](https://github.com/Fahrurrozy27/widepane/issues/new?template=bug_report.md).

---

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 Fahrurrozy27.

---

*Note: WidePane is an independent open-source project and is not affiliated with, endorsed by, or sponsored by YouTube or Google LLC.*
