---
name: Bug report (Layout / YouTube DOM change)
about: Report a broken layout, missing column, or YouTube update issue
title: "[Bug] "
labels: bug
assignees: ""
---

## Summary
A clear, concise description of what looks wrong or stopped working in WidePane.

## Expected vs. Actual Behavior
- **Expected:**
- **Actual:**

## Environment
- **Screen resolution:** *(e.g. `3440×1440`, `2560×1080`, `5120×1440`)*
- **OS & display scaling %:** *(e.g. Windows 11 @ 100% or 125%, macOS)*
- **Browser & version:** *(e.g. Chrome 134, Edge, Brave)*
- **Extension version:** *(check `chrome://extensions`, e.g. `1.1.0`)*
- **YouTube theme:** `[ ] Dark` / `[ ] Light`
- **Page / URL type:**
  - `[ ]` Standard video (`/watch?v=...`)
  - `[ ]` Livestream (`/watch?v=...` or `/live/<id>`)
  - `[ ]` Premiere
  - `[ ]` Live Chat Replay
  - `[ ]` Playlist / Mix
- **Sample public YouTube URL (optional):**

## Extension Popup State
- **Widescreen layout toggle:** `[ ] ON` / `[ ] OFF`
- **Show recommendations column toggle:** `[ ] ON` / `[ ] OFF`
- **Status message shown in popup:** *(e.g. "Active on this tab" / "Aktif di tab ini")*

## Browser Console `[WidePane]` Logs
Open DevTools (`F12`) → **Console** → filter by `[WidePane]` and paste any output below:

```text
(paste [WidePane] console logs here, or "none")
```

## Optional: YouTube Layout Attributes (for A/B experiments)
Run `document.querySelector('ytd-watch-flexy')?.getAttributeNames()` in the YouTube Console and paste the result if relevant:

```text
(paste attribute list here)
```

## Screenshots
Attach a full-window screenshot if possible — it helps diagnose layout or DOM shifts immediately.
