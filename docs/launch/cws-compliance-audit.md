# Audit Kepatuhan Chrome Web Store — WidePane (v1.1.0)

> **Tanggal Audit:** 2026-12-28  
> **Basis Audit:** `extension/` v1.1.0 (`manifest.json`, `content.js`, `content.css`, `_locales/{en,id}/messages.json`, `popup/*`, `icons/*`), `qa/qc-report.md` (532/532 PASS), serta pedoman resmi Chrome Web Store (`review-checklist.md`, `store-listing.md`, `privacy-policy.md`).  
> **Status Kesiapan:** **Fase 1 (Kode, Branding, Ikon, i18n, Dokumentasi) SELESAI** — hanya tersisa langkah manual publikasi GitHub Pages & upload ke Chrome Web Store Developer Dashboard.

---

## Ringkasan Eksekutif

Secara arsitektur, keamanan, branding, dan kepatuhan listing, **WidePane v1.1.0 siap untuk pengajuan Chrome Web Store**: Manifest V3, `minimum_chrome_version: "123"`, izin tunggal `storage`, nol `host_permissions`/`tabs`/`<all_urls>`, nol `fetch`/`XMLHttpRequest`/analitik, nol remote code/obfuskasi, lokalisasi otomatis **English + Bahasa Indonesia** (`_locales/en` & `_locales/id`), ikon **Crimson-Coral** 16px-padded anti-aliased, dan seluruh 532 check QC lulus (`0 FAIL`).

Status 5 item pra-submit sebelumnya:

| Prioritas | Ringkasan Item | Status Saat Ini |
|---|---|---|
| **BLOCKER 1** | Nama & deskripsi `manifest.json` aman trademark & 100% sinkron dengan `CHROMEWEBSTORE.md` (`"WidePane — Ultrawide Layout for YouTube"`, 39/75 kar; deskripsi 131/132 kar) | **✅ SELESAI (Fase 1)** |
| **BLOCKER 2** | UI popup selaras dengan Primary Language English sekaligus mendukung Bahasa Indonesia otomatis (`default_locale: "en"`, `_locales/en` + `_locales/id`) | **✅ SELESAI (Fase 1)** |
| **BLOCKER 3** | Ikon (`icon-128/48/16.png`) dengan padding transparan 16px pada 128×128, anti-aliased, dan aksen merek independen **Crimson-Coral** (bebas merah YouTube `#FF0033`) | **✅ SELESAI (Fase 1)** |
| **REKOMENDASI** | `"minimum_chrome_version": "123"`, `dist/` di `.gitignore`, `tools/pack-cws.mjs` mendukung `__MSG_*__` & `_locales/**`, serta copy listing & kebijakan privasi final tanpa placeholder | **✅ SELESAI (Fase 1)** |
| **MANUAL 1** | Push repo `https://github.com/Fahrurrozy27/widepane` dan aktifkan **GitHub Pages (`/docs`)** agar `https://fahrurrozy27.github.io/widepane/privacy.html` live (HTTP 200 di Incognito) | **⏳ LANGKAH MANUAL TERSISA** |
| **MANUAL 2** | Registrasi akun Chrome Web Store Developer (**\$5 USD**, 2FA, verifikasi `ilmifahrurrozynur@gmail.com`, deklarasi Non-trader DSA) & upload `dist/widepane-v1.1.0.zip` + `store-assets/*.png` | **⏳ LANGKAH MANUAL TERSISA** |

---

## Audit Lengkap per Item `review-checklist.md`

Legenda status: **LULUS** (siap) · **MANUAL LAUNCH** (tinggal dieksekusi pemilik di GitHub / CWS Dashboard).

### 1. Manifest & Package

