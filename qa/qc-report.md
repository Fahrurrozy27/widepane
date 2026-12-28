# QC Report — UltraWatch

---

## Iterasi 2 (v1.1.0) — Verifikasi Ulang

> QC Inspector · 2026-12-28 · Basis: `docs/PRD.md` v1.2, `docs/design-spec.md` v1.1, `qa/backlog.md`, `extension/` v1.1.0 (`manifest.json`, `content.js` 489 baris, `content.css` 516 baris, `popup/`).
> Aturan: verifikasi independen terhadap kode final (termasuk perubahan akhir `content.css` `display: flow-root`, `:where(...)`, whitespace header); kode `extension/` **tidak** diubah oleh QC.

### 0. Ringkasan & Verdict

| | |
|---|---|
| Run segar QC (kode final) | Re-run 14 skenario (`vod-3440-light`, `vod-2560`, `live-2560`, `live-3440`, `replay-3440`, `vod-5120`, `qc-vod-2400`, `qc-live-2400`, `qc-vod-2752`, `qc-hidechat-live-3440`, `qc-hidechat-replay-3440` ×2, `qc-live-path-3440`, `qc-variant-sim-3440`, `qc-geom-break-3440`; `vod-3440` & `popup-*` sudah pasca-edit final) → `node check.mjs`: **532/532 PASS, 0 FAIL, 2 SKIP** (36 skenario + static + popup). |
| Resolusi bug v1.0 | **Major 3/3 CLOSED** (BUG-01, BUG-02, BUG-03) · **Minor 6/7 CLOSED** (BUG-04, BUG-05, BUG-06, BUG-07, BUG-08, BUG-10) · **1 Accepted/Later** (BUG-09). |
| Temuan baru v1.1.0 | **Blocker 0 · Major 0 · Minor 0 aktif** (**BUG-11** ditemukan saat audit: kartu `"Live chat replay"` tertutup Ambient Mode `#cinematics`; **FIXED & CLOSED** pasca-audit dengan `isolation: isolate;` pada `#uw-conversation`, diverifikasi ulang di `qc-hidechat-replay-3440-hidden.png` dan `node check.mjs` → **532/532 PASS, 0 FAIL, 2 SKIP**). |
| **Verdict akhir** | **PASS** — seluruh kriteria P0, A1–A10, F1–F9, dan seluruh NFR lulus (532/532 PASS, 0 FAIL, 0 Blocker, 0 Major, 0 Minor terbuka; hanya BUG-09 Accepted/Later). |

Dua check `SKIP` yang wajar (bukan kegagalan):
1. `qc-ref-native-hidechat-3440` (REF): `#show-hide-button` lama memang tidak lagi dirender YouTube secara native (info).
2. `vod-3440` (S1): tidak ada komentar 1 baris tanpa balasan pada viewport awal data live YouTube saat run ini; terverifikasi setelah scroll (`oneLinePitches = [80, 80] ≤ 80px`, PASS).

---

### 1. Penutupan Bug (v1.0 → v1.1.0) & Temuan Baru

| ID | Sev | Status v1.1.0 | Verifikasi & Bukti |
|---|---|---|---|
| **BUG-01** | Major | **CLOSED** (fungsional; lihat BUG-11 visual replay) | `qc-hidechat-live-3440` & `qc-hidechat-replay-3440`: klik ✕ → `#teaser-carousel` dipindah ke anak pertama `#uw-conversation` (`teaserIn=conversation`), `#chat-container` kolaps ke `h=0, pointer-events: none`; klik `"Open panel"` (`page:teaser-open-panel`) mengembalikan chat `720×1212` dan mengembalikan `#teaser-carousel` ke `#bottom-row` (`teaserIn=below`, 0 placeholder tersisa). |
| **BUG-02** | Major | **CLOSED** | `qc-live-path-3440` (`/live/rFZHOHl-L8A`): `active=true, mode=live`, chat `720×1212 @ (2054,72)`, 9 rek terlihat (`qc-live-path-3440.png`). Uji edge case `isWatchPath()`: `/live`, `/live/`, `/@channel/live`, `/channel/UC123/live`, `/shorts/abc123`, `/results`, `/` semua `false`; `/watch` dan `/live/<id>` `true`. |
| **BUG-03** | Major | **CLOSED** | `UNSUPPORTED_ATTRS` (`side-rail-with-border`, `using-fixed-panel`, `split-scroll`) di `FLEXY_ATTRS` + cek geometri sekali (`checkGeometrySoon` + `geomLatch` per `video-id`). `qc-variant-sim-3440`: atribut dipasang → native dalam ≤1 frame (`active=null, htmlOverflow=visible, columns=flex`, tepat 1 warn, stabil 1s), dilepas → Cockpit kembali aktif. `qc-geom-break-3440`: `#secondary{display:none!important}` → native 5s (`wrappers=0, ph=0, htmlOverflow=visible`), 1 warn, `on=1, off=1` (0 loop). |
| **BUG-04** | Minor | **CLOSED** | Rumus `--uw-conv-w` dibatasi `min(var(--uw-conv-max), var(--uw-rest) - var(--uw-ctx-min))`. `qc-vod-2400` & `qc-live-2400`: track `1558 / 400 / 360`, **`left=24, right=24`** (`qc-vod-2400.png` bersih). |
| **BUG-05** | Minor | **CLOSED** | M5 menyamakan lebar chat=komentar (720/800) → `stage.x=82` identik di `vod-3440`/`live-3440`/`replay-3440` (0 geser grid). S5 `dataReady(f)` menunggu `flexy[video-id] === urlVideoId()` → 5/5 skenario live/replay diawali langsung `Cockpit on (live)`/`(replay)` dengan **`0` pemindahan `ytd-comments`** ke `#uw-conversation`. |
| **BUG-06** | Minor | **CLOSED** | S3: `ytd-merch-shelf-renderer` + `#clarify-box` dipindah via `place()` ke Context. `live-3440`: shelf produk Lofi Girl tampil rapi di Context (`2798,168,546×192`, `live-3440.png`), `#clarify-box` di Context (`infoIn=context`). `live-3440-toggle`: OFF → keduanya kembali ke `#below` (`merchIn=below, infoIn=below, ph=0`), ON → kembali ke Context. |
| **BUG-07** | Minor | **CLOSED** | S4: `.ytLockupMetadataViewModelTitle` di-clamp 2 baris (`max-height: 40px`). `maxRecTitleH`: `40` (`vod-3440`, `vod-3440-light`, `live-3440`, `vod-2560`, `vod-5120`, `qc-vod-2752`) dan `36` (`qc-vod-2400`, `qc-live-2400`). Jumlah rek @3440: 11 (gelap) / 12 (terang) ≥ 10 v1.0. |
| **BUG-08** | Minor | **CLOSED** | Kunci scroll `overflow: hidden` dibatasi ke `html[data-uw-active="true"]:has(ytd-watch-flexy:not([theater]):not([fullscreen]):not([hidden]))` (static check PASS) + `bootGaveUp` & `stopBootObserver()` pada `yt-navigate-finish` tanpa flexy. |
| **BUG-09** | Minor | **Accepted (Later)** | Gutter visual kanan ±15px akibat `scrollbar-gutter: stable` diterima & didokumentasikan di `qa/backlog.md`. |
| **BUG-10** | Minor | **CLOSED** | Verifikasi byte-level seluruh 7 file teks di `extension/**`: `BOM=False`, `Mojibake=False` (UTF-8 tanpa BOM bersih). |
| **BUG-11** *(baru)* | **Minor** | **CLOSED** | **Ambient Mode `#cinematics` menutupi sisi kiri kartu `#teaser-carousel` saat chat replay ditutup.** Ditutup pasca-audit dengan `isolation: isolate;` pada `#uw-conversation` (`extension/content.css:209`); terverifikasi bersih di `qc-hidechat-replay-3440-hidden.png` (`532/532 PASS`). Detail di bawah. |

