# Laporan QC Independen — WidePane Shorts Studio (v1.2.0)

## Iterasi 2 (v1.2.0) — Verifikasi Ulang

> **Auditor:** Independent QC Inspector  
> **Tanggal:** 2026-12-28  
> **Target Re-Audit:** [`extension/shorts.js`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js), [`extension/shorts.css`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css), [`extension/manifest.json`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/manifest.json), [`extension/popup/*`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/popup/popup.html), [`extension/_locales/{en,id}/messages.json`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/_locales/en/messages.json), [`qa/harness/check-shorts.mjs`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/harness/check-shorts.mjs)  
> **Bukti Uji Independen (Re-run & Fresh Post-Fix Artifacts):**
> - `node qa/harness/check-shorts.mjs`: **227/227 PASS** (0 FAIL, 0 SKIP; naik dari 133/133 pada Iterasi 1 dengan tambahan asersi `BUG-S1`–`BUG-S9` & `P1`–`P5a`).
> - `node qa/harness/check.mjs` (regresi Watch Cockpit): **543/543 PASS** (0 FAIL, 2 SKIP tidak terukur).
> - `node tools/pack-cws.mjs`: **0 error, 0 warning** — `dist/widepane-v1.2.0.zip` (`50.58 KB`, 13 file runtime valid, `README.md` dikecualikan, 3 ikon PNG lolos IHDR).
> - Audit artefak QC pasca-perbaikan (timestamp `17:56–18:00`, strictly setelah `shorts.js` `17:40` & `shorts.css` `17:50`): [`qa/qc-shorts-extra-report.json`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/qc-shorts-extra-report.json), [`qa/qc-shorts-followup-report.json`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/qc-shorts-followup-report.json), [`qa/popup-metrics.json`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/popup-metrics.json).
> - Inspeksi visual langsung terhadap 12 screenshot pasca-perbaikan: `shorts-3440.png`, `shorts-3440-light.png`, `shorts-2560.png`, `shorts-2400.png`, `shorts-5120.png`, `shorts-3440-nav-down5.png`, `shorts-3440-close-comments-closed.png`, `shorts-3440-ratio34.png`, `shorts-3440-ratio34-closed.png`, `shorts-3440-comments-off.png`, `popup-dark.png`, dan `popup-light.png` (nol regresi visual).

### Ringkasan Eksekutif & Keputusan Akhir (Iterasi 2)