| Item Checklist | Status | Temuan Aktual pada WidePane v1.1.0 | Tindakan |
|---|---|---|---|
| `manifest_version` adalah 3 | **LULUS** | `extension/manifest.json` → `"manifest_version": 3`. | — |
| Version bumped (semver valid) | **LULUS** | `"version": "1.1.0"` (valid untuk submit perdana; naikkan ke `1.1.1` atau `1.2.0` untuk update pasca-rilis). | — |
| `name` di `manifest.json` persis sama dengan `CHROMEWEBSTORE.md` | **LULUS** | `manifest.json` memakai `__MSG_extName__` yang teresolusi di `_locales/en/messages.json` menjadi `"WidePane — Ultrawide Layout for YouTube"` (39/75 kar), cocok 100% dengan `CHROMEWEBSTORE.md` dan mengikuti pola aman trademark `<Brand> — … for YouTube`. | — |
| `description` di `manifest.json` ≤ 132 karakter | **LULUS** | `manifest.json` memakai `__MSG_extDescription__` yang teresolusi menjadi `"Watch YouTube videos, comments, live chat, and recommendations side by side in a calm 3-column layout built for ultrawide monitors."` (131/132 kar), bebas jargon internal dan cocok 100% dengan `CHROMEWEBSTORE.md`. | — |
| `default_locale` & `_locales/` valid | **LULUS** | `"default_locale": "en"` dengan `extension/_locales/en/messages.json` dan `extension/_locales/id/messages.json` (valid JSON, key parity penuh, nol BOM — divalidasi otomatis oleh CI & `tools/pack-cws.mjs`). | — |
| Tidak ada file sampah di ZIP (`README.md`, `*.map`, `.DS_Store`, `Thumbs.db`, dll.) | **LULUS** | `tools/pack-cws.mjs` secara eksplisit mengecualikan `README.md` dan seluruh file non-runtime lainnya, serta membundel `manifest.json`, `content.js`, `content.css`, `_locales/**`, `icons/*`, dan `popup/*` ke `dist/widepane-v1.1.0.zip`. | Selalu bangun ZIP lewat `node tools/pack-cws.mjs`. |
| Ukuran ZIP < 2 GB (idealnya < 10 MB) | **LULUS** | Paket `dist/widepane-v1.1.0.zip` hanya sekitar **±20 KB** (jauh di bawah batas 2 GB / 10 MB). | — |
| Tidak ada path absolut di `manifest.json` | **LULUS** | Seluruh path bersifat relatif; divalidasi otomatis oleh `tools/pack-cws.mjs` dan CI. | — |
| `minimum_chrome_version` | **LULUS** | `"minimum_chrome_version": "123"` dideklarasikan di `extension/manifest.json` (mendukung `light-dark()` di `popup.css` dan CSS nesting native di `content.css`). | — |

---

### 2. Permissions

| Item Checklist | Status | Temuan Aktual pada WidePane v1.1.0 | Tindakan |
|---|---|---|---|
| Izin seminimal mungkin (hindari `<all_urls>`) | **LULUS** | `permissions` hanya `["storage"]`. Tidak ada `host_permissions`, tidak ada `<all_urls>`, tidak ada `cookies`/`scripting`/`webRequest`. Content script dibatasi ketat ke `https://www.youtube.com/*`. | — |
| Setiap izin punya justifikasi spesifik | **LULUS** | Keduanya (`storage` dan akses host content script `https://www.youtube.com/*`) sudah dijustifikasi spesifik di `CHROMEWEBSTORE.md`. | Salin teks justifikasi dari `CHROMEWEBSTORE.md` ke tab Privacy/Permissions di CWS Developer Dashboard. |
| `activeTab` lebih dipilih daripada `tabs` + `<all_urls>` | **LULUS (Sangat Baik)** | Bahkan lebih minimal: tidak meminta `tabs` maupun `activeTab`. `popup.js` hanya memakai `chrome.tabs.query` untuk mengambil `tab.id` lalu `chrome.tabs.sendMessage(tab.id, { uw: 'status' })` ke content script milik sendiri — tidak pernah membaca `tab.url` atau `tab.title`. | — |
| Tidak ada izin tak terpakai | **LULUS** | `storage` dipakai langsung di `content.js` & `popup.js` untuk `enabled` dan `showContext`. | — |
| Akses host dijustifikasi | **LULUS** | Justifikasi akses host `https://www.youtube.com/*` siap salin dari `CHROMEWEBSTORE.md`. | — |

---

### 3. Store Listing Content