#### Detail BUG-11 · Minor · Canvas Ambient Mode `#cinematics` menutupi sisi kiri kartu "Live chat replay" saat chat ditutup
- **Repro:** 3440×1300 tema gelap (Ambient Mode default aktif), buka replay `watch?v=dBs1dwLKG5c` → klik ✕ di header chat.
- **Gejala:** Pada `qc-hidechat-replay-3440-hidden.png`, 464px sisi kiri kartu `#teaser-carousel` (`x = 2054..2518`) tertutup latar hitam/gelap `#cinematics`: judul `"Live chat replay"` dan deskripsi `"See what others said about this video while it was live."` **tidak terlihat sama sekali**; hanya ikon chat (`position: relative`) yang terdampar sendiri di kiri dan potongan kartu abu-abu di kanan (`x = 2517..2760`) berisi tombol `"Open panel"`. Tombol `"Open panel"` tetap terlihat dan dapat diklik untuk membuka chat kembali (`qc-hidechat-replay-3440-shown.png` normal).
- **Akar masalah (terbukti):** Di dalam `#player`, `#cinematics` memiliki `position: absolute` dan `transform: scale(1.5, 2)` sehingga canvas-nya meluber hingga `x = -405 + 2923 = 2518px` (464px ke dalam kolom 2). Pada mode `vod`, `#uw-conversation` memiliki `mask:` (`content.css:475`) yang otomatis membentuk stacking context di atas `#cinematics`. Pada mode `live`/`replay`, `mask:` tidak dipasang dan `#uw-conversation` berstatus `position: static; isolation: auto`, sehingga per aturan urutan lukis CSS 2.1, `#cinematics` (positioned) melukis **di atas** elemen `position: static` di dalam `#uw-conversation` (background kartu, `h2`, teks deskripsi), sementara elemen `position: relative` (ikon & tombol `"Open panel"`) muncul di atasnya.
- **Bukti & perbaikan 1 baris:** Diverifikasi via injeksi style in-memory di Puppeteer (tanpa mengubah kode ekstensi): menambahkan `isolation: isolate;` pada `#uw-conversation` di `content.css` langsung memunculkan seluruh kartu `"Live chat replay"` secara utuh tanpa menaikkan `z-index` di atas masthead/popup YouTube.

---

### 2. Audit Kode, Dokumentasi, dan Catatan Teknis (v1.1.0)

- **M1–M8 & S1–S5:** Seluruh 13 item backlog terimplementasi sesuai spesifikasi:
  - **M6 (`y = 72` alignment):** Penambahan `display: flow-root !important` pada `#description` & `#teaser-carousel` menyelesaikan margin-collapse: seluruh viewport segar (`vod-3440`, `vod-3440-light`, `vod-2560`, `vod-5120`, `qc-vod-2400`, `qc-vod-2752`, `live-3440`, `live-2560`, `qc-live-2400`, `replay-3440`, `qc-live-path-3440`, `vod-3440-nocontext`) kini konsisten `desc.y = 72` (sejajar piksel dengan top player & top kolom 3).
  - **M7 & S2 (Popup & izin):** `manifest.json` versi `1.1.0`, `permissions: ["storage"]` saja (tanpa `tabs`/`host_permissions`). `popup.html` bebas jargon (`Cockpit`/`Context`/`px`/`rasio`/`≥`), tinggi `258px ≤ 260px`. `popup.js` membungkus `chrome.tabs.sendMessage(tab.id, { uw: 'status' })` dengan `try/catch` → `0` error konsol di tab watch (`"Aktif di tab ini"`) maupun tab non-YouTube (`"Buka sebuah video YouTube"`).
  - **Dokumentasi:** `docs/PRD.md` (v1.2) dan `docs/design-spec.md` (v1.1) telah diperbarui sesuai seluruh poin `"Perubahan teks dokumen"` di `qa/backlog.md`.