| Metrik | Iterasi 1 | Iterasi 2 (Tersisa) |
|---|---:|---:|
| **Blocker** | 0 | **0** |
| **Major** | 5 (`BUG-S1`–`BUG-S5`) | **0** *(5/5 CLOSED)* |
| **Minor** | 4 (`BUG-S6`–`BUG-S9`) | **0** *(4/4 CLOSED)* |
| **Persona Polish (#1–#5)** | 5 terbuka | **0** *(5/5 VERIFIED)* |
| **Verdict Akhir** | ❌ FAIL | **✅ PASS — Siap Rilis v1.2.0** |

### Status Penutupan Bug (`BUG-S1`–`BUG-S9`) & Persona Polish (#1–#5)

| ID | Severitas | Status | Bukti Audit Kode & Verifikasi Live/Visual |
|---|---|---|---|
| **BUG-S1** | Major | **CLOSED** | [`shorts.css:79-89`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L79-L89) memakai `--uw-s-player-w-measured` dengan jaminan lebar sayap `>= 420px`; [`shorts.js:1192-1277`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1192-L1277) memantau `#player-container` lewat `ResizeObserver` dan mensyaratkan **2 kali gagal beruntun** (`220ms`) sebelum `geomLatch` (tidak aktif saat transisi nav). Short `3:4` nyata (`shorts-3440-ratio34.png` & `shorts-3440-ratio34-closed.png`) lolos saat komentar terbuka (`677px`, `videoRatio=0.750`) maupun tertutup full-width (`903×1204`, `gapL=24px`, `gapR=24px`, 0 overlap); 3/3 percobaan root `/shorts` aktif. |
| **BUG-S2** | Major | **CLOSED** | [`shorts.css:138-150`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L138-L150) menengahkan `:is(.reel-video-in-sequence-thumbnail, .ytdShortsCarouselThumbnail)` (`left: 0; right: 0; inset-inline: 0; margin-inline: auto; translate: -30px`) dan menambahkan `margin-block-end: max(60px, calc(var(--uw-s-pad-y) * 3))` pada `.reel-video-in-sequence-new`. Live: `activeThumbX=1471`, `nextThumbX=1471`, `playerX=1471`, `nextSlotY=1328 > vpH=1300`. Seluruh screenshot (termasuk `shorts-3440-light.png`) 100% bebas garis/potongan Short berikutnya di tepi bawah. |
| **BUG-S3** | Major | **CLOSED** | [`shorts.js:198-246`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L198-L246) menghapus fallback klik indeks `items[1]` yang rawan salah klik Save/Share di locale non-EN/ID; deteksi struktural kini ketat di antara `like-button-view-model` dan `toggle-button-view-model`. `isCommentsDisabled()` mendeteksi Short Made-for-Kids tanpa tombol komentar → `maybeAutoOpenComments()` berhenti dini dan `#uw-shorts-right-empty` tampil rapi (`shorts-3440-comments-off.png` & `qc-shorts-followup-report.json` pada `TODdgN_TfZw`, `x=2233, w=720, h=1204`). |
| **BUG-S4** | Major | **CLOSED** | [`shorts.css:843-853`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L843-L853) menyamakan specificity `@container scroll-state(scrollable: block-start/block-end)` ke `html[data-uw-shorts-active="true"] ytd-shorts:not([hidden]) #uw-shorts-left .uw-s-desc::before/::after`. Live `shorts-2560`: awal `afterOpacity: "1", beforeOpacity: "0"`; setelah scroll (`scrollTop: 79`) `beforeOpacity: "1", afterOpacity: "0"`. Terlihat jelas pada `shorts-2560.png` & `shorts-3440-comments-off.png`. |
| **BUG-S5** | Major | **CLOSED** | [`shorts.css:871-907`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L871-L907) menghapus `!important` pada `@container uw-s-left (inline-size < 600px)` sehingga `@media (max-height: 980px)` menang alami. Live `shorts-2560` (`2560×950`): `cardWVar="76px"`, `cardRect: 76×135px`; `shorts-2400` (`2400×1100`): `cardWVar="80px"`, `cardRect: 80×142px`. |
| **BUG-S6** | Minor | **CLOSED** | [`shorts.js:1410-1437`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1410-L1437) mengamati `is-ads-overlay` langsung pada elemen `reel` aktif (`metaObserver`) serta `actionBar` secara terpisah. Live `qc-shorts-extra-report.json` (`edgeCases.simAd`): chip `"Sponsored"` langsung muncul saat atribut ditambahkan dinamis. |
| **BUG-S7** | Minor | **CLOSED** | [`shorts.css:628-643`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L628-L643) menyetel `position: relative; padding: 4px 6px 6px;` pada `.uw-s-track`. Live: `activeCardOffsetParent.cls === "uw-s-track"`, `offsetLeft: 6`; cincin outline biru kartu `NOW` utuh 4 sisi di seluruh screenshot. |
| **BUG-S8** | Minor | **CLOSED** | [`shorts.js:1354-1396`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1354-L1396) memindahkan attach `panelObserver` ke `attachDynamicObservers`, hanya `childList: true, subtree: false` pada `#anchored-panel` + `attributes: ['visibility'], subtree: false` pada panel anak langsung. Live `realScrollChurn` (`20 → 60` thread, `5.061` mutasi YouTube): **`leftMutations: 0`, `shortsStyleWrites: 0`, `uwAttrFlips: 0`**. |
| **BUG-S9** | Minor | **CLOSED** | Label bersih `Watched: N` ([`shorts.js:908`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L908), terlihat `Watched: 6` di `shorts-3440-nav-down5.png`), dedup `seenVid` di `collectSequence`, verifikasi `urlVideoId() === item.videoId` di `navigateToFilmstripCard`, deteksi klik komentar independen locale di `onDocumentClick`, serta `safeImageUrl()` wajib `https://` ([`shorts.js:154-158`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L154-L158)). |
| **Persona #1–#5** | Polish | **VERIFIED** | **#1** Story Card shrink-wrap (`flex: 0 1 auto`, nol ruang kosong besar di `shorts-3440-nav-down5.png`); **#2** Bar `#uw-shorts-right-reopen` (`Comments hidden` + `Show comments`, `dx=0px`, `shorts-3440-close-comments-closed.png` & `shorts-3440-ratio34-closed.png`); **#3** Kartu `+N` tanpa spam `"Up next"`, mask fade kanan `52px`, hairline `::after` + watermark play; **#4** Bahasa awam EN/ID (`Up next & history`, `Shorts wide layout`, 35/35 key paritas), tombol nav `36×36px`, shortcut `12px`, garis pemisah status popup (`popup-dark.png`/`popup-light.png`, tinggi `286px ≤ 290px`); **#5** `appendLinkedText()` ([`shorts.js:450-544`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L450-L544)) melinkifikasi URL polos & hashtag aman tanpa `innerHTML` (tampak biru klik-able di `shorts-3440-comments-off.png` & uji `P5a`) + nol sliver bawah. |

### Matriks Status Terkini (`S-A1`–`S-A10`, `SF1`–`SF8`, NFR)

| ID | Status Iter 1 | Status Iter 2 | Ringkasan Bukti Iterasi 2 |
|---|---|---|---|
| **S-A1** | FAIL | **PASS** | 3 kolom simetris Dark & Light (`3440×1300`), 0 bottom sliver (`BUG-S2`), Short `3:4` lolos penuh (`BUG-S1`), WCAG AA lolos (Dark min `5.76:1`, Light min `5.23:1`). |
| **S-A2** | PARTIAL | **PASS** | `2560×950` (`76×135px` — `BUG-S5`), `2400×1100` (`80×142px`), `5120×1340` (`mL=mR`), Guide `240→72px`, 0 overflow, 0 sliver, `3:4` aman. |
| **S-A3** | PASS | **PASS** | `1920×1080` native bersih & Fullscreen keluar/masuk pulih tanpa sisa atribut/node. |
| **S-A4** | PASS | **PASS** | `5× ArrowDown` / `3× ArrowUp`, komentar sticky & refresh, label bersih `Watched: 6` (`BUG-S9`). |
| **S-A5** | PASS | **PASS** | Klik `+1`, `-1`, `+3`, `-2` tepat ke target, outline `NOW` tak terpotong (`BUG-S7`), kartu `+N` bersih + fade kanan `52px`. |
| **S-A6** | PASS | **PASS** | Overlay metadata tersembunyi di seluruh skenario; subtitle 100% bebas timpa; kontrol atas & `#scrubber` utuh. |
| **S-A7** | PARTIAL | **PASS*** | Varian A terverifikasi penuh secara live (227/227); jalur Varian B (`cow-carousel`: `detectVariant`, `collectCarousel`, `shorts.css:130-145, 839`) lolos audit kode (*YouTube live A/B hanya menyajikan Varian A selama uji*). |
| **S-A8** | PASS | **PASS** | Transisi SPA `/shorts` ↔ `/watch` ↔ `/` bersih tanpa kebocoran atribut/node; Watch regression `check.mjs` **543/543 PASS**. |
| **S-A9** | PASS | **PASS** | Popup 3 sakelar bahasa awam EN & ID (35/35 key), status bridge live akurat (`Shorts wide layout turned off` dll.), tinggi `286px ≤ 290px`, rapid toggle foreground pulih 100% native. |
| **S-A10** | FAIL | **PASS** | 0 console error; Made-for-Kids live menampilkan `#uw-shorts-right-empty` (`BUG-S3`); `[is-ads-overlay]` dinamis menampilkan chip `Sponsored` (`BUG-S6`); manual close `✕` + bar `Show comments` + Audio Pivot + `... → Description` mulus. |
| **SF1–SF8** | 3 FAIL / 2 PARTIAL / 3 PASS | **8/8 PASS*** | Seluruh kebutuhan fungsional (`SF1`–`SF8`) terpenuhi (*`SF5` Varian B terverifikasi via audit kode karena server YouTube menyajikan Varian A*). |
| **NFR-SEC** | PASS | **PASS** | **0** `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`/`new Function`/`fetch`/`XHR`/`sendBeacon`/`setInterval` di seluruh 10 file runtime `extension/`; `appendSafeDescriptionNodes()` + `safeHref()` aman (allowlist `http:`/`https:`/`/`, `rel="noopener noreferrer"`, zero ReDoS); `safeImageUrl()` ketat `https://`; `permissions: ["storage"]` saja; **0 UTF-8 BOM & 0 mojibake**; `pack-cws.mjs` 0 error / 0 warning. |
| **NFR-PERF** | PASS | **PASS** | Idle 6 detik: `0` mutasi; scroll komentar `20 → 60` thread (`5.061` mutasi YouTube): **`0` mutasi `#uw-shorts-left`, `0` style writes, `0` attr flips** (`BUG-S8`). |

---

## Arsip Laporan Iterasi 1 (Baseline Sebelum Perbaikan)

> **Auditor:** Independent QC Inspector  
> **Tanggal:** 2026-12-28  
> **Target Audit:** `extension/shorts.js`, `extension/shorts.css`, `extension/content.js`, `extension/manifest.json`, `extension/popup/*`, `extension/_locales/{en,id}/messages.json`  
> **Dokumen Acuan:** [`docs/PRD-shorts.md`](../docs/PRD-shorts.md), [`docs/design-spec-shorts.md`](../docs/design-spec-shorts.md), [`docs/shorts-dom-map.md`](../docs/shorts-dom-map.md)  
> **Bukti Uji:**
> - Re-run existing harness: `node check-shorts.mjs` (**133/133 PASS**) & `node check.mjs` (**543/543 PASS**, 2 skipped)
> - Adversarial QC live harness baru: [`qa/harness/qc-shorts-extra.mjs`](harness/qc-shorts-extra.mjs) → [`qa/qc-shorts-extra-report.json`](qc-shorts-extra-report.json)
> - Follow-up diagnostic harness: [`qa/harness/qc-shorts-followup.mjs`](harness/qc-shorts-followup.mjs) → [`qa/qc-shorts-followup-report.json`](qc-shorts-followup-report.json)
> - Inspeksi visual langsung terhadap 15 screenshot (12 screenshot harness Engineer + 3 screenshot adversarial baru: `qc-shorts-native-desc.png`, `qc-shorts-audio-pivot.png`, `qc-shorts-live-comments-off.png`, `qc-shorts-root-trial1.png`).

---

## Ringkasan Eksekutif & Keputusan Akhir

| Metrik | Jumlah |
|---|---:|
| **Blocker** | **0** |
| **Major** | **5** (`BUG-S1` s.d. `BUG-S5`) |
| **Minor** | **4** (`BUG-S6` s.d. `BUG-S9`) |
| **Verdict Akhir** | **❌ FAIL** *(wajib perbaiki 5 temuan Major lalu re-verify sebelum rilis v1.2.0)* |

**Catatan Objektif:** Fondasi arsitektur, keamanan CWS (0 `innerHTML`, 0 `eval`, 0 `fetch`, `permissions: ["storage"]` saja), idle perf (0 mutasi selama 6 detik idle), jembatan status popup live di `/shorts`, navigasi Filmstrip multi-hop (`+3`/`-2`), Audio Pivot, `... → Description`, dan kontras WCAG Dark/Light sudah sangat kuat. Namun pengujian adversarial live mengungkap **5 bug Major nyata** yang luput dari harness Engineer (karena harness hanya menguji 1 Short 9:16 statis `f1bYUIxwjyM`, tidak mengecek posisi thumbnail peek bawah, tidak menguji Short 3:4/1:1, tidak menguji Short Made-for-Kids live, serta tidak mengecek computed `opacity` scroll-shadow & lebar kartu 76px di `2560×950`).

---

## 1. Matriks Evaluasi Kriteria Penerimaan (`S-A1`–`S-A10`, `SF1`–`SF8`, NFR)

### 1.1 Acceptance Criteria (`S-A1` s.d. `S-A10`)

| ID | Kriteria | Status | Bukti Keras |
|---|---|---|---|
| **S-A1** | Buka `/shorts/<id>` di `3440×1300` (Dark & Light) | **FAIL** | Pada Short 9:16 (`f1bYUIxwjyM`), 3 kolom sejajar (`720\|677+60\|720`, gap `24px`, 0 page scroll) dan seluruh 14 elemen Dark/Light lolos kontras WCAG AA (Dark min teks `5.76:1`, thumb `3.93:1`; Light min teks `5.23:1`, thumb `3.19:1`). **Namun gagal visual & fungsional:** (1) Thumbnail peek Short berikutnya di tepi bawah bergeser **`-384px` ke kiri** (`x=1087` vs player `x=1471`, menonjol di bawah Kolom 1 pada semua screenshot komentar terbuka — **`BUG-S2`**); (2) Short rasio `3:4` (`903×1204`, mis. `skzo31Yo3bk`, `ym6xk7hh5cc`) gagal `player-overlap` dan memaksa kembali ke native (**`BUG-S1`**). |
| **S-A2** | Responsif `2560×950`, `5120×1340`, `2400×1100` + toggle Guide (`240px`/`72px`) | **PARTIAL** | 0 overflow horizontal, rasio 9:16 utuh, dan centering Guide `240→72px` presisi (`mL=571, mR=571`), 32:9 presisi (`mL=1316, mR=1316`). **Namun:** (1) Di `2560×950`, lebar kartu Filmstrip tetap `80×142px` bukan `76×135px` sesuai Design Spec §1.3 & §2.4 karena `@container` pakai `!important` (**`BUG-S5`**); (2) Thumbnail peek bawah tetap bergeser kiri di semua viewport (`2560`, `2400`, `5120`, mini-guide — **`BUG-S2`**); (3) Short `3:4` gagal di semua viewport (**`BUG-S1`**). |
| **S-A3** | Kontrol negatif `1920×1080` & Fullscreen | **PASS** | `1920×1080`: `uwShortsActive=null`, `allShortsAttrs=[]`, `leftAsideCount=0`, popup melapor `"Window too narrow — widen your browser window"`. Fullscreen masuk → 100% native (`active=null, leftCount=0`); keluar Fullscreen → Studio pulih bersih (`active=true, leftCount=1`). |
| **S-A4** | Navigasi `5× ArrowDown` lalu `3× ArrowUp` | **PASS** | 6 video unik dikunjungi, panel komentar tetap terbuka (`8/8`), thread komentar refresh per Short, Story Card sinkron (6 judul unik), 1 `<aside>` tanpa duplikasi. *(Catatan minor: label `#5 · 6 watched` di `shorts-3440-nav-down5.png` terasa janggal saat slot DOM lama ter-evict — `BUG-S9`.)* |
| **S-A5** | Klik kartu Filmstrip (Up Next & Prev/History) + Short #0 | **PASS** | `+1` & `-1` lolos; uji adversarial multi-hop **`+3` (`k3pfA2WRbAA`)** dan **`-2` (`SWA89ARM6cQ`)** mendarat tepat di `videoId` target; kartu Prev menampilkan judul dari cache sesi; tombol `↑` disabled di Short #0 (`prevDisabled=true`). *(Catatan minor: outline kiri kartu `NOW` terpotong 2px & `offsetParent` salah — `BUG-S7`.)* |
| **S-A6** | Nol tumpang-tindih subtitle | **PASS** | `.ytReelPlayerOverlayViewModelMetadataContainer` tersembunyi di seluruh skenario (`opacity: 0; visibility: hidden; pointer-events: none`), kontrol atas (`ytd-shorts-player-controls`) & `#scrubber` tetap utuh, subtitle video 100% bebas overlay teks di semua screenshot. |
| **S-A7** | Paritas Varian A & Varian B (`cow-carousel`) | **PARTIAL** | Varian A teruji penuh secara live. **Varian B (`cow-carousel`) = 0 skenario teruji** (`variantsSeen: ["a"]` di `shorts-check-report.json` maupun 9 sesi live QC). Audit kode `detectVariant` / `collectCarousel` / `shorts.css:130-140` terlihat masuk akal untuk Varian B, namun tanpa uji live/simulasi DOM Varian B, paritas Varian B belum terverifikasi (`BUG-S9`). |
| **S-A8** | Navigasi SPA `/shorts` ↔ `/watch` ↔ Home + Back/Forward | **PASS** | `/watch` mengaktifkan Watch Cockpit bersih (`leftCount=0, shortsActive=null`); SPA balik ke `/shorts` mengaktifkan Studio tunggal (`leftCount=1, watchActive=null, watchWrappers=0`); SPA ke Home `/` menghapus seluruh atribut & node injeksi (`active=null, leftCount=0`). |
| **S-A9** | Toggle popup OFF/ON (`enabled` & `enableShorts`) + tinggi `≤ 290px` | **PASS** | Teruji live lewat popup window terpisah + rapid OFF/ON ×3 di foreground (`qc-shorts-followup-report.json`): pemulihan native instan (`active=null, attrs=[], leftCount=0, htmlOverflow=visible`, `--uw-s-*` bersih), aktif kembali tanpa duplikat, tinggi popup `275px ≤ 290px` (EN & ID), status live akurat di semua 4 kondisi (`/shorts` aktif, `enableShorts=false`, `enabled=false`, `1920×1080`). |
| **S-A10** | Edge case: komentar off, iklan `[is-ads-overlay]`, manual close `✕`, Audio Pivot, `... → Description`, 0 console error | **FAIL** | 0 console error di semua sesi; manual close `✕` + `ArrowDown` tetap tertutup (`dx=0px`); Audio Pivot (`engagement-panel-shorts-audio-pivot`) & native `... → Description` (`engagement-panel-structured-description`) berfungsi sangat mulus di Kolom 3. **Namun FAIL pada:** (1) Short Made-for-Kids live (`TODdgN_TfZw`) menghapus tombol komentar sama sekali sehingga `#uw-shorts-right-empty` **tidak pernah tampil** dan `maybeAutoOpenComments` polling 8× (**`BUG-S3`**); (2) `[is-ads-overlay]` dinamis pada `ytd-reel-video-renderer` tidak terdeteksi `metaObserver` (**`BUG-S6`**). |

### 1.2 Kebutuhan Fungsional (`SF1`–`SF8`) & NFR / Security / Design Spec

| ID | Kebutuhan | Status | Catatan Bukti |
|---|---|---|---|
| **SF1** | Layout 3 kolom terpusat adaptif terhadap Guide (`240`/`72`/`0px`) | **FAIL** | Gagal pada Short rasio `3:4` (`skzo31Yo3bk`, `ym6xk7hh5cc`, 2/9 load `/shorts` root — **`BUG-S1`**) & peek thumbnail bawah bergeser `-384px` (**`BUG-S2`**). |
| **SF2** | Kanvas bersih + Story Card sinkron (deskripsi scrollable + scroll shadow) | **PARTIAL** | Kanvas bersih & ekstraksi judul/channel/factoid/deskripsi akurat (1.109 chars, tanpa duplikasi tooltip). **Namun** scroll-state shadow pada `.uw-s-desc::before/::after` 100% mati (`opacity: 0` selalu) karena specificity CSS kalah (**`BUG-S4`**). |
| **SF3** | Auto-open komentar + hormati manual close `✕` + refresh `ArrowDown`/`Up` | **PASS** | Terverifikasi live: auto-open 1×, sticky & refresh di 8 langkah nav, manual close `✕` dihormati setelah `ArrowDown` tanpa lompatan Stage (`dx=0`), Audio Pivot & Description tidak dibajak. |
| **SF4** | Live Reel Filmstrip murni DOM `frame0.jpg` + cache sesi + klik lompat | **PASS** | Terverifikasi live: `+1`, `-1`, `+3`, `-2`, tombol `↑`/`↓`, cache sesi untuk Prev. *(Defect visual minor `BUG-S5`, `BUG-S7`, `BUG-S9`.)* |
| **SF5** | Paritas Varian A & Varian B (`cow-carousel`) | **PARTIAL** | Hanya Varian A yang pernah teruji (`BUG-S9`). |
| **SF6** | Transisi SPA bersih & pemulihan native instan | **PASS** | Terverifikasi `/shorts ↔ /watch ↔ /`, rapid toggle ×3 foreground, `1920×1080`, dan Fullscreen. Watch regression suite `check.mjs`: **543/543 PASS**. |
| **SF7** | Tema Dark/Light (0 warna hardcode) + iklan + komentar off + Short #0 | **FAIL** | Tema Dark/Light & kontras WCAG AA sangat baik (0 warna hardcode di luar scrim poster `#fff` / `rgb(0 0 0 / .*)`). Short #0 lolos. **Gagal** pada Short komentar nonaktif live (`BUG-S3`) dan observer iklan dinamis (`BUG-S6`). |
| **SF8** | Popup 3 sakelar + status bahasa awam EN & ID | **PASS** | Popup height `275px ≤ 290px`, 3 sakelar jelas, EN & ID key parity 100%, 0 jargon, bridge `{ uw: 'status' }` teruji live di tab `/shorts` (Active, Shorts Studio turned off, Turned off, Window too narrow). |
| **NFR-SEC** | Keamanan & Kepatuhan Chrome Web Store | **PASS** | Audit statis menyeluruh `extension/**`: **0** `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`, **0** `eval`/`new Function`, **0** `fetch`/`XMLHttpRequest`/`sendBeacon`, **0** `setInterval`. `manifest.json`: `permissions: ["storage"]` saja, 0 `host_permissions`. Semua `href`/`src` melewati `safeHref()` / `safeImageUrl()` / regex `https://i.ytimg.com/vi/...`. *(Saran minor: batasi `safeImageUrl` hanya `https:` agar tidak izinkan mixed-content `http:`.)* |
| **NFR-PERF** | Hygiene Observer & Idle Churn | **PASS** | Uji idle 6 detik (`qc-shorts-extra-report.json`): `uwAttrFlips=0`, `shortsStyleWrites=0`, `shortsChildMutations=0`, `leftChildMutations=0`, `leftAttrMutations=0`, `leftCharMutations=0`. Tidak ada leak listener saat rapid toggle ×3. *(Catatan optimasi minor `BUG-S8` saat scroll komentar memicu 4.890 mutasi subtree `#anchored-panel`.)* |

---

## 2. Daftar Bug Berdasarkan Severitas

### Blocker (0)
*(Tidak ada bug kategori Blocker keamanan/crash total; namun 5 bug Major di bawah ini wajib diperbaiki sebelum rilis.)*

---

### Major (5)

#### `BUG-S1` [Major] — Short non-9:16 (`3:4`, `4:5`, `1:1`) deterministik gagal `player-overlap` dan mematikan Shorts Studio (~22% feed `/shorts` live!)
- **Lokasi:** [`extension/shorts.css:78`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L78), [`extension/shorts.js:1087-1135`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1087-L1135)
- **Reproduksi:**
  1. Buka `https://www.youtube.com/shorts/skzo31Yo3bk` atau `https://www.youtube.com/shorts/ym6xk7hh5cc` di viewport `3440×1300` (atau buka `https://www.youtube.com/shorts` berulang kali — 2 dari 9 sesi uji langsung diarahkan YouTube ke Short rasio `3:4`).
- **Bukti:**
  - Kedua video memiliki rasio native `3:4` (`--ytd-shorts-player-ratio: 0.75`), sehingga YouTube merender `#player-container` selebar **`903×1204`** (`x=1341..2244`, dan setelah `translate: -30px` menjadi `x=1311..2214`).
  - `extension/shorts.css:78` meng-hardcode `--uw-s-video-w: calc(var(--uw-s-col-h) * 0.5625);` (`677px`), sehingga Kolom 1 (`#uw-shorts-left`) meluas sampai `right=1447` — **bertabrakan `136px`** dengan sisi kiri video (`x=1311`), dan Action Rail (`right=2274`) bertabrakan dengan Kolom 3 (`x=2233`).
  - Log aktual (`qc-shorts-extra-report.json`, `qc-shorts-followup-report.json`, & uji langsung `task-92`):
    `warn: [WidePane] Shorts Studio layout check failed (player-overlap); using native Shorts` → `Shorts Studio off` → `geomLatch` mengunci permanen Shorts Studio menjadi **nonaktif total** pada Short tersebut.
  - Selain itu, `checkGeometrySoon()` (`shorts.js:1105-1135`) hanya menunggu 1 `requestAnimationFrame` tunggal sebelum mengunci `geomLatch` secara permanen tanpa konfirmasi ulang bila terjadi frame transien saat boot.
- **Saran Perbaikan:**
  1. Di [`extension/shorts.css:78`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L78), ganti konstanta `0.5625` dengan variabel rasio YouTube:
     `--uw-s-video-w: min(calc(var(--uw-s-col-h) * var(--ytd-shorts-player-ratio, 0.5625)), calc(var(--uw-s-canvas-w) - 2 * var(--uw-s-pad-x) - 2 * var(--uw-s-gap) - var(--uw-s-rail-w) - 840px));`
  2. Di `syncCanvasMetrics(s)` ([`extension/shorts.js:1087-1101`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1087-L1101)), sinkronkan `--uw-s-video-w` secara aktual dari `Math.round(pr.width)` (dibatasi aman agar kedua sayap minimal `420px`, dan gunakan `getActiveReel(s)?.querySelector(SEL.playerBox) || s.querySelector(SEL.playerBox)`). Pada `3440×1300` untuk Short `3:4` (`903px`), `W_center=963px` dan `wing_w=720px` tetap muat lega (`total=2451px < 3200px`, margin `374px`/sisi!).
  3. Di `checkGeometrySoon()`, syaratkan **2 kali gagal beruntun** (jeda `~250ms`) sebelum mengunci `geomLatch` agar 1 frame transien boot tidak mematikan Studio permanen.

---

#### `BUG-S2` [Major] — Thumbnail peek Short berikutnya di tepi bawah melenceng `-384px` ke kiri di bawah Kolom 1 setiap kali panel kanan terbuka
- **Lokasi:** [`extension/shorts.css:138-140`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L138-L140)
- **Reproduksi:**
  1. Buka `https://www.youtube.com/shorts/f1bYUIxwjyM` di `3440×1300` (Dark atau Light), `2560×950`, `2400×1100`, atau `5120×1340` dengan panel Komentar / Deskripsi / Audio Pivot terbuka (`is-watch-while-mode`).
  2. Perhatikan tepi paling bawah layar (`y=1284..1300`) di bawah video & Kolom 1.
- **Bukti:**
  - Pengukuran live (`qc-shorts-extra-report.json` → `churnAndCss.diagnostics`):
    - `#player-container`: `x=1471, right=2149, w=677`
    - `slot1` (`.reel-video-in-sequence-new`): `x=1501, y=1284, w=677`
    - `thumb1` (`.reel-video-in-sequence-thumbnail`): **`x=1087, right=1765`** (`computed left: "-384px"`, `translate: "-30px"` — **meleset `384px` ke kiri dari player!**)
  - Terlihat jelas sebagai potongan gambar/kotak warna melenceng di bawah sisi kanan Kolom 1 pada `shorts-3440.png`, `shorts-3440-light.png`, `shorts-2560.png`, `shorts-5120.png`, `shorts-2400.png`, `shorts-3440-nav-down5.png`, `shorts-3440-nav-up3.png`, `shorts-3440-guide-toggle-mini.png`, `qc-shorts-native-desc.png`, dan `qc-shorts-audio-pivot.png`. Sebaliknya saat panel ditutup (`shorts-3440-close-comments-closed.png`), `left` kembali `0px` dan thumbnail sejajar sempurna.
  - **Akar Masalah:** Saat `[is-watch-while-mode]` aktif, YouTube menerapkan `left: calc(var(--anchored-panel-width)/-2 - 24px)` (`-384px` karena `--anchored-panel-width` diubah ke `720px`) pada `.reel-video-in-sequence-thumbnail`. `shorts.css:130-136` me-reset `left: 0 !important` hanya pada `ytd-reel-video-renderer`, namun **lupa me-reset `left`** pada `:is(.reel-video-in-sequence-thumbnail, .ytdShortsCarouselThumbnail)` di baris 138–140.
- **Saran Perbaikan:**
  Tambahkan reset koordinat horizontal yang sama pada [`extension/shorts.css:138-140`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L138-L140):
  ```css
  & :is(.reel-video-in-sequence-thumbnail, .ytdShortsCarouselThumbnail) {
    left: 0 !important;
    right: auto !important;
    inset-inline-start: 0 !important;
    inset-inline-end: auto !important;
    translate: calc(var(--uw-s-rail-w) / -2) 0 !important;
  }
  ```

---

#### `BUG-S3` [Major] — Short dengan komentar nonaktif (Made for Kids) menghilangkan tombol komentar sama sekali: kartu empty-state tidak tampil, retry loop 8×, dan risiko salah klik Save/Share di bahasa selain EN/ID
- **Lokasi:** [`extension/shorts.js:187-210`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L187-L210), [`extension/shorts.js:972-1047`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L972-L1047)
- **Reproduksi:**
  1. Buka Short Made-for-Kids live `https://www.youtube.com/shorts/TODdgN_TfZw` (CoComelon) di `3440×1300`.
- **Bukti (`qc-shorts-followup-report.json` + `qc-shorts-live-comments-off.png`):**
  - YouTube **tidak merender tombol komentar dengan `disabled`** — YouTube **menghapus tombol komentar sepenuhnya** dari `reel-action-bar-view-model`. Tombol yang tersisa hanya `[Like, Save, Share, Remix, Sound]`.
  - Karena `findCommentsButton()` mengembalikan `null`, `isCommentsDisabled()` (`shorts.js:207-209`) mengembalikan `false` → kartu empty-state `#uw-shorts-right-empty` (*"Comments are turned off for this Short."*, sesuai `docs/design-spec-shorts.md` §5) **tidak pernah ditampilkan** (`rightEmptyText: null`), meninggalkan ruang kosong hitam asimetris di Kolom 3.
  - `maybeAutoOpenComments()` (`shorts.js:972-1047`) tidak berhenti dini dan melakukan 8× retry timer (`~2.8s`) sia-sia.
  - **Risiko i18n serius (`shorts.js:196-202`):** Fallback struktural `items[1].querySelector('button')` hanya mengecualikan kata kunci EN/ID (`like|suka|save|simpan|share|bagikan|remix`). Di YouTube berbahasa selain EN/ID (mis. Jepang `"保存"`/`"共有"`, Jerman `"Speichern"`/`"Teilen"`), saat tombol Komentar absen maka `items[1]` adalah tombol **Save** atau **Share** — sehingga `maybeAutoOpenComments()` akan **mengklik Save/Share secara otomatis hingga 8 kali!**
- **Saran Perbaikan:**
  1. Hapus fallback klik berdasarkan indeks posisi `items[1]` di `findCommentsButton()` (terlalu berbahaya di locale non-EN/ID). Deteksi tombol komentar lewat `#comments-button button`, `button[aria-label*="comment" i]`, `button[aria-label*="komentar" i]`, atau atribut struktural/selector YouTube yang khusus untuk komentar (atau cek keberadaan panel `[target-id="engagement-panel-comments-section"]` / `yt-icon` path komentar).
  2. Di `isCommentsDisabled(s, reel)`: bila `reel-action-bar-view-model` sudah ter-render (`bar.querySelectorAll('button').length >= 2`) namun tombol komentar **absen** (atau `disabled`/`aria-disabled="true"`), dan bukan Short iklan (`!isAdShort(s, reel)`), kembalikan `true` agar `#uw-shorts-right-empty` tampil tenang dan `maybeAutoOpenComments()` langsung berhenti.

---

#### `BUG-S4` [Major] — Scroll-state shadow pada deskripsi Story Card (`::before` & `::after`) 100% tidak pernah tampil akibat kalah CSS specificity
- **Lokasi:** [`extension/shorts.css:431-452`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L431-L452) vs [`extension/shorts.css:741-752`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L741-L752)
- **Reproduksi:**
  1. Buka `https://www.youtube.com/shorts/f1bYUIxwjyM` di `2560×950` (deskripsi overflow: `scrollHeight=511 > clientHeight=430`).
  2. Scroll `.uw-s-desc` ke `scrollTop=81` (scrollable ke atas & bawah), lalu periksa `getComputedStyle(desc, '::before').opacity` dan `::after`.
- **Bukti (`qc-shorts-extra-report.json` → `compact2560`):**
  - `supportsScrollState: true`, `scrollH: 511, clientH: 430, scrollTop: 81`, namun **`beforeOpacity: "0"`** dan **`afterOpacity: "0"`**.
  - Terlihat juga di `shorts-2560.png` bahwa teks deskripsi terpotong mendadak di tepi bawah tanpa indikator bayangan/fade.
  - **Akar Masalah:** Aturan `opacity: 0` di `shorts.css:431` berada di dalam nesting `html[data-uw-shorts-active="true"] ytd-shorts:not([hidden])` dengan specificity **`(1, 4, 3)`**, sedangkan blok `@container scroll-state(...)` di `shorts.css:741-751` ditulis di luar nesting sebagai `html[data-uw-shorts-active="true"] #uw-shorts-left .uw-s-desc::before` dengan specificity **`(1, 2, 2)`**, sehingga **selalu kalah**! *(Catatan tambahan: pastikan juga nilai sintaks Chromium `scrollable: top` / `scrollable: bottom` vs `block-start` / `block-end` benar-benar aktif saat diuji ulang.)*
- **Saran Perbaikan:**
  Pindahkan aturan `@container scroll-state(...)` ke dalam cakupan specificity setara/lebih tinggi (`html[data-uw-shorts-active="true"] ytd-shorts:not([hidden]) #uw-shorts-left .uw-s-desc::before/::after`), dan verifikasi di `check-shorts.mjs` bahwa `opacity === "1"` ketika `.uw-s-desc` scrollable.

---

#### `BUG-S5` [Major] — `@media (max-height: 980px)` untuk kartu Filmstrip compact (`76×135px`) menjadi dead code karena kalah oleh `!important` pada `@container uw-s-left`
- **Lokasi:** [`extension/shorts.css:770-774`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L770-L774) vs [`extension/shorts.css:794-797`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L794-L797)
- **Reproduksi:**
  1. Buka `https://www.youtube.com/shorts/f1bYUIxwjyM` pada `2560×950` (`height <= 980px`, `leftW = 540px < 600px`).
- **Bukti (`qc-shorts-extra-report.json` → `compact2560` & `shorts-metrics.json` → `shorts-2560`):**
  - `cardWVar: "80px"`, `cardRect: { w: 80, h: 142 }` — bukan `76×135px` sebagaimana spesifikasi [`docs/design-spec-shorts.md`](../docs/design-spec-shorts.md) §1.3 & §2.4.
  - Karena setiap viewport `max-height: 980px` secara matematis selalu menghasilkan `--uw-s-wing-w <= 557px < 600px`, deklarasi `--uw-s-card-w: 80px !important;` di `@container uw-s-left (inline-size < 600px)` **selalu mengalahkan** `--uw-s-card-w: 76px;` (tanpa `!important`) di `@media (max-height: 980px)`, menjadikan aturan `76px` 100% dead code dan mengurangi ruang baca Story Card di layar pendek.
- **Saran Perbaikan:**
  Hapus `!important` pada `@container uw-s-left (inline-size < 600px)` (`shorts.css:770-786`) dan gunakan selector penuh `html[data-uw-shorts-active="true"] ytd-shorts:not([hidden]) #uw-shorts-left .uw-s-track` (specificity sama dengan blok `@media (max-height: 980px)` di bawahnya, sehingga `76px` menang secara alami berdasarkan urutan sumber).

---

### Minor (4)

#### `BUG-S6` [Minor] — `metaObserver` memantau `yt-reel-metapanel-view-model`, sehingga perubahan dinamis `[is-ads-overlay]` pada `ytd-reel-video-renderer` tidak terdeteksi
- **Lokasi:** [`extension/shorts.js:1233-1244`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1233-L1244)
- **Bukti (`qc-shorts-extra-report.json` → `edgeCases.simAd`):**
  - `const metaRoot = reel?.querySelector(SEL.metapanel) || reel;` menyebabkan `metaObserver` hanya memantau `yt-reel-metapanel-view-model` (anak), padahal atribut `is-ads-overlay` berada pada induknya (`ytd-reel-video-renderer`), dan atribut `disabled`/`aria-label` tombol komentar berada di saudara `reel-action-bar-view-model`.
  - Saat `reel.setAttribute('is-ads-overlay', '')` disetel setelah load, chip `"Sponsored"` tidak muncul (terlewat oleh `metaObserver`).
- **Saran Perbaikan:** Tambahkan `metaObserver.observe(reel, { attributes: true, attributeFilter: ['is-ads-overlay'] })` setiap kali `reel` berubah.

---

#### `BUG-S7` [Minor] — Outline biru kartu `NOW` terpotong di sisi kiri + `offsetParent` salah saat auto-centering Filmstrip
- **Lokasi:** [`extension/shorts.css:565-572`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L565-L572), [`extension/shorts.css:612-617`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.css#L612-L617), [`extension/shorts.js:885`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L885)
- **Bukti (`shorts-3440.png`, `shorts-3440-light.png`, `qc-shorts-extra-report.json`):**
  - `.uw-s-card[data-state="active"]` memakai `outline: 2px` + `outline-offset: 2px` (total butuh ruang `4px`), sedangkan `.uw-s-track` hanya memberi `padding: 4px 2px 6px` (`padding-inline: 2px`), sehingga tepi kiri cincin biru pada kartu `#1` terpotong.
  - `.uw-s-track` berstatus `position: static`, sehingga `activeCard.offsetParent` adalah `#uw-shorts-left` (`offsetLeft: 19` bukan `2`), menggeser rumus `targetScroll` sebesar `17px`.
- **Saran Perbaikan:** Setel `position: relative; padding: 4px 5px 6px;` pada `.uw-s-track`.

---

#### `BUG-S8` [Minor] — `panelObserver` rentan race saat cold-boot (`firstTurn` saja) dan terlalu luas (`subtree: true, childList: true`) saat scroll komentar
- **Lokasi:** [`extension/shorts.js:1195-1212`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1195-L1212), [`extension/shorts.js:1319-1322`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1319-L1322)
- **Bukti (`qc-shorts-followup-report.json` → `realScrollChurn`):**
  1. Jika `#anchored-panel` belum mounted tepat saat `firstTurn` (`attachBaseObservers`), `panelObserver` tidak akan pernah dipasang selama sesi Shorts berlangsung.
  2. Saat scroll komentar (`20 → 60` thread), `#anchored-panel` menghasilkan **4.890 mutasi `childList`** yang terus memicu `panelObserver` → `scheduleSync(60)` (walau ter-debounce & 0 `shortsStyleWrites`, tetap memicu 4 mutasi kerja ulang tak perlu di `#uw-shorts-left`).
- **Saran Perbaikan:** Pindahkan pemasangan `panelObserver` ke `attachDynamicObservers(s, reel)` (lazy attach dengan referensi `observedAnchored`), dan pisahkan observasi: `childList: true, subtree: false` pada `#anchored-panel` (hanya anak panel langsung) + `attributes: true, subtree: false, attributeFilter: ['visibility']` pada tiap `ytd-engagement-panel-section-list-renderer` anak langsung — nol wakeup saat user scroll ribuan komentar!

---

#### `BUG-S9` [Minor] — Cakupan uji Varian B (`cow-carousel`) nihil + 3 detail ketahanan di `shorts.js`
- **Lokasi:** [`extension/shorts.js:753-768`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L753-L768), [`extension/shorts.js:806-810`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L806-L810), [`extension/shorts.js:921-927`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L921-L927), [`extension/shorts.js:1071-1073`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/extension/shorts.js#L1071-L1073), [`qa/shorts-check-report.json:6`](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/shorts-check-report.json#L6)
- **Bukti & Detail:**
  1. **Varian B belum pernah teruji:** `variantsSeen: ["a"]` — tidak ada uji live maupun uji simulasi DOM `ytd-shorts[cow-carousel]` di harness.
  2. **Label paradoks `#5 · 6 watched`:** Pada `shorts-3440-nav-down5.png`, saat YouTube mendaur ulang slot DOM lama, `activeIdx` mentok di `4` (`#5`) sementara `sessionCache.size` naik ke `6` (`#5 · 6 watched`). Sebaiknya tampilkan indeks kumulatif sesi atau hanya `${watchedCount} watched` bila slot awal sudah tergeser.
  3. **Dedup & verifikasi target:** `collectSequence()` (`shorts.js:753-768`) tidak punya `seenVid` deduplication seperti `collectCarousel()`; `navigateToFilmstripCard()` (`shorts.js:921-927`) berhenti saat `urlVideoId() !== startVid` tanpa memverifikasi `urlVideoId() === item.videoId`.
  4. **i18n manual click komentar:** `onDocumentClick()` (`shorts.js:1071-1073`) hanya mencocokkan `aria-label` EN/ID (`comment|komentar`); pengguna dengan bahasa antarmuka YouTube lain tidak akan menyetel `userClosedComments` saat klik ulang tombol komentar.

---

## 3. Ringkasan Hasil Uji Tambahan yang LULUS Penuh

1. **WCAG Contrast Audit (Dark & Light, `3440×1300`):**
   - **Dark:** Title `16.97`, Channel `16.97`, Handle `8.25`, Subscribe `16.97`, Factoid chip `6.43`, Related link chip `5.76`, Description `16.97`, Desc link `7.40`, Filmstrip title `16.97`, Filmstrip meta `8.25`, `NOW` badge `7.40`, Keys `8.25`, `<kbd>` `13.23`, Scrollbar thumb `3.93` *(semua lolos AA)*.
   - **Light:** Title `19.17`, Channel `19.17`, Handle `6.29`, Subscribe `19.17`, Factoid chip `5.63`, Related link chip `5.23`, Description `19.17`, Desc link `5.84`, Filmstrip title `19.17`, Filmstrip meta `6.29`, `NOW` badge `5.84`, Keys `6.29`, `<kbd>` `17.16`, Scrollbar thumb `3.19` *(semua lolos AA)*.
2. **Popup Status Bridge Live pada Tab `/shorts`:**
   - Aktif `3440×1300`: `"Active on this tab"` (tinggi popup `275px`)
   - Toggle `#enableShorts` OFF: `"Shorts Studio turned off"` (`pageActive=null, leftCount=0`)
   - Toggle `#enabled` OFF: `"Turned off"` (`recsDisabled=true, shortsDisabled=true`)
   - Resize ke `1920×1080`: `"Window too narrow — widen your browser window"` (`pageActive=null, leftCount=0`)
3. **Panel Native Alternatif di Kolom 3:**
   - `... → Description` → `engagement-panel-structured-description` tampil stabil di `x=2233, w=720, h=1204`, tidak dibajak kembali oleh auto-open komentar; klik tombol komentar mengembalikan `engagement-panel-comments-section`.
   - Klik ikon Sound (`pivot-button-view-model a`) → `engagement-panel-shorts-audio-pivot` tampil mulus di Kolom 3 (`x=2233, w=720, h=1204`, 0 error).
4. **Idle Churn 6 Detik & Rapid Toggle ×3 (Foreground):**
   - 0 mutasi di `<html>`, `ytd-shorts`, maupun `#uw-shorts-left` selama 6 detik idle.
   - Rapid `enableShorts` OFF/ON ×3 di foreground menghasilkan tepat `1` `<aside id="uw-shorts-left">`, 0 error, dan pembersihan 100% saat OFF final.
5. **Multi-Hop Filmstrip (`+3` & `-2`):**
   - Klik `+3` mendarat tepat di `k3pfA2WRbAA`; klik `-2` mendarat tepat di `SWA89ARM6cQ`.
6. **Watch Regression (`check.mjs`):** 543/543 PASS (2 skipped).

---

## 4. Kesimpulan & Langkah Selanjutnya

**Verdict: ❌ FAIL** — 0 Blocker, **5 Major**, **4 Minor**.  
Semua 5 bug Major memiliki perbaikan terlokalisasi dan berisiko rendah pada `extension/shorts.css` dan `extension/shorts.js`. Setelah Engineer memperbaiki `BUG-S1` s.d. `BUG-S5` (dan idealnya `BUG-S6`–`BUG-S9` + uji simulasi Varian B `cow-carousel`), jalankan ulang `verify-shorts.mjs`, `check-shorts.mjs`, `qc-shorts-extra.mjs`, `qc-shorts-followup.mjs`, dan `check.mjs` untuk re-audit QC.