| Item Checklist | Status | Temuan Aktual | Tindakan |
|---|---|---|---|
| Detailed description spesifik & bebas jargon implementasi | **LULUS** | Seluruh copy di `CHROMEWEBSTORE.md` berupa teks polos dengan peluru `•` (tanpa Markdown), nol istilah teknis implementasi, menyebut dukungan bahasa otomatis English & Indonesian, fokus penuh pada manfaat pengguna. | Copy-paste langsung ke CWS Developer Dashboard. |
| Single purpose sempit (1 kalimat) | **LULUS** | `"Arranges the YouTube video watch page into a side-by-side three-column layout on ultrawide monitors."` | — |
| Tidak ada klaim menyesatkan | **LULUS** | Setiap klaim (VOD, `/live/`, replay, focus mode, fallback eksperimen, Light/Dark, dual-language popup, tanpa reload) cocok 100% dengan bukti QC `532/532 PASS`. | — |
| Tidak ada keyword stuffing | **LULUS** | Bahasa alami, tanpa pengulangan kata kunci berlebihan atau superlatif kosong. | — |
| Tidak ada pelanggaran trademark | **LULUS** | Judul memakai pola aman `"WidePane — Ultrawide Layout for YouTube"`, dilengkapi disclaimer non-afiliasi YouTube/Google di listing & kebijakan privasi, dan ikon memakai warna aksen independen Crimson-Coral. | — |
| Konsistensi bahasa Listing vs UI Ekstensi | **LULUS** | Primary Language CWS adalah **English** dan `default_locale` adalah `"en"`, sehingga reviewer CWS & pengguna global melihat popup English, sementara pengguna dengan Chrome berbahasa Indonesia otomatis melihat Bahasa Indonesia (`_locales/id`). | — |
| Email kontak valid & dipantau | **LULUS (Perlu Verifikasi di Dashboard)** | Ditetapkan: `ilmifahrurrozynur@gmail.com` (Publisher: `Fahrurrozy27`). | Verifikasi alamat email ini di tab **Account** CWS Developer Dashboard saat pendaftaran. |

---

### 4. Graphics

| Item Checklist | Status | Temuan Aktual pada Aset WidePane | Tindakan |
|---|---|---|---|
| Store Icon `128×128` PNG, tanpa masalah transparansi, terbaca di ukuran kecil | **LULUS** | `extension/icons/icon-{16,48,128}.png` dan `store-assets/icon-proposal-128.png` memakai desain squircle 3-kolom **Crimson-Coral** anti-aliased dengan padding transparan 16px di kanvas 128×128 (96×96 inner art) dan 16px/48px tajam di toolbar. | Unggah `store-assets/icon-proposal-128.png` sebagai Store Icon di CWS Dashboard. |
| Minimal 1 screenshot `1280×800` / `640×400` | **LULUS** | 4 screenshot `1280×800` 24-bit RGB PNG (tanpa alpha) berbranding **WidePane**: `screenshot-1-cockpit-3440.png`, `screenshot-2-before-after.png`, `screenshot-3-livestream.png`, `screenshot-4-light-and-controls.png`. | Unggah keempat screenshot dari `store-assets/` ke CWS Dashboard. |
| Screenshot akurat & sesuai UI versi terkini | **LULUS** | `tools/make-store-assets.mjs` memakai default `BRAND = 'WidePane'` pada seluruh kartu screenshot, promo tile, dan ikon, serta memakai tangkapan popup English terbaru. | Jalankan `node tools/make-store-assets.mjs` bila ada pembaruan visual sebelum upload. |
| Tidak ada mockup HP/tablet | **LULUS** | Ekstensi khusus desktop ultrawide; screenshot hanya menampilkan jendela desktop. | — |
| Small promo tile `440×280` (direkomendasikan) | **LULUS** | `store-assets/promo-small-440x280.png` berformat `440×280` 24-bit RGB PNG (tanpa alpha) dengan branding **WidePane** Crimson-Coral. | Unggah `store-assets/promo-small-440x280.png` ke CWS Dashboard. |

---

### 5. Privacy & Compliance

| Item Checklist | Status | Temuan Aktual (Verifikasi Kode Langsung) | Tindakan |
|---|---|---|---|
| Data disclosure form cocok 100% dengan kode | **LULUS** | Pemindaian seluruh file di `extension/`: **0** `fetch(`, **0** `XMLHttpRequest`, **0** `WebSocket`, **0** `sendBeacon`, **0** URL eksternal di JS/CSS/HTML, **0** library analitik. Hanya `chrome.storage.sync` untuk 2 boolean (`enabled`, `showContext`). | Jawab **No** pada 9 kategori data sensitif/pribadi CWS dan centang 3 sertifikasi Data Use. |
| URL Privacy Policy aktif (live, bukan 404/placeholder) | **MANUAL LAUNCH** | `PRIVACY.md` dan `docs/privacy.html` sudah final 1:1 untuk **WidePane** / **Fahrurrozy27** (`ilmifahrurrozynur@gmail.com`) tanpa placeholder. | Push repo `Fahrurrozy27/widepane` dan aktifkan **GitHub Pages** (`main` → `/docs`), lalu pastikan `https://fahrurrozy27.github.io/widepane/privacy.html` mengembalikan HTTP 200 di Incognito. |
| Teks Privacy Policy konsisten dengan disclosure | **LULUS** | `CHROMEWEBSTORE.md`, `PRIVACY.md`, dan `docs/privacy.html` mengungkapkan 1:1 tepat 2 boolean (`enabled`, `showContext`) + mekanisme Chrome Sync + nol data pribadi/tracking. | — |
| Pengungkapan `chrome.storage.sync` | **LULUS** | Pengiriman 2 boolean oleh Chrome Sync (hanya bila user menyalakan Chrome Sync) diungkap eksplisit di `CHROMEWEBSTORE.md`, `PRIVACY.md`, dan `docs/privacy.html`. | — |
| Larangan remote code execution | **LULUS** | Tidak ada CDN, `<script src="https://...">`, `eval()`, `new Function()`, atau injeksi skrip dinamis. Semua JS/CSS dibundel lokal di dalam `dist/widepane-v1.1.0.zip`. | — |
| Tidak ada kode terobfuskasi | **LULUS** | Seluruh kode sumber (`content.js`, `content.css`, `popup.js`, `popup.css`, `popup.html`, `_locales/*`) polos, terbaca manusia, dan tidak di-minify. | — |