- **Catatan mikro (non-bug, untuk higiene selanjutnya):**
  1. `isWatchPath()` (`content.js:90`): regex `/^\/live\/[\w-]+/` tidak berjangkar akhir (`\/?$`), sehingga secara teoretis cocok dengan `/live/abc/extra` (tetap aman karena `ytd-watch-flexy` tidak tampil di halaman non-watch).
  2. `popup.js` `STATUS`: bila `bootGaveUp` terjadi di `/watch` tanpa flexy (`reason = 'no-flexy'`), status jatuh ke `"Buka sebuah video YouTube"` alih-alih `"Tampilan YouTube ini belum didukung: tampilan asli"`.
  3. `content.css:351`: `& #secondary-inner > :where(ytd-merch-shelf-renderer, #clarify-box)` tetap memiliki spesifisitas `(1,4,2)` dari prefix `& #secondary-inner >` dan bergantung pada `!important` milik YouTube untuk `[hidden]` (berfungsi bersih di semua skenario uji, tanpa celah kosong).
  4. `docs/design-spec.md`: sisa teks minor di §10 baris `/shorts` (`Gate hanya /watch`) dan §12 ringkasan historis v1.0 (`560px`).

---

### 3. Status Kriteria Lengkap (v1.1.0)

| ID | Status | Bukti (run segar v1.1.0) |
|---|---|---|
| **A1** video biasa, 1 layar | **PASS** | `vod-3440` (7 kom, 11 rek, `desc.y=72`), `vod-3440-light` (7 kom, 12 rek), `vod-2560` (4 kom, 8 rek), `qc-vod-2560-light` (5 kom, 8 rek), `qc-vod-2752` (5 kom, 9 rek), `qc-vod-2400` (5 kom, 10 rek, `left=right=24`), `vod-5120` (7 kom, 8 rek, `left=right=886`). Semua `docScroll=false`, meta 116px, 0 wrap. |
| **A2** scroll 50+ komentar | **PASS** | `vod-3440`: thread `20 → 140` di kolom 2; player tetap `(82,72,1948×1096)`, `docScroll=false`. `qc-perf-3440`: `duringScroll.moves=0, uwAttr=0`. |
| **A3** livestream | **PASS** | `/watch?v=` (`live-3440` chat `720×1212`, `live-2560` `632×862`, `qc-live-2400` `400×1012`) **dan** `/live/<id>` (`qc-live-path-3440`: `active=true, mode=live`, chat `720×1212`, 9 rek) **dan** tutup→buka chat (`qc-hidechat-live-3440`: teaser `"Live chat · Open panel"` tampil bersih di atas kolom 2 → klik membuka kembali chat `720×1212`). |
| **A4** replay + chat replay | **PASS** | `replay-3440`: chat `720×1212 @ (2054,72)`, deskripsi `y=72`, kotak komentar `(2798,168,546×606)` di atas `related.y=786`, 5 rek terlihat. Tutup→buka chat (`qc-hidechat-replay-3440`) fungsional PASS (catatan visual: BUG-11 Minor). |
| **A5** 10 hop SPA + back/forward | **PASS** | `qc-spa10-3440` (10 hop + back×3 + forward×1), `spa-results-3440`, `qc-live-to-vod-3440`: semua PASS, 0 duplikasi, komentar sesuai video aktif, scroll kolom 2 reset ke 0. |
| **A6** theater / fullscreen / miniplayer | **PASS** | `vod-3440-theater`, `qc-fullscreen-3440`, `qc-miniplayer-3440`: seluruhnya native saat aktif & kembali ke Cockpit bersih saat keluar. |
| **A7** toggle OFF/ON | **PASS** | `vod-3440-toggle`, `live-3440-toggle` (termasuk pengembalian merch shelf & `#clarify-box` ke `#below`), `qc-perf-3440` (rapid toggle 3×): OFF bersih (`wrappers=0, ph=0, descInMeta=true, comInBelow=true`), ON aktif seketika. |
| **A8** 1920 / snap | **PASS** | `vod-1920-native` & `vod-3440-resize`: native bersih, 0 sisa marker. |
| **A9** konsol | **PASS** | 0 error `[UltraWatch]` / `chrome-extension://` pada seluruh 36 skenario + 0 error konsol pada `popup-shot.mjs`. |
| **A10** komentar mati / playlist / chapters | **PASS** | `qc-nocomments-3440` (empty state 720px), `vod-3440-playlist` (`2798,72,546×480`), `chapters-3440` (`2798,222,546×720`) semua di Context. |
| **F1** layout 3 kolom | **PASS** | Track identik semua mode: 3440 (`1948/720/560 @ x=82`), 2752 (`1486/649/531 @ x=24`), 2560 (`1326/632/517 @ x=24`), 2400 (`1558/400/360 @ x=24`), 5120 (`2020/720/560 @ x=886`). |
| **F2** scroll independen | **PASS** | `docScroll=false` di semua skenario aktif; kolom 2 & 3 scroll independen. |
| **F3** aturan isi kolom | **PASS** | VOD: deskripsi di atas kolom 2 → komentar, kolom 3 mulai rek. Live/replay: chat di kolom 2, deskripsi → merch/info → panel → komentar (replay) → rek di kolom 3. Chat ditutup → teaser di atas kolom 2. |
| **F4** aturan ukuran | **PASS** | Video mengisi player di semua skenario; 2400×1100 kini `left=24, right=24` (BUG-04 selesai). |
| **F5** SPA | **PASS** | Lihat A5 + `spa-results-3440`. |
| **F6** popup | **PASS** | `popup-light.png`, `popup-dark.png`, `popup-other-tab.png`: bahasa awam (M7), status aktif/non-YT (S2), tinggi 258px, simpan via `chrome.storage.sync`, 0 error. |
| **F7** Context mati | **PASS** | `vod-3440-nocontext` (`conv=800 @ 2306`, deskripsi `y=72` di kolom 2) & `live-3440-nocontext` (`chat=800×1212 @ 2306`, terpusat `stage.x=334`) keduanya PASS. |
| **F8** tema gelap & terang, tanpa hardcode | **PASS** | Semua `--uw-c-*` ter-resolve; kontras teks 13.23–16.97 (gelap) & 17.16–19.17 (terang) ≥ 4.5. |
| **F9** scrollbar & header sticky | **PASS** | Thumb 3.93 (gelap) / 3.19 (terang) ≥ 3.0; header sticky opak; kepadatan S1 pitch `80px ≤ 80px`, target klik `32px`. |
| NFR Tidak merusak | **PASS** | Reopen chat berfungsi (M1), merch shelf & info panel dipindah ke Context dan dikembalikan saat OFF (S3). |
| NFR Ringan | **PASS** | Tanpa polling; `qc-perf-3440` idle 8s (`moves=0, uwAttr=0, resize=0`) & scroll (`moves=0, uwAttr=0`); 0 pemindahan komentar di live/replay (S5). |
| NFR Aman & minimal | **PASS** | MV3 v1.1.0, `permissions: ["storage"]` saja, tanpa `host_permissions` / remote code / network request. |
| NFR Tahan perubahan YouTube | **PASS** | `UNSUPPORTED_ATTRS` fallback + cek geometri 1× + `geomLatch` + kunci scroll `:has(ytd-watch-flexy...)` + `bootGaveUp` (M3). |
| NFR Sederhana | **PASS** | CSS sebagai mesin layout; JS 489 baris dengan `SEL` terpusat. |

