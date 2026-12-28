# Privacy Policy for WidePane

**Last updated:** 2026-12-28

**The short version:** WidePane does not collect, track, sell, or share your personal information, browsing history, or YouTube watch activity. It makes zero network requests to developer or third-party servers. It only saves three simple on/off layout preferences in Chrome's built-in extension storage. Any recently watched Shorts metadata shown in the on-page history strip stays strictly in temporary tab memory and is cleared when the tab closes.

---

## 1. What Data Is Stored (and What Is Not Collected)

WidePane stores **only three non-personal boolean layout preferences**:

| Preference Key | Type | Purpose |
|----------------|------|---------|
| `enabled` | `true` / `false` | Remembers whether the ultrawide three-column layout on YouTube is turned on or off. |
| `showContext` | `true` / `false` | Remembers whether the right-hand recommendations and context column on YouTube watch pages is shown or hidden. |
| `enableShorts` | `true` / `false` | Remembers whether the three-column ultrawide layout on YouTube Shorts pages is turned on or off. |

**Temporary in-memory Shorts session trail:** While you browse YouTube Shorts with the Shorts wide layout enabled, WidePane temporarily keeps recently watched Shorts titles, channel names, and thumbnails strictly in tab memory (never saved to extension storage or disk) solely to display the on-page "Up next & history" strip. This temporary data is cleared automatically when you close or reload the tab and is never transmitted anywhere.

WidePane does **not** collect, store, log, or transmit any of the following:
- Personally identifiable information (name, email address, account ID, or IP address)
- Google or YouTube account credentials or authentication tokens
- Browsing history, watched video URLs, search queries, or watch time
- Comments, live chat messages, playlists, or any YouTube page content
- Clicks, scroll behavior, usage analytics, crash reports, or telemetry
- Cookies or cross-site tracking identifiers

---

## 2. How Data Is Stored (Chrome Sync Disclosure)

Your three boolean preferences (`enabled`, `showContext`, and `enableShorts`) are stored using Chrome's built-in `chrome.storage.sync` API.

- **When Chrome Sync is enabled:** Google Chrome automatically synchronizes these three preference flags across your signed-in Chrome browsers through Google's Chrome Sync servers, governed by the [Google Privacy Policy](https://policies.google.com/privacy). This off-device sync is managed solely by Chrome under your Google Account; the developer of WidePane (`Fahrurrozy27`) never receives or accesses this data.
- **When Chrome Sync is disabled:** Chrome stores these three preferences strictly locally on your device.

WidePane operates **no developer servers**, makes **zero outbound network requests** (no `fetch`, `XMLHttpRequest`, `WebSocket`, or beacon calls), and executes **no remotely hosted code**.

---

## 3. How Data Is Used

The three stored preferences are used exclusively to provide the extension's core layout feature:
- `enabled` toggles the ultrawide three-column layout on or off immediately across open YouTube tabs.
- `showContext` shows or hides the right-hand recommendations column on YouTube watch pages immediately across open YouTube tabs.
- `enableShorts` toggles the three-column ultrawide layout on YouTube Shorts pages on or off immediately across open YouTube tabs.

---

## 4. Browser Permissions Explained

WidePane requests the minimum permissions needed to work:
- **`storage`** — Used solely to save and synchronize the three boolean preferences listed above.
- **`https://www.youtube.com/*`** — Used solely to arrange existing YouTube watch page sections (video player, description, comments or live chat, and recommendations) and YouTube Shorts page sections (portrait video player, creator details, description, on-page queue strip, and comments) into a three-column layout on ultrawide browser windows, and to restore YouTube's native layout when turned off. WidePane never runs on or accesses any other website.

---

## 5. Third-Party Services & Data Sharing

WidePane does **not** use any third-party analytics, advertising, tracking, or crash-reporting services.

Because the developer (`Fahrurrozy27`) never collects or receives any user data, no user data is ever sold, rented, or shared with third parties (beyond Google Chrome's built-in Chrome Sync service synchronizing your three preference flags when you choose to enable Chrome Sync).

---

## 6. Data Retention and Deletion

Your three preferences are retained in Chrome extension storage only for as long as WidePane remains installed, while any temporary Shorts session titles and channel names held in tab memory are cleared immediately when the tab closes or reloads. You can delete your stored preferences at any time by:
1. **Uninstalling WidePane** from `chrome://extensions`, which removes its stored extension data; or
2. **Managing Chrome Sync** by disabling Extensions sync in `chrome://settings/syncSetup` or clearing synced Chrome data in your Google Account.

---

## 7. Children's Privacy

WidePane does not knowingly collect any personal information from anyone, including children under the age of 13.

---

## 8. Open-Source Transparency

WidePane is open source. You can inspect the complete source code to verify these privacy practices at:
`https://github.com/Fahrurrozy27/widepane`

---

## 9. Changes to This Policy

If WidePane's privacy practices ever change, this policy (and its hosted web page at `https://fahrurrozy27.github.io/widepane/privacy.html`) will be updated with a revised **Last updated** date and any material changes will be noted in the Chrome Web Store release notes.

---

## 10. Contact

For privacy questions or feedback, please reach out via:
- **Publisher:** `Fahrurrozy27`
- **Email:** `ilmifahrurrozynur@gmail.com`
- **Support & Issues:** `https://github.com/Fahrurrozy27/widepane/issues`
- **Homepage:** `https://github.com/Fahrurrozy27/widepane`

*WidePane is an independent open-source project maintained by Fahrurrozy27 and is not affiliated with, endorsed by, or sponsored by YouTube or Google.*