---

### 6. Functionality

| Item Checklist | Status | Temuan Aktual (`qa/qc-report.md` v1.1.0) | Tindakan |
|---|---|---|---|
| Ekstensi bekerja penuh tanpa error konsol | **LULUS** | `node check.mjs`: **532/532 PASS, 0 FAIL, 2 SKIP** pada 36 skenario uji + popup + static check. `0` error `[WidePane]` maupun `chrome-extension://` di seluruh skenario. | Smoke test cepat setelah ekstrak `dist/widepane-v1.1.0.zip` di `chrome://extensions`. |
| Tidak ada crash atau popup kosong | **LULUS** | Popup Light, Dark, dan Non-YouTube terverifikasi tampil rapi dengan kontras tinggi dan 0 error. | — |
| Berfungsi pada versi YouTube saat ini | **LULUS** | Teruji di VOD, live (`/watch?v=` dan `/live/<id>`), chat replay, playlist, chapters, merch shelf, info panel, komentar mati, 10 hop SPA + back/forward, light & dark theme, 2400px–5120px. | — |
| Graceful degradation (halaman terbatas, non-YouTube, eksperimen) | **LULUS** | Tab non-YouTube / `chrome://`: `popup.js` menangkap error `sendMessage` dengan `try/catch` → tampil pesan petunjuk tenang tanpa crash. Varian A/B YouTube atau kegagalan geometri → fallback otomatis ke tampilan asli YouTube dalam ≤ 1 frame tanpa kedip. | — |
| Uninstall / toggle OFF bersih tanpa residu | **LULUS** | Saat toggle OFF atau nonaktif: seluruh node yang dipindah dikembalikan ke placeholder aslinya, wrapper `#uw-conversation` dihapus, atribut `data-uw-*` dicabut, `overflow: hidden` dilepas. Tidak ada data persisten pada halaman YouTube. | — |
| Tidak boros sumber daya | **LULUS** | Nol `setInterval`/polling; observer DOM dibatasi ke container langsung + filter atribut. Uji performa (`qc-perf-3440`): 0 mutasi/pemindahan saat idle 8 detik maupun saat scroll komentar. | — |

---

## Ringkasan Langkah Manual Tersisa untuk Submit

1. **Push ke GitHub & Aktifkan GitHub Pages:**
   - Push ke `https://github.com/Fahrurrozy27/widepane` (Visibility: **Public**), pastikan workflow CI hijau.
   - Buka **Settings → Pages → Deploy from a branch (`main` / `/docs`) → Save**.
   - Verifikasi `https://fahrurrozy27.github.io/widepane/privacy.html` terbuka **HTTP 200** di jendela Incognito.
2. **Bangun & Uji Paket ZIP Final:**
   - Jalankan `node tools/make-store-assets.mjs` dan `node tools/pack-cws.mjs` → pastikan 0 `[ERROR]` dan 0 `[WARN]`, menghasilkan `dist/widepane-v1.1.0.zip`.
   - Ekstrak ZIP ke folder sementara dan uji *Load unpacked* di `chrome://extensions` sebagai smoke test akhir.
3. **Upload ke Chrome Web Store Developer Dashboard:**
   - Daftar akun Developer (**\$5 USD** sekali bayar, aktifkan **2FA**, verifikasi email `ilmifahrurrozynur@gmail.com`, pilih **Non-trader**).
   - Unggah `dist/widepane-v1.1.0.zip`, salin seluruh metadata dari `CHROMEWEBSTORE.md` (termasuk **Testing Instructions `3440 × 1300`** agar reviewer tidak keliru di layar 16:9), unggah ikon + 4 screenshot + small promo tile dari `store-assets/`, dan klik **Submit for Review**.