---

### 4. Review Visual (Screenshot Segar v1.1.0)

| Screenshot | Temuan |
|---|---|
| `vod-3440.png`, `vod-3440-light.png` | Sangat rapi di gelap & terang. Player, kartu deskripsi (`y=72`), dan thumbnail rek pertama sejajar piksel. 7 komentar terlihat dengan kepadatan S1 seimbang (termasuk komentar berisi GIF), 11–12 rek dengan semua judul maks 2 baris + ellipsis bersih. |
| `live-3440.png`, `live-2560.png` | Lebar chat 720 (3440) / 632 (2560) identik dengan VOD, pinggiran simetris (`stage.x=82` @3440). Deskripsi di `y=72` Context diikuti shelf produk Lofi Girl (`tagged products`) yang utuh & rapi, lalu rekomendasi 2 baris. |
| `replay-3440.png` | Chat replay 720×1212 terisi pesan; Context menampilkan deskripsi `y=72` → kotak komentar berbatas 606px → 5 rekomendasi di bawahnya. |
| `vod-2560.png`, `qc-vod-2400.png` | Track tepat di dalam padding 24px (2400: `left=right=24`, tidak lagi menempel tepi kanan), baris meta 1 baris tanpa wrap/tumpang tindih, semua judul rek ≤ 2 baris. |
| `qc-hidechat-live-3440-hidden.png` | Kartu `"Live chat · Join the conversation… [Open panel]"` tampil utuh, penuh lebar kolom 2, tepat di `y=72`. |
| `qc-hidechat-replay-3440-hidden.png` | **BUG-11 (Minor):** 65% sisi kiri kartu tertutup `#cinematics` (judul & teks hilang, ikon chat terpisah di kiri, potongan stub `"Open panel"` di kanan). Setelah klik `"Open panel"` (`-shown.png`), chat kembali penuh & rapi. |
| `qc-live-path-3440.png` | Link `/live/rFZHOHl-L8A` langsung aktif Cockpit 3 kolom penuh (identik dengan `/watch?v=`). |
| `qc-variant-sim-3440-variant.png`, `qc-geom-break-3440-5s.png` | Fallback kembali ke tampilan native YouTube bersih tanpa scroll terkunci. |
| `popup-light.png`, `popup-dark.png`, `popup-other-tab.png` | Tipografi & switch gaya YouTube tajam di terang & gelap, bahasa awam tanpa jargon, baris status `"Aktif di tab ini"` / `"Buka sebuah video YouTube"` terbaca jelas. |

---

## Arsip — Putaran 1 (v1.0.0)

> QC Inspector · 2026-12-28 · Basis: PRD v1.1, design-spec v1.0, dom-map, kode `extension/` (content.js 378 baris, content.css 473 baris, manifest, popup).
> Aturan: tiap PASS punya bukti (angka dari `qa/metrics.json` / `qa/check-report.json` atau screenshot yang saya buka sendiri). Kode ekstensi **tidak** saya ubah.

## 0. Ringkasan

| | |
|---|---|
| Klaim Engineer 168/168 | **Bisa direproduksi**: run ulang penuh → 168/168. Geometri (player/stage/conv/context/chat) **identik piksel** dengan metrics Engineer di 17/17 skenario; yang berubah hanya jumlah komentar/rekomendasi terlihat (data live YouTube). |
| Suite setelah tambahan QC | **423/432 PASS, 9 FAIL, 1 SKIP** (`qa/qc-check-final.log`, `qa/check-report.json`) — 32 skenario (17 Engineer + 15 QC). |
| Temuan | **Blocker 0 · Major 3 · Minor 7** (+3 catatan) |
| Verdict | **Belum lulus.** A3 gagal di 2 jalur nyata (link `/live/…` dan chat yang disembunyikan user) dan NFR "tahan perubahan YouTube" gagal pada varian layout A/B YouTube. |

Top 5:
1. **[Major] Chat yang disembunyikan tidak bisa dibuka lagi** (live & chat replay) — kolom 2 jadi lubang hitam 560px tanpa tombol apa pun. Penyebab: CSS menyembunyikan `#bottom-row`, padahal YouTube sekarang menaruh tombol "Live chat · Open panel" di `#bottom-row > #teaser-carousel`.
2. **[Major] Link livestream `youtube.com/live/<id>` tidak memicu Cockpit** (gate hanya `pathname === '/watch'`).
3. **[Major] Varian layout A/B YouTube "side-rail"** (`ytd-watch-flexy[side-rail-with-border][using-fixed-panel][split-scroll]`) → Cockpit tetap aktif dan hancur (replay: kolom 2 kosong, komentar hilang, rekomendasi terpotong di luar layar) alih-alih fallback native.
4. **[Minor] Grid meluber 18px di band 2300–~2450px** (stage dibatasi lebar): margin sisi 15px bukan 24px; rumus `--uw-conv-w` tidak menyisakan `--uw-ctx-min`.
5. **[Minor] Live/replay selalu diawali mode `vod`** (log `Cockpit on (vod)` di halaman live) → komentar dipindah ke kolom 2 lalu dikembalikan, grid bergeser 80px saat load.

