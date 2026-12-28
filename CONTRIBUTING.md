# Contributing to WidePane

Thank you for your interest in improving **WidePane** (`https://github.com/Fahrurrozy27/widepane`)! This extension follows a strict design philosophy: **compact, calm, and zero overengineering**.

- **CSS is the layout engine** (`extension/content.css`), scoped strictly behind `html[data-uw-active="true"]`.
- **JavaScript stays minimal** (`extension/content.js`): evaluate the activation gate, move only the necessary DOM nodes (and restore them cleanly), sync the two user settings, run a one-shot geometry check, and nudge YouTube's player to re-measure.
- **No bloat:** no external runtime dependencies, no remote code, no extra browser permissions, and no polling loops.

---

## Local Setup

1. Clone the repository and load `extension/` unpacked via `chrome://extensions` (enable **Developer mode** → **Load unpacked**):
   ```bash
   git clone https://github.com/Fahrurrozy27/widepane.git
   ```
2. Install Puppeteer once inside the verification harness:
   ```bash
   cd qa/harness
   npm install
   ```

---

## Localization (`_locales/{en,id}/messages.json`)

WidePane uses Chrome's built-in `chrome.i18n` system with **`en` (English)** as `default_locale` and **`id` (Bahasa Indonesia)** as a bundled translation:

- `extension/_locales/en/messages.json`
- `extension/_locales/id/messages.json`

When adding or editing any user-facing label in `extension/manifest.json` or `extension/popup/`:
1. Update **both** `_locales/en/messages.json` and `_locales/id/messages.json` so both files maintain exact key parity.
2. Keep the resolved `extName` ≤ 75 characters and `extDescription` ≤ 132 characters in every locale (enforced by CI and `tools/pack-cws.mjs`).
3. Save both JSON files as **UTF-8 without BOM**.

---

## Running the Puppeteer Verification Harness

All automated layout tests live in `qa/harness/`.

```bash
cd qa/harness

# Run a single scenario quickly while iterating (recommended)
node verify.mjs vod-3440
node verify.mjs live-3440 replay-3440

# Run the full acceptance matrix (VOD, Live, Replay, 2560/3440/5120/1920,
# Dark/Light, Theater, Fullscreen, SPA navigation, toggle, resize)
node verify.mjs

# Verify the extension popup in Dark & Light themes and tab status messages
node popup-shot.mjs

# Score qa/metrics.json against acceptance criteria A1–A10
node check.mjs
```

Outputs are written to `qa/screenshots/`, `qa/metrics.json`, `qa/popup-metrics.json`, and `qa/check-report.json`. Visually inspect any affected screenshots after layout edits — automated metrics do not catch subtle visual polish regressions.

---

## Updating Selectors When YouTube Changes Its DOM

YouTube regularly ships DOM refactors and A/B experiments. All YouTube selectors and watched attributes are centralized at the top of `extension/content.js` inside `SEL`, `UNSUPPORTED_ATTRS`, and `FLEXY_ATTRS`.

### Step-by-step fix workflow

1. **Reproduce & inspect on YouTube:**
   - Open DevTools on `/watch` (and `/live/<id>` if livestream-related).
   - Check the Console filtered by `[WidePane]` to see whether a missing selector or the geometry guard triggered a safe fallback.
   - Check attributes on `ytd-watch-flexy`:
     ```js
     document.querySelector('ytd-watch-flexy')?.getAttributeNames()
     ```
2. **Update `SEL` (or `UNSUPPORTED_ATTRS`) in `extension/content.js`:**
   - Prefer fallback selector arrays (like `SEL.description` and `SEL.teaser`) so both old and new YouTube rollouts keep working simultaneously.
   - If YouTube introduced a brand-new incompatible watch layout variant attribute on `ytd-watch-flexy`, add it to `UNSUPPORTED_ATTRS` first so affected users cleanly receive native YouTube instead of a broken layout.
   - Never break the restore contract: every node moved out of its original container must keep a placeholder so toggling OFF, entering Theater/Fullscreen, or navigating away returns the DOM to 100% native YouTube.
3. **Update `docs/dom-map.md`** if core YouTube structure changed.
4. **Verify across scenarios:**
   - Test VOD, Livestream, Chat Replay, Dark & Light themes, Theater/Fullscreen exit, and SPA navigation (clicking recommendations + Back/Forward).
   - Run `node verify.mjs` + `node check.mjs` and confirm zero `[WidePane]` console errors.

---

## Pre-Submission Validation

Before opening a pull request, run these quick sanity checks from the repository root:

```bash
# Check JS syntax
node --check extension/content.js
node --check extension/popup/popup.js

# Smoke-test clean Chrome Web Store ZIP packaging (dist/widepane-v1.1.0.zip)
node tools/pack-cws.mjs
```

Also make sure all edited files in `extension/` use **UTF-8 without BOM** and contain no corrupted characters (mojibake).

---

## Pull Request Checklist

- [ ] Tested on ultrawide viewport (`3440×1300` and/or `2560×950`) in both **Dark** and **Light** YouTube themes.
- [ ] Confirmed **16:9 (`1920×1080`)**, **Theater**, **Fullscreen**, and **non-watch pages** (Home, Search, Shorts) remain 100% native.
- [ ] Confirmed toggling OFF restores native YouTube instantly with no leftover styles or duplicate DOM nodes.
- [ ] Verified zero `[WidePane]` errors in the browser console.
- [ ] Kept exact key parity across `extension/_locales/en/messages.json` and `extension/_locales/id/messages.json` (if UI text changed).
- [ ] Added no new permissions, no external network calls, and no polling intervals.
- [ ] Updated `docs/dom-map.md` or screenshots if the change affects DOM selectors or visible UI.