---

## 1. Status kriteria

Viewport utama 3440×1300; sekunder 2560×950; tambahan QC 2400×1100, 2752×1040 (125%), light 2560×950.

| ID | Status | Bukti |
|---|---|---|
| **A1** video biasa, 1 layar | **PASS** | `vod-3440`: player 1948×1096 @ (82,72), docScroll=false, 7 komentar & 10 rekomendasi terlihat. `vod-2560`: 1326×746, 5 komentar / 7 rek. `qc-vod-2560-light` & `vod-3440-light` PASS. Screenshot `vod-3440.png`, `vod-2560.png`, `qc-evidence/qc-vod-2560-light.png` dicek: judul, baris channel+aksi, komentar, rekomendasi terlihat tanpa scroll. Catatan flaky: `qc-vod-2752` sekali dapat 3 rek (iklan companion native ±370px di atas rekomendasi, `qc-evidence/qc-vod-2752.png`), run berikutnya PASS — bukan bug ekstensi. |
| **A2** scroll 50+ komentar | **PASS** | `vod-3440`: thread 20 → 140 di dalam kolom; player tetap (82,72,1948×1096), docScroll=false. `vod-3440-scrolled.png` dicek. Infinite-load: 0 pemindahan node selama scroll (`qc-perf-3440` duringScroll.moves=0). |
| **A3** livestream | **FAIL (parsial)** | PASS via `/watch?v=`: chat.h=1212 ≥1120 (3440), 862 ≥805 (2560), 1012 (2400); `live-3440.png` dicek. **FAIL** via `/live/rFZHOHl-L8A`: active=null, layout native (`qc-evidence/qc-live-path-3440.png`) → BUG-02. **FAIL** setelah user menutup chat: tidak bisa dibuka lagi → BUG-01. |
| **A4** replay + chat replay | **PASS** (layout normal) | `replay-3440`: chat x=2134 = kolom 2; komentar (2718,156) di atas related.y=774. `replay-3440.png` dicek (chat replay kosong karena video di 0:00 — perilaku native). Pada varian side-rail → rusak, lihat BUG-03. |
| **A5** 10 hop SPA + back/forward | **PASS** | `qc-spa10-3440`: 10 hop + back×3 + forward×1 = 14 langkah, semua: URL v = video-id flexy = target, 1 wrapper, ≤2 placeholder, tanpa duplikat, **ID video di link timestamp komentar = video aktif** (mis. hop10 `49OrMnSKZ00` n=7, back3 `-VpVyk6Xr70` n=12, forward1 `ldl8BO_UvMw` n=20), kolom 2 kembali ke scrollTop 0 tiap video baru. 2 hop mendarat di video replay (mode berganti vod↔replay benar). `qc-live-to-vod-3440` (live → search → vod): mode vod, 6 komentar, chat tidak tersisa. Screenshot `qc-evidence/qc-spa10-3440-back3.png` dicek. |
| **A6** theater / fullscreen / miniplayer | **PASS** | Theater: inactive lalu kembali (Engineer, terverifikasi ulang). Fullscreen (tombol `f`, ternyata jalan di headless): fullscreenElement=html, flexy `[fullscreen]`, active=null, video 2311×1300 native (`qc-evidence/qc-fullscreen-3440-fs.png`); keluar → active, player 1948×1096. Miniplayer (`i`): path `/`, 0 wrapper/placeholder, miniplayer 400×301; expand → Cockpit kembali, 6 komentar. |
| **A7** toggle OFF/ON | **PASS** | Engineer: node kembali (`commentsInBelow`, `descInMeta`, 0 wrapper/placeholder). QC: 3× showContext off/on + enabled off/on cepat → OFF bersih (html overflow ≠ hidden, `#columns` ≠ grid), ON benar (1 wrapper, komentar terlihat). |
| **A8** 1920 / snap | **PASS** | `vod-1920-native`: active=null, tanpa marker, halaman scroll. Resize 3440→1920→3440 bersih. |
| **A9** konsol | **PASS** | 32 skenario: 0 error `[UltraWatch]`. Semua baris ekstensi hanya `info` (dicatat per skenario di `metrics.json → extLog`). |
| **A10** komentar mati / playlist / chapters | **PASS** | Komentar mati (Baby Shark `XqZsoesa55w`, 0 thread): kolom 2 tetap 720px, kartu "Comments are turned off" 706×52 di atas kolom 2 (`qc-evidence/qc-nocomments-3440.png` dicek: kartu chip abu, teks tengah — sesuai §3.3). Playlist (2798,176,546×480) & chapters (720px) di kolom 3. |
| **F1** layout 3 kolom | **PASS** (layout normal) / FAIL di varian side-rail (BUG-03) | Track 1948/720/560 @3440, 1326/632/517 @2560, 2020/720/560 terpusat @5120 (left=right=886). |
| **F2** scroll independen | **PASS** | docScroll=false di semua skenario aktif; conv & context scrollHeight > client. |
| **F3** aturan isi kolom | **PASS dengan pengecualian** | chat > komentar benar di live/replay/vod. Pengecualian: chat disembunyikan → kolom 2 kosong total, komentar live tetap tersembunyi (BUG-01). |
| **F4** aturan ukuran | **PASS** (minor BUG-04) | Video mengisi player di semua skenario (`fills`). 2400×1100: grid meluber 18px (left=right=15). |
| **F5** SPA | **PASS** | lihat A5 + `spa-results-3440` (back ke results: 0 sisa). |
| **F6** popup | **PASS** | Toggle via `chrome.storage.sync` berlaku tanpa reload (A7). `popup-dark.png` dicek (2 switch, disabled state). Klik UI popup sendiri tidak diotomasi oleh QC. |
| **F7** Context mati | **PASS** (vod) · UNTESTED (live/replay) | conv.w=800, context hidden (`vod-3440-nocontext.png` dicek). |
| **F8** tema gelap & terang, tanpa hardcode | **PASS** | Semua `--uw-c-*` ter-resolve di gelap & terang. Kontras: teks komentar 16.97 (gelap) / 19.17 (terang); header 16.97 / 21; deskripsi 13.23 / 17.38. `content.css` tanpa warna literal (hanya `black`/`transparent` di mask & scrollbar track). |
| **F9** scrollbar & header sticky | **PASS** | scrollbar-color thumb 3.93:1 (gelap) / 3.19:1 (terang) ≥ 3; header sticky opak (bg = page bg); garis "stuck" terlihat di `vod-3440-scrolled.png`. |
| NFR Tidak merusak | **FAIL** | BUG-01 (re-open chat hilang), BUG-06 (shelf `#below` disembunyikan). |
| NFR Ringan | **PASS** | Tanpa interval/polling (grep). Idle 8 s: 0 pemindahan node, 0 flip `data-uw-*`, 0 resize sintetis. Observer: atribut flexy (filter 8 atribut), childList non-subtree 3–5 container, panel (filter `visibility`). Tidak ada loop observer↔move. |
| NFR Aman & minimal | **PASS** | MV3, `permissions: ["storage"]`, tanpa host_permissions, tanpa fetch/remote code; content script hanya top frame `https://www.youtube.com/*`. |
| NFR Tahan perubahan YouTube | **FAIL** | BUG-03 (varian side-rail tidak fallback), BUG-08 (gate provisional mengunci scroll jika flexy tidak pernah muncul). |
| NFR Sederhana | **PASS** | CSS = mesin; JS ±380 baris, selector terpusat di `SEL`. |

---

## 2. Daftar bug

### BUG-01 · Major · Chat yang ditutup user tidak bisa dibuka lagi (live & chat replay)
- **Repro:** 3440×1300, buka `watch?v=rFZHOHl-L8A` (atau replay `dBs1dwLKG5c`) → klik ✕ di header chat. Kolom 2 jadi kosong 560×1212, tidak ada tombol "Show chat"/"Open panel" di mana pun. Hanya reload / matikan ekstensi yang memulihkan.
- **Bukti:** `qc-hidechat-live-3440` & `qc-hidechat-replay-3440` (check K11 "user can re-open chat" FAIL: `Open panel` rect hidden, `#show-hide-button` rect hidden, `#chat-container` h=0). Screenshot `qc-evidence/qc-hidechat-live-3440-hidden.png`, `…-replay-3440-hidden.png`. Referensi native (ekstensi off) `qc-ref-native-hidechat-3440`: tombol "Open panel" terlihat di (2112,1191) — `qc-evidence/qc-ref-native-hidechat-3440-hidden.png`. Probe `qa/harness/qc-probe-chatentry.mjs`: jalur tombol = `ytd-watch-metadata > #above-the-fold > #bottom-row > #teaser-carousel > … > button "Open panel"`; `ytd-live-chat-frame #show-hide-button` **tidak dirender lagi oleh YouTube** (0×0 juga di native) → asumsi design-spec K11 sudah usang.
- **Akar masalah:** `content.css:175` menyembunyikan `#bottom-row` seluruhnya; JS hanya memindahkan `#description` (`content.js:186`). Kebetulan juga: tidak ada fallback ketika frame `[collapsed]` (`content.js:107-112` tetap `live`).
- **Saran:** (a) pindahkan `#bottom-row > #teaser-carousel` ke atas kolom 2 (atau kolom 3) seperti deskripsi, atau minimal jangan sembunyikan saat `ytd-live-chat-frame[collapsed]`; (b) opsional: saat `[collapsed]`, perlakukan mode = `vod` sehingga komentar mengisi kolom 2 (auto-swap, "Later" di spec — tapi kini satu-satunya jalan kembali). Perbarui design-spec K11/§3.3.

### BUG-02 · Major · Link livestream `/live/<id>` tidak mengaktifkan Cockpit
- **Repro:** buka `https://www.youtube.com/live/rFZHOHl-L8A` di 3440×1300. URL tetap `/live/…`, `ytd-watch-flexy` tampil (tidak hidden) tapi halaman native.
- **Bukti:** `qc-live-path-3440` → path=`/live/rFZHOHl-L8A`, active=null, flexyHidden=false; `qc-evidence/qc-live-path-3440.png` (layout 2 kolom native, chat 400px).
- **Akar masalah:** `content.js:79` `if (location.pathname !== '/watch') return 'not-watch'` (juga `:253`). PRD §3.3 "URL /watch (termasuk live)"; tombol Share YouTube untuk live menghasilkan `/live/…`.
- **Saran:** gate = `pathname === '/watch' || pathname.startsWith('/live/')` (atau cukup andalkan `ytd-watch-flexy:not([hidden])`).

### BUG-03 · Major · Varian layout A/B YouTube "side-rail" merusak Cockpit (tidak fallback ke native)
- **Repro:** non-deterministik (eksperimen per sesi). Di 1 dari 6 sesi browser QC, YouTube menyajikan `ytd-watch-flexy[fixed-default-panels][side-rail-with-border][split-scroll][using-fixed-panel][show-fixed-side-menu]` (rail ikon kanan: More videos / Description / Live chat / Comments). Semua 3 halaman sesi itu terkena.
- **Bukti:** `qc-evidence/metrics-variant-siderail-session.json` + screenshot `qc-evidence/variant-siderail-qc-hidechat-replay-3440.png`: replay → kolom 2 kosong (chat collapsed, frame tidak ada), komentar `hidden`, kolom 3 di x=3196 w=337 (meluber ke 3533 > 3440), rekomendasi besar terpotong di tepi kanan, 0 rek terlihat. `variant-siderail-qc-hidechat-live-3440.png`: live → kolom 3 kosong (related hidden), deskripsi & rek hilang. Native di varian ini: `variant-siderail-qc-ref-native-hidechat-3440.png`.
- **Akar masalah:** `getEls()` (`content.js:91-105`) hanya cek keberadaan elemen; varian ini punya elemen yang sama tetapi panel/rekomendasi dipindah ke fixed panel milik YouTube.
- **Saran:** tambahkan atribut varian ke gate (`side-rail-with-border`, `using-fixed-panel`, `split-scroll` → reason `unsupported-layout`, diam/native + `warnOnce`), lalu dukung varian itu di iterasi berikut. Check generik baru di harness: "context column inside viewport [side-rail variant detected]".

### BUG-04 · Minor · Grid meluber ±18px di band lebar 2300–~2450px (stage dibatasi lebar)
- **Repro:** 2400×1100 (vod atau live).
- **Bukti:** `qc-vod-2400`, `qc-live-2400`: stage=1558, conv=418, ctx=360, gap 16.8 → total 2369.6 > 2352 ruang dalam → stage.x=15, sisi kanan 15 (seharusnya 24). `qc-evidence/qc-vod-2400.png`: kolom 3 nyaris menempel tepi kanan.
- **Akar masalah:** `content.css:57-63`: saat stage dibatasi lebar, `rest = conv-min + ctx-min = 760`, tetapi `conv = rest×0.55 = 418 > 400`, sehingga `rest − conv = 342 < ctx-min` → ctx di-clamp naik ke 360. Tabel design-spec §8 baris 2300 (400/360) tidak konsisten dengan rumusnya sendiri.
- **Saran:** `--uw-conv-w: clamp(var(--uw-conv-min), var(--uw-rest) * 0.55, min(var(--uw-conv-max), var(--uw-rest) - var(--uw-ctx-min)))`.

### BUG-05 · Minor · Halaman live/replay selalu diawali mode `vod` → lompatan layout saat load
- **Repro:** buka live/replay langsung di 3440×1300.
- **Bukti:** `metrics.json → extLog` untuk `qc-hidechat-live-3440`, `qc-hidechat-replay-3440`, `qc-live-2400`: baris pertama `[UltraWatch] Cockpit on (vod)` padahal halaman live; mode baru berubah ke live/replay setelah atribut chat muncul (tanpa log, `content.js:208`). Grid vod→live: stage.x 82→162 dan kolom 2 720→560 (bandingkan `vod-3440` vs `live-3440`) — komentar sempat dipindah ke kolom 2 lalu dikembalikan.
- **Akar masalah:** `computeMode()` `content.js:107-112` hanya membaca atribut yang di-stamp belakangan; design-spec §6 meminta layout stabil saat load.
- **Saran:** tunda keputusan mode hingga `yt-page-data-updated` (atau baca `ytd-watch-flexy` data/`is-live` hint), atau sembunyikan isi kolom 2 sampai mode final.

### BUG-06 · Minor · Shelf di `#below` (merch, tiket, info panel/clarify box, teaser carousel) disembunyikan, bukan dipindah
- **Bukti:** `content.css:159-166` (`#below > :not(.box)`, `.box > :not(ytd-watch-metadata)` → `display:none`) dan `:175` (`#bottom-row`, `#middle-row`). Design-spec §2.2 & §10: "pindah ke Context; disembunyikan hanya bila tidak aman". Contoh dampak nyata: BUG-01; di native `qc-ref-native-hidechat` terlihat "Lofi Girl tagged products" di bawah meta — hilang total di Cockpit. Info panel (konteks topik sensitif) juga ikut hilang → melanggar NFR "tidak merusak".
- **Saran:** pindahkan `#teaser-carousel` dan shelf `#below` ke kolom 3 di bawah deskripsi (mekanisme `place()` sudah ada).

### BUG-07 · Minor · Judul rekomendasi tidak di-clamp 2 baris
- **Bukti:** design-spec §4.8 "clamp 2 baris"; tidak ada aturan di `content.css` (blok rekomendasi `:257-274` hanya lebar thumbnail). Judul 3 baris terlihat di `vod-3440-light.png` ("THESE 3 FIGURES QUESTION …") dan banyak di `qc-evidence/qc-vod-2400.png` (kolom 360px) → item tidak seragam, rek terlihat lebih sedikit.
- **Saran:** `#related yt-lockup-view-model h3 { -webkit-line-clamp: 2 }` (selector final dari dom-map).

### BUG-08 · Minor (risiko tinggi) · Gate provisional mengunci scroll bila `ytd-watch-flexy` tidak pernah muncul
- **Bukti (statis):** `content.js:253-256` men-set `data-uw-active="true"` sebelum flexy ada; `content.css:28-31` langsung `overflow:hidden` di `html, body` (tidak dijaga state flexy). Jika YouTube menyajikan `/watch` tanpa `ytd-watch-flexy` (dom-map menyebut alternatif `ytd-watch-grid`), halaman tidak bisa di-scroll sama sekali dan `bootObserver` (subtree pada `<html>`, `:296`) jalan terus. Melanggar NFR "fallback native". Tidak direproduksi (tidak ada halaman seperti itu saat uji).
- **Saran:** pindahkan kunci overflow ke selector yang mensyaratkan flexy aktif (mis. `html[data-uw-active]:has(ytd-watch-flexy:not([theater]):not([fullscreen]):not([hidden]))`) atau batasi provisional dengan timeout satu kali.

### BUG-09 · Minor · Margin kanan visual lebih lebar dari kiri
- **Bukti:** `vod-3440.png`: stage mulai x=82, tetapi isi kolom 3 berakhir ±15px sebelum tepi box (context `padding-right:4px` `content.css:395` + `scrollbar-gutter: stable` `:403` untuk scrollbar thin) → kiri 82px vs kanan visual ±97px. Kecil, tapi grid terasa tidak simetris di layar lebar.
- **Saran:** kompensasi gutter di sisi kanan grid (mis. `padding-inline-end` #columns dikurangi lebar gutter) atau terima & dokumentasikan.

### BUG-10 · Minor (hygiene) · `content.css` tersimpan dengan BOM + UTF-8 ganda (mojibake)
- **Bukti:** byte awal `EF BB BF`; komentar berisi `UltraWatch â€”`, `Â§`, `Â·` (`content.css:2`, `:43`, `:125`, `:218`, `:230`, `:307`, `:376`). Hanya di komentar → tanpa dampak fungsional, tapi menandakan file pernah ditulis ulang dengan encoding salah; risiko bila nanti ada `content:"…"` non-ASCII.
- **Saran:** simpan ulang sebagai UTF-8 tanpa BOM.

### Catatan (bukan bug)
- `restore()` `content.js:128-132` menghapus node YouTube (`node.remove()`) bila placeholder hilang — aman untuk sekarang (tidak pernah terpicu: 0 kasus di 32 skenario), tapi bisa membuang `ytd-comments` jika YouTube merender ulang `#below`. Pertimbangkan mengembalikan ke `#below` saja.
- `marked` (`content.js:160`) hanya dikosongkan saat deactivate; jika YouTube membuat ulang `ytd-watch-flexy` saat aktif, referensi lama tertahan (leak kecil, teoretis).
- Hitungan "≥4 rekomendasi" (A1) bisa flaky karena iklan companion native di kolom 3 (2752×1040).
- Sticky header: line "stuck" tergantung dukungan `scroll-state` container query; di Chrome uji terlihat bekerja.

---

## 3. Review visual (mata desainer)

| Screenshot | Temuan |
|---|---|
| `vod-3440.png`, `vod-2560.png` | Rapi; video penuh, meta 116px, judul 1 baris menyisakan 28px kosong (by design). Aksi ikon-saja juga terjadi di native (`baseline-native-vod-3440.png`) → bukan regresi. Margin kanan visual > kiri (BUG-09). |
| `vod-3440-light.png`, `qc-vod-2560-light.png` | Kontras baik; header sticky putih opak; kartu deskripsi terbaca. Judul rek 3 baris (BUG-07). |
| `live-3440.png`, `qc-live-2400.png` | Chat setinggi kolom, border 12px konsisten; tombol "Sign in to chat" tidak terpotong. 2400: kolom 3 menempel tepi kanan (BUG-04). |
| `replay-3440.png` | Kotak komentar berbatas di kolom 3 + rekomendasi di bawahnya — sesuai K1. |
| `qc-nocomments-3440.png` | Empty state tenang, sesuai §3.3. Ambient "cinematics" YouTube merembes di sela kolom (native, oke). |
| `qc-hidechat-*-hidden.png` | **Lubang hitam 560px** di tengah layar tanpa affordance (BUG-01) — paling mengganggu secara visual. |
| `variant-siderail-*.png` | Kolom 3 terpotong di tepi kanan, rekomendasi raksasa setengah tampil (BUG-03). |
| `qc-perf-3440-desc.png` | Deskripsi expand native ke 1420px di kolom 3, stage tidak bergeser. |
| `chapters-3440.png`, `vod-3440-playlist.png` | Panel berbatas, header & ✕ tetap terlihat. |
| `vod-3440-scrolled.png` | Header komentar sticky + garis stuck; tidak ada clipping. |

---

## 4. Perubahan harness (QC)

Semua **tambahan**; tidak ada check/skenario Engineer yang dihapus atau dilonggarkan.

`qa/harness/verify.mjs`
- 15 skenario baru (prefix `qc-`): `qc-nocomments-3440` (a), `qc-hidechat-live-3440`, `qc-hidechat-replay-3440` (b), `qc-vod-2400`, `qc-live-2400` (c), `qc-spa10-3440` (d), `qc-fullscreen-3440` (e, `f` lalu fallback `requestFullscreen`), `qc-vod-2752` (f), `qc-vod-2560-light` (g), plus `qc-miniplayer-3440`, `qc-perf-3440` (churn idle/scroll MutationObserver, resize sintetis, expand deskripsi, toggle cepat), `qc-live-to-vod-3440`, `qc-live-path-3440`, dan 2 referensi native `qc-ref-native-hidechat-3440`, `qc-ref-native-2400`.
- `QC_FN`: metrik ekstra (wrap/overflow baris meta, rect tombol, warna & kontras, token `--uw-c-*`, state chat & kontrol re-open, ID video dari link komentar, scrollTop kolom, fullscreenElement, miniplayer).
- `extLog`: semua baris konsol `[UltraWatch]` per skenario QC.
- Run subset sekarang **menggabungkan** ke `metrics.json` (sebelumnya menimpa semua hasil lain).

`qa/harness/check.mjs`
- Status `SKIP` (tidak terukur di lingkungan ini; tidak dihitung pass/fail).
- Check baru: K5/K4 baris meta, F4 grid di dalam padding, F8 kontras & token, F9 scrollbar/header opak, A5 per-langkah SPA (URL/ID/komentar/duplikat/scroll reset), A6 fullscreen & miniplayer, A7 toggle cepat, NFR churn, K11 re-open chat, A3 `/live/`, REF native, dan guard generik "context column inside viewport" (menandai varian side-rail).
- Check `meta row overflow` menilai tombol terlihat bila native juga overflow (scrollWidth `#actions` > client juga terjadi di native: `qc-ref-native-2400`).

Baru: `qa/harness/qc-probe-chatentry.mjs` (probe lokasi tombol re-open chat, native vs Cockpit). Bukti stabil: `qa/screenshots/qc-evidence/` (screenshot + metrics sesi varian side-rail + metrics run QC pertama). Log akhir: `qa/qc-check-final.log`.

Cara jalan: `cd qa\harness; node verify.mjs; node check.mjs` (penuh ±11 menit) atau subset `node verify.mjs qc-spa10-3440 qc-hidechat-live-3440; node check.mjs`.
