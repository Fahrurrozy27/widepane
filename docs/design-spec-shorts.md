# Design Spec — WidePane Shorts Studio

> Versi 1.0 · Pemilik: UI/UX Designer · Input: [`docs/PRD-shorts.md`](PRD-shorts.md) & [`docs/shorts-dom-map.md`](shorts-dom-map.md) · Pembaca utama: Engineer
>
> Prinsip: **native-feel, simetris, tenang, CSS-first.** Mengikuti bahasa visual [`docs/design-spec.md`](design-spec.md) agar `/watch` dan `/shorts` terasa seperti satu ekstensi buatan tim yang sama.

---

## 1. Grid Math & Responsivitas

### 1.1 Deteksi Lebar Left Guide YouTube (Otomatis, Tanpa Lompatan)
YouTube menempatkan `ytd-shorts` di kanan Left Guide (`240px` terbuka permanen, `72px` mini-guide saat klik `☰`, atau `0px` tersembunyi). Lebar kanvas efektif `W_canvas` = lebar aktual `ytd-shorts`:

```css
/* Fallback instan CSS-only dari atribut native ytd-app (0 flicker saat paint pertama) */
ytd-app                                { --uw-s-guide-w: 0px; }
ytd-app[mini-guide-visible]            { --uw-s-guide-w: var(--ytd-mini-guide-width, 72px); }
ytd-app[guide-persistent-and-visible]  { --uw-s-guide-w: var(--ytd-persistent-guide-width, 240px); }
```
Engineer juga memasang satu `ResizeObserver` ringan pada `ytd-shorts` untuk menulis `--uw-s-canvas-w: <rect.width>px` secara presisi (fallback CSS default: `calc(100dvw - var(--uw-s-guide-w))`). Saat user membuka/menutup hamburger `☰`, Studio tetap mempertahankan lebar kolom yang nyaman dan cukup bergeser halus ke pusat kanvas baru — tanpa reflow teks yang mengganggu.

### 1.2 Rumus "Golden Triptych" (Didefinisikan pada `ytd-shorts`)
Tinggi kolom disamakan persis dengan rumus native YouTube (`--ytd-shorts-player-height: calc(100vh - 96px)`) sehingga kita **tidak pernah melawan** perhitungan skala `<video>` YouTube.

```css
html[data-uw-shorts-active="true"] ytd-shorts:not([hidden]) {
  --uw-s-mast:        var(--ytd-toolbar-height, 56px);
  --uw-s-pad-x:       24px;
  --uw-s-pad-y:       20px;                                            /* 20×2 + 56 = 96px (identik native!) */
  --uw-s-gap:         clamp(16px, 0.7vw, 24px);
  --uw-s-col-h:       calc(100dvh - var(--uw-s-mast) - 2 * var(--uw-s-pad-y));
  --uw-s-video-w:     calc(var(--uw-s-col-h) * 0.5625);                /* kunci 9:16 */
  --uw-s-rail-w:      60px;                                            /* 12px jarak + 48px Action Rail */
  --uw-s-center-w:    calc(var(--uw-s-video-w) + var(--uw-s-rail-w));

  --uw-s-canvas-w:    calc(100dvw - var(--uw-s-guide-w));              /* di-override JS ResizeObserver bila tersedia */
  --uw-s-inner-w:     calc(var(--uw-s-canvas-w) - 2 * var(--uw-s-pad-x) - 2 * var(--uw-s-gap));
  --uw-s-wings-avail: calc(var(--uw-s-inner-w) - var(--uw-s-center-w));

  /* Sayap kiri & kanan simetris: serasi dengan lebar Stage (rasio 1:1:1), dibatasi 420..720px */
  --uw-s-wing-w:      clamp(420px, var(--uw-s-center-w), min(720px, var(--uw-s-wings-avail) / 2));

  /* Koordinat X absolut relatif terhadap tepi kiri ytd-shorts */
  --uw-s-studio-w:    calc(var(--uw-s-wing-w) * 2 + var(--uw-s-center-w) + 2 * var(--uw-s-gap));
  --uw-s-origin-x:    max(var(--uw-s-pad-x), calc((var(--uw-s-canvas-w) - var(--uw-s-studio-w)) / 2));
  --uw-s-left-x:      var(--uw-s-origin-x);
  --uw-s-center-x:    calc(var(--uw-s-origin-x) + var(--uw-s-wing-w) + var(--uw-s-gap));
  --uw-s-right-x:     calc(var(--uw-s-center-x) + var(--uw-s-center-w) + var(--uw-s-gap));

  --anchored-panel-width: var(--uw-s-wing-w) !important;
}
```
> **Jaminan matematis:** Untuk semua viewport lolos gate (`W ≥ 2300px`, `W/H ≥ 2.0`), bahkan dengan Guide `240px` terbuka, `W_wings_avail / 2 ≥ 655px ≥ W_center`. Artinya player 9:16 **tidak pernah mengecil**, dan ketiga kolom **tidak pernah overflow atau saling menabrak**.

### 1.3 Tabel Dimensi Terhitung (Semua Viewport & Status Guide)
Semua angka dalam CSS px (dibulatkan). `Margin/sisi` = ruang tenang di kiri Kolom 1 dan kanan Kolom 3 di dalam `ytd-shorts`.

| Viewport | `H_col` | Video `9:16` | Stage+Rail (`W_center`) | Gap | Sayap (`Kiri` = `Kanan`) | Total Studio | Margin/sisi (Guide `240px`) | Margin/sisi (Mini `72px`) | Margin/sisi (Guide `0px`) | Kartu Filmstrip Terlihat |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **3440×1300** | 1204 | 677×1204 | 737 | 24 | **720** | 2225 | 488 | 572 | 608 | **6 kartu** (`96×171`) |
| **2752×1040** *(125%)* | 944 | 531×944 | 591 | 19 | **591** | 1812 | 350 | 434 | 470 | **6 kartu** (`80×142`) |
| **2560×950** | 854 | 480×854 | 540 | 18 | **540** | 1656 | 332 | 416 | 452 | **5–6 kartu** (`76×135`) |
| **5120×1340** *(32:9)* | 1244 | 700×1244 | 760 | 24 | **720** | 2248 | 1316 | 1400 | 1436 | **6 kartu** (`96×171`) |
| **2400×1100** *(ambang)* | 1004 | 565×1004 | 625 | 17 | **625** | 1909 | 126 | 210 | 246 | **5+ kartu** (`96×171`) |

---

## 2. Hierarki Visual, Token Tema, Tipografi & Spesifikasi Filmstrip

### 2.1 Token Warna (100% Variabel YouTube, 0 Warna Hardcode)
Live YouTube `color-version="v2_0"` mengisi `--yt-sys-color-baseline--*` saat `--yt-spec-*` kosong. Gunakan pola fallback berlapis yang sama dengan `extension/content.css`:

```css
--uw-c-bg:        var(--yt-spec-base-background, var(--yt-sys-color-baseline--base-background));
--uw-c-surface:   var(--yt-spec-raised-background, var(--yt-sys-color-baseline--surface-container));
--uw-c-chip:      var(--yt-spec-badge-chip-background, var(--yt-sys-color-baseline--additive-background));
--uw-c-line:      var(--yt-spec-10-percent-layer, var(--yt-sys-color-baseline--outline));
--uw-c-text-1:    var(--yt-spec-text-primary, var(--yt-sys-color-baseline--text-primary));
--uw-c-text-2:    var(--yt-spec-text-secondary, var(--yt-sys-color-baseline--text-secondary));
--uw-c-disabled:  var(--yt-spec-text-disabled, var(--yt-sys-color-baseline--text-disabled));
--uw-c-cta:       var(--yt-spec-call-to-action, var(--yt-sys-color-baseline--call-to-action));
```
> Khusus teks di atas poster gelap pada kartu Filmstrip: gunakan overlay scrim gradasi hitam (`linear-gradient(to top, rgb(0 0 0 / .82), rgb(0 0 0 / .35) 55%, transparent)`) dengan teks `#fff` hanya di atas foto poster — karena poster video bersifat fotografis di tema gelap maupun terang (identik dengan timestamp thumbnail YouTube native). Semua chrome di luar foto 100% memakai token `--uw-c-*`.

### 2.2 Bahasa Permukaan & Ambient Glow
- **Permukaan Kolom 1 & Kolom 3:** Menyamai gaya kartu `#anchored-panel` native: latar `var(--uw-c-bg)`, `border: 1px solid var(--uw-c-line)`, `border-radius: 12px`. Di tema gelap maupun terang, kedua sayap membingkai panggung secara simetris dan bersih.
- **Penanganan Ambient Glow (`#cinematic-shorts-scrim`, `#shorts-cinematic-container`):**
  - Biarkan ambient glow tetap hidup di `z-index: 0` di belakang Stage (memberi kedalaman sinematik lembut di mode gelap), namun batasi `pointer-events: none` dan pastikan `#uw-shorts-left` serta `#anchored-panel` berada di `z-index: 2` dengan latar solid `var(--uw-c-bg)`. Dengan begitu, pendaran warna video tidak pernah merusak kontras teks Story atau Komentar di tema gelap maupun terang.

### 2.3 Kolom 1A — Kartu Creator & Full Story (`flex: 1 1 0; min-block-size: 0;`)
Menggunakan `display: flex; flex-direction: column; overflow: clip;` di dalam wadah `#uw-shorts-left` (`container: uw-s-left / inline-size`):
1. **Header Tetap (tidak ikut scroll, `padding: 16px 20px 14px`, `border-block-end: 1px solid var(--uw-c-line)`):**
   - **Baris Creator:** Avatar `40×40px` (`border-radius: 50%`), link `@handle` / nama channel (`14px/20px`, `font-weight: 600`, `--uw-c-text-1`, `text-overflow: ellipsis`), dan tombol **Subscribe** (`margin-inline-start: auto`, `block-size: 36px`, `padding-inline: 16px`, `border-radius: 18px`, `font: 500 14px/36px Roboto, Arial, sans-serif`). Status belum subscribe memakai kontras tinggi (`background: var(--uw-c-text-1); color: var(--uw-c-bg)`); status *Subscribed* memakai `background: var(--uw-c-chip); color: var(--uw-c-text-1)`.
   - **Judul Penuh:** `margin-block-start: 12px`, `font: 600 18px/26px Roboto, Arial, sans-serif`, `--uw-c-text-1`, membungkus alami (maks 4 baris via `-webkit-line-clamp: 4; line-clamp: 4; overflow: clip;` + atribut `title` untuk judul lengkap bila luar biasa panjang).
   - **Baris Fakta (Factoids) & Pill Konteks:** `display: flex; flex-wrap: wrap; gap: 8px; margin-block-start: 10px;` — chip ringkas `12px/18px` (`background: var(--uw-c-chip); padding: 4px 10px; border-radius: 8px; color: var(--uw-c-text-2)`) berisi `Likes`, `Views`, `Tanggal`, serta pill opsional dari metadata native (lokasi, badge `Sponsored` saat `[is-ads-overlay]`, atau tautan video terkait).
2. **Body Deskripsi Scrollable (`flex: 1; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; padding: 14px 20px 18px;`):**
   - Tipografi: `font: 400 14px/21px Roboto, Arial, sans-serif`, `color: var(--uw-c-text-1)`, `white-space: pre-line`, `overflow-wrap: anywhere`, **`max-inline-size: 65ch`**.
   - Tautan & `#hashtag`: warna `var(--uw-c-cta)`, underline saat hover/`:focus-visible`.
   - **Petunjuk scroll modern:** Gunakan **bayangan scroll-state** di bawah header tetap (`container-type: scroll-state` pada body deskripsi, `@container scroll-state(scrollable: block-start)` pada `::before` sticky, dengan fallback `@supports not (container-type: scroll-state)` ke `animation-timeline: scroll()`), plus **fade bawah** lembut `24px` bila deskripsi panjang. Ini menjaga keterbacaan teks panjang tetap tajam di tepi atas.
   - **Deskripsi kosong:** Jika tidak ada teks deskripsi, tampilkan 1 baris tenang (`"No additional description"` / `"Tidak ada deskripsi tambahan"`, `13px`, `--uw-c-text-2`) tanpa ruang kosong canggung.

### 2.4 Kolom 1B — Live Reel Filmstrip (`flex: 0 0 auto;`)
Kartu mandiri tepat di bawah Story Card (`padding: 12px 16px`, `gap: 10px` vertikal):
1. **Header Filmstrip (`display: flex; align-items: center; justify-content: space-between;`):**
   - Kiri: Judul `13px/18px`, `font-weight: 600`, `--uw-c-text-1` (`"Reel Filmstrip"` / `"Alur Shorts"`) + badge status tenang `--uw-c-text-2` (mis. `"#3 · 2 watched"`).
   - Kanan: Pasangan tombol panah **`↑` & `↓`** (`inline-size: 32px; block-size: 32px; border-radius: 50%; background: var(--uw-c-chip); border: 1px solid transparent;`), hover mengubah latar & menampilkan `:focus-visible` outline `2px solid var(--uw-c-cta)`. Tombol `↑` mendapat `disabled` (`opacity: .38`) saat Short #0 (`ytd-shorts[is-up-arrow-hidden]`).
2. **Track Poster Horizontal (`display: flex; gap: var(--uw-s-card-gap); overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; scroll-padding-inline: 28px; padding-block: 4px;`):**
   - **Fade tepi horizontal (Modern Web Guidance):** Pakai mask berbasis `@property --uw-fade-start` & `--uw-fade-end` dengan `animation-timeline: scroll(self inline)` (ukuran fade `28px`, ikut `:dir(rtl)`), sehingga kartu yang terpotong secara alami memberi isyarat "masih ada Short lain" tanpa elemen tambahan.
   - **Ukuran Kartu Responsif (Container Query `@container uw-s-left` + tinggi viewport):**
     - Default (`inline-size >= 600px` dan `min-height: 980px`): `inline-size: 96px; aspect-ratio: 9 / 16` (`96×171px`), `--uw-s-card-gap: 10px`, `border-radius: 10px`.
     - Compact lebar (`@container uw-s-left (inline-size < 600px)`): `inline-size: 80px` (`80×142px`), `--uw-s-card-gap: 8px`.
     - Compact tinggi (`@media (max-height: 980px)`, mis. `2560×950`): `inline-size: 76px` (`76×135px`), `--uw-s-card-gap: 8px` — memastikan Story Card di atas tetap mendapat ruang baca `≥ 520px`.
   - **Tiga State Visual Kartu (`<button type="button" class="uw-s-card">`):**
     - **Prev / Session Trail (`data-state="prev"`):** `opacity: 0.78` (hover/focus `1.0`), badge pojok kiri atas `-1`/`-2` (`10px`, latar gelap translucent), scrim bawah menampilkan **judul atau `@channel` dari cache sesi** (maks 2 baris `11px/14px`).
     - **Active / Now Playing (`data-state="active"`, `aria-current="true"`):** `outline: 2px solid var(--uw-c-cta); outline-offset: 2px; opacity: 1;`, badge pojok kiri atas `NOW` (`background: var(--uw-c-cta); color: var(--uw-c-bg); font-weight: 700`), scrim bawah menampilkan judul Short aktif.
     - **Up Next (`data-state="next"`):** `opacity: 0.92` (hover/focus `1.0`, `scale: 1.03` dengan transisi `140ms ease-out`, nonaktif saat `prefers-reduced-motion: reduce`), badge pojok kiri atas `+1`, `+2`, `+3`..., dan ikon play/loncat halus saat hover.
3. **Bar Pintasan Tenang (Footer Filmstrip):**
   - 1 baris `11px/16px`, `--uw-c-text-2`, `display: flex; flex-wrap: wrap; gap: 10px;` menampilkan `<kbd>` berbingkai `1px solid var(--uw-c-line)` (`border-radius: 4px; padding: 1px 5px;`): `↑ ↓` Navigate · `Space` Pause · `M` Mute · `C` Captions.

### 2.5 Scrollbar & Reduced Motion
- Semua area scroll (Body Deskripsi, Track Filmstrip, dan isi `#anchored-panel`) memakai properti standar:
  ```css
  scrollbar-width: thin;
  scrollbar-color: var(--uw-c-disabled) transparent;
  scrollbar-gutter: stable;
  ```
- `@media (prefers-reduced-motion: reduce)`: seluruh `transition`, hover `scale`, dan `scroll-behavior: smooth` dimatikan (`0ms` / `auto`).

---

## 3. Strategi DOM Tahan-Varian (Varian A + Varian B)

> **Aturan Emas:** **JANGAN PERNAH** memindahkan (reparent) `#shorts-container`, `#shorts-inner-container`, `ytd-reel-video-renderer(-cow)`, `#experiment-overlay`, atau `#anchored-panel` keluar dari induk YouTube-nya! Polymer & COW akan kehilangan state dan rusak saat `ArrowDown`. Seluruh tata letak 3 kolom dicapai lewat **posisi koordinat CSS pada `ytd-shorts`** + **1 elemen `<aside id="uw-shorts-left">`** yang bisa dihapus bersih dalam 1 baris.

### 3.1 Gate CSS & Pemulihan Instan
Seluruh aturan Shorts berada di bawah:
```css
@media (min-width: 2300px) and (min-aspect-ratio: 2/1) {
  html[data-uw-shorts-active="true"]:has(ytd-shorts:not([hidden])),
  html[data-uw-shorts-active="true"]:has(ytd-shorts:not([hidden])) body {
    overflow: hidden !important;
  }
  html[data-uw-shorts-active="true"] ytd-shorts:not([hidden]) { /* ... */ }
}
```
Melepas `data-uw-shorts-active` dari `<html>` + `document.getElementById('uw-shorts-left')?.remove()` mengembalikan YouTube 100% ke kondisi asli secara instan.

### 3.2 Kolom 2 — Menjaga Scroll/Carousel Native & Kanvas Bersih
- **Hilangkan ruang kosong kanan `96px`:** Pada `#shorts-container`, set `margin-inline-end: 0 !important; inline-size: 100% !important;`.
- **Sembunyikan rail panah tepi kanan secara non-destruktif:** Pada `:is(ytd-shorts-nav-buttons, div.navigation-container)` (anak langsung `ytd-shorts`), pakai visually-hidden (`position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); pointer-events: none;`) — **jangan `display: none`**, agar `.click()` programatik pada `#navigation-button-up button` / `#navigation-button-down button` tetap berfungsi 100% di Varian A & B!
- **Netralkan lompatan `-264px` & seimbangkan Action Rail (`-30px`):**
  - Saat `is-watch-while-mode` aktif, YouTube memberi `left: -264px` pada reel renderer aktif. Override pada `:is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow)` dengan `left: 0 !important; inset-inline-start: 0 !important; translate: calc(var(--uw-s-rail-w) / -2) 0 !important;` (`-30px`).
  - Hasilnya: unit gabungan `(Video + 12px + 48px Action Rail)` tepat berada di `[--uw-s-center-x, --uw-s-center-x + --uw-s-center-w]`, sehingga jarak ke Kolom 1 dan Kolom 3 **identik persis `--uw-s-gap`** dan video **tidak pernah bergerak 1 piksel pun** saat panel kanan buka/tutup!
  - **Penting untuk Varian B:** Jangan pernah meng-override `transform` pada `.ytdShortsCarouselSlide` atau container track milik `ytd-shorts-carousel`; terapkan `translate: -30px 0` hanya pada `ytd-reel-video-renderer-cow` di dalamnya!
- **Bebaskan subtitle dari overlay metadata:**
  - Pada `.ytReelPlayerOverlayViewModelMetadataContainer`: set `opacity: 0 !important; pointer-events: none !important; visibility: hidden !important;` (tetap di DOM agar Polymer/COW memperbaruinya normal di tiap Short!).
  - Redam scrim gradien hitam penopang teks di bawah video (bila terpisah dari `#scrubber` & `ytd-shorts-player-controls`), sambil mempertahankan kontrol atas (`Play/Pause`, `Mute`, `...`) dan `#scrubber` 100% native.

### 3.3 Kolom 3 — Docking `#anchored-panel` & Auto-Open yang Sopan
- **Docking deklaratif hanya saat terbuka:**
  ```css
  #anchored-panel:has(> ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]) {
    position: absolute !important;
    inset-inline-start: var(--uw-s-right-x) !important;
    inset-inline-end: auto !important;
    inset-block-start: var(--uw-s-pad-y) !important;
    inline-size: var(--uw-s-wing-w) !important;
    block-size: var(--uw-s-col-h) !important;
    max-block-size: var(--uw-s-col-h) !important;
    transform: none !important;
    pointer-events: auto !important;
    z-index: 2 !important;
  }
  ```
  Tambahkan `#anchored-panel #content-text { max-inline-size: 72ch; }` agar baris komentar tetap nyaman dibaca.
- **Auto-open 1× & hormati penutupan manual:**
  - Saat masuk `/shorts/` pertama kali (dan `userClosedComments === false`), tunggu tombol komentar aktif (`reel-action-bar-view-model button[aria-label*="comment" i]`) siap dan tidak `disabled`, lalu panggil `.click()` sekali jika belum ada panel berstatus `ENGAGEMENT_PANEL_VISIBILITY_EXPANDED`.
  - **Guard transisi `shorts-layout="3"`:** Pasang listener klik pada tombol tutup `#anchored-panel #visibility-button button` (capturing phase) untuk menyetel `userClosedComments = true`. Abaikan hilangnya `[is-watch-while-mode]` sementara selama jeda transisi `yt-navigate-start` → `yt-navigate-finish + 400ms`! Jika user klik tombol komentar di Action Rail lagi, reset `userClosedComments = false`.

### 3.4 Kolom 1 — Ekstraksi Data Aman & Sinkronisasi Filmstrip
- **Sumber data Story Card (dipicu saat `yt-navigate-finish`, `yt-page-data-updated`, dan `MutationObserver` ringan ter-debounce pada `engagement-panel-structured-description` & `#reel-overlay-container`):**
  - *Channel, avatar, Subscribe state & pill kontekstual:* baca dari `yt-reel-metapanel-view-model` di reel aktif (pakai selector tahan-varian tanpa `[is-active]`). Tombol Subscribe di Kolom 1 mem-proxy klik ke `yt-subscribe-button-view-model button` native.
  - *Judul penuh, Likes, Views, Tanggal, dan Deskripsi lengkap:* baca dari `ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]` (selalu terisi walau `ENGAGEMENT_PANEL_VISIBILITY_HIDDEN`!). Fallback judul ke `h1.ytShortsVideoTitleViewModelShortsVideoTitle` bila panel deskripsi belum selesai di-hydrate.
  - **Keamanan DOM:** Render seluruh teks & tautan memakai `document.createElement` + `textContent` (whitelist `href` hanya `https:`, `http:`, atau `/...`) — **NOL `innerHTML`**.
- **Sumber data Live Reel Filmstrip (Varian A + Varian B):**
  - *Varian A:* Query semua `.reel-video-in-sequence-new` (jangan pakai `div#0`!), ekstrak `url` dari `.reel-video-in-sequence-thumbnail` (`style.backgroundImage`) dan `videoId` via regex `/\/vi\/([\w-]+)\//`. Index aktif = slot yang memuat `:is(ytd-reel-video-renderer, #reel-overlay-container)` atau cocok dengan `videoId` di `location.pathname`.
  - *Varian B (`ytd-shorts[cow-carousel]`):* Query semua `.ytdShortsCarouselSlide`, ekstrak `backgroundImage` dari `.ytdShortsCarouselThumbnail` + `videoId`. Index aktif = slide dengan `.ytdShortsCarouselActiveThumbnail` atau cocok `videoId` URL.
  - *Session Trail Cache:* `Map<videoId, { title, channel, thumb }>` di memori konten script (maks 30 entri LRU; dihapus saat keluar tab/nonaktif). Ketika Short aktif selesai terbaca, simpan ke cache sehingga kartu *Prev* di Filmstrip langsung punya judul + nama channel!
  - *Klik kartu Filmstrip:* Hitung selisih `delta = targetIdx - activeIdx`. Jika `delta === 0`, no-op.
    - Di Varian A: jika `|delta| === 1`, klik `#navigation-button-down button` / `#navigation-button-up button`; jika `|delta| > 1`, panggil `targetSlotEl.scrollIntoView({ behavior: 'instant' })`.
    - Di Varian B: jalankan klik `#navigation-button-down button` / `#navigation-button-up button` sebanyak `|delta|` kali (di Varian B `|delta|` maks 2 karena slide windowed!) dengan jeda tunggu `yt-navigate-finish` atau `220ms` serta lock anti double-click.

---

## 4. ASCII Wireframes

### 4.1 Full Studio — `3440×1300` (Guide `240px` terbuka; `720 | 737 | 720`, gap `24px`)
```text
┌──────────────────────────────────── masthead YouTube 56px (native) ────────────────────────────────────┐
│Guide │ 488 │◄── KOLOM 1: STORY & FILMSTRIP 720 ──►│24│◄─ STAGE 737 ─►│24│◄── KOLOM 3: COMMENTS 720 ──►│
│240px │     │╭────────────────────────────────────╮│  │╭────────────╮ │  │╭───────────────────────────╮│
│      │     ││ ◯ @KenapaSih-01        [Subscribe] ││  ││ ⏸ 🔊     ⋯ │ │  ││ Comments 127        ⇅  ✕ ││
│ Home │     ││ Common Car Light Signals Drivers   ││  ││            │ │  │├───────────────────────────┤│
│Short │     ││ Often Misinterpret on the Highway  ││  ││            │ │  ││ 📌 Pinned by @KenapaSih-01││
│ Subs │     ││ [49K Likes] [1.2M Views] [Apr 26]  ││  ││   VIDEO    │ │  ││ Sein kanan Belok Kiri…    ││
│      │     │├──────────── scroll shadow ─────────┤│  ││   9:16     │ │  ││ 👍 23  Reply  ▾ 1 reply   ││
│      │     ││ Penjelasan lengkap bahasa lampu    ││  ││  677×1204  │ │  ││                           ││
│      │     ││ truk di lintas Sumatera & Pantura… ││  ││            │ │  ││ ◯ @yamihiside · 12d ago   ││
│      │     ││ 0:00 Lampu sein kanan              ││  ││  [Subtitle │ │  ││ Di beberapa jalur lintas, ││
│      │     ││ 0:24 Lampu sein kiri    (scroll)   ││  ││  100%      │ │  ││ sein kanan berarti…       ││
│      │     ││ #shorts #edukasi #otomotif         ││  ││  bersih!]  │♥│  ││ 👍 179  Reply  ▾ 4 replies││
│      │     ││░░░░░░░░░░ fade bawah ░░░░░░░░░░░░░░││  ││            │💬│  ││                           ││
│      │     │╰────────────────────────────────────╯│  ││            │🔖│  ││ ◯ @Davnuzz145 · 2w ago    ││
│      │     │╭─ Reel Filmstrip · #2 · 1 watched ─╮│  ││            │↗│  ││ sein kanan=ada kendaraan  ││
│      │     ││                         [ ↑ ] [ ↓ ]││  ││            │♻│  ││ 👍 220  Reply  ▾ 6 replies││
│      │     ││ ┌────┐ ┏━━━━┓ ┌────┐ ┌────┐ ┌────┐ ││  ││            │🎵│  ││                           ││
│      │     ││ │ -1 │ ┃NOW ┃ │ +1 │ │ +2 │ │ +3 │░│  ││            │ │  ││ ◯ @franksimon0510  (scroll)││
│      │     ││ │Prev│ ┃Aktf┃ │Next│ │Next│ │Next│░│  ││────────────│ │  ││ ───────────────────────── ││
│      │     ││ └────┘ ┗━━━━┛ └────┘ └────┘ └────┘ ││  │╰────────────╯ │  ││ ◯ Add a comment…          ││
│      │     ││ [↑][↓] Nav · [Space] Pause · [M]   ││  │ 677 + 12 + 48 │  │╰───────────────────────────╯│
│      │     │╰────────────────────────────────────╯│  │               │  │                       488   │
└─────────────────────────────────── 20px ─ 0 scroll halaman ────────────────────────────────────────────┘
```

### 4.2 Compact Studio — `2560×950` (Guide `240px` terbuka; `540 | 540 | 540`, gap `18px`)
```text
┌───────────────────────────── masthead YouTube 56px (native) ─────────────────────────────┐
│Guide│332│◄─ STORY & FILMSTRIP 540 ─►│18│◄─ STAGE 540 ─►│18│◄──── COMMENTS 540 ────►│ 332 │
│240px│   │╭─────────────────────────╮│  │╭──────────╮   │  │╭──────────────────────╮│     │
│     │   ││ ◯ @Channel  [Subscribe] ││  ││ ⏸ 🔊   ⋯ │   │  ││ Comments 127    ⇅  ✕ ││     │
│     │   ││ Judul Penuh Short (max  ││  ││          │   │  │├──────────────────────┤│     │
│     │   ││ 3–4 baris)              ││  ││  VIDEO   │   │  ││ 📌 @Creator · 10d    ││     │
│     │   ││ [49K] [1.2M] [Apr 2026] ││  ││  9:16    │   │  ││ Teks komentar…       ││     │
│     │   │├─────────────────────────┤│  ││ 480×854  │   │  ││                      ││     │
│     │   ││ Deskripsi scrollable    ││  ││          │ ♥ │  ││ ◯ @user · 2w         ││     │
│     │   ││ (≥520px tinggi baca)    ││  ││ [Sub     │ 💬│  ││ Balasan & thread     ││     │
│     │   │╰─────────────────────────╯│  ││  bersih] │ 🔖│  ││ scroll independen    ││     │
│     │   │╭─ Filmstrip ── [↑] [↓] ──╮│  ││          │ ↗ │  ││                      ││     │
│     │   ││ ┌──┐┏━━┓┌──┐┌──┐┌──┐┌──┐││  ││          │ ♻ │  ││                      ││     │
│     │   ││ │-1│┃NW┃│+1││+2││+3││+4│││  ││──────────│ 🎵│  ││ ◯ Add a comment…     ││     │
│     │   ││ └──┘┗━━┛└──┘└──┘└──┘└──┘││  │╰──────────╯   │  │╰──────────────────────╯│     │
│     │   │╰─────────────────────────╯│  │ 480 + 12 + 48 │  │                        │     │
└──────────────────────────────── 20px ─ 0 scroll halaman ─────────────────────────────────┘
```

---

## 5. Matriks Edge Case

| Skenario / Edge Case | Perilaku yang Diinginkan |
|---|---|
| **Komentar dinonaktifkan** *(Made for Kids / creator off)* | Jika `#anchored-panel` tetap terbuka menampilkan pesan native *"Comments are turned off"*, biarkan tampil di Kolom 3. Jika tombol komentar `disabled` sehingga panel tak bisa dibuka, tampilkan kartu empty-state tenang (`1px` border, teks `--uw-c-text-2`) di Kolom 3 — Stage tetap diam di tengah. |
| **Short #0 (tidak ada Previous)** | Atribut `ytd-shorts[is-up-arrow-hidden]` terdeteksi → tombol `↑` di Filmstrip `disabled` (`opacity: .38`), tidak ada kartu `-1` di kiri kartu `NOW`; track diawali langsung dari kartu `NOW` + `+1`, `+2`... |
| **Short Iklan / Promo (`[is-ads-overlay]`)** | Tetap tampil jujur tanpa diblokir. Tampilkan badge `"Sponsored"` di Story Card, ekstrak judul/advertiser yang tersedia secara aman (fallback tenang bila `structured-description` kosong), dan jangan gagal jika tombol komentar absen. |
| **User menutup Komentar manual (`✕`)** | Setel `userClosedComments = true` untuk sesi ini. `#anchored-panel` kembali tersembunyi native, **Stage & Kolom 1 tetap diam di koordinat semula (0 lompatan!)**. Mengklik tombol Comment di Action Rail kapan saja mereset flag & membuka kembali Kolom 3. |
| **User klik Sound (Audio Pivot) / Remix** | YouTube mengaktifkan `engagement-panel-shorts-audio-pivot` di dalam `#anchored-panel` → selector `:has([visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"])` otomatis menampilkan panel Audio Pivot dengan rapi di Kolom 3. |
| **User klik `...` → Description** | `engagement-panel-structured-description` terbuka native di Kolom 3 tanpa konflik; klik tombol Comment mengembalikan komentar di Kolom 3. |
| **User toggle Left Guide (`☰`)** | `ytd-app` menukar `[guide-persistent-and-visible]` ↔ `[mini-guide-visible]` & `ResizeObserver` memperbarui `--uw-s-canvas-w` → 3 kolom tetap konsisten dan langsung terpusat ulang tanpa reflow teks. |
| **Masuk / keluar Fullscreen** | Gate mematikan `data-uw-shorts-active` seketika saat `document.fullscreenElement` ada → 100% native Fullscreen; keluar Fullscreen mengaktifkan Studio kembali dan menyinkronkan Short aktif. |
| **Transisi singkat `shorts-layout="3"` saat `ArrowDown`** | Gate & selector CSS **tidak bergantung** pada `shorts-layout="0"` atau `extract-overlay`; guard `400ms` setelah `yt-navigate-finish` mencegah false-positive `userClosedComments`. Zero flicker. |
| **SPA `/shorts` ↔ `/watch` ↔ Home** | Deteksi selalu memeriksa `location.pathname.startsWith('/shorts/') && ytd-shorts:not([hidden])` (karena `ytd-watch-flexy` dan `ytd-shorts` keduanya tetap mounted di DOM!). Keluar `/shorts` langsung menghapus `data-uw-shorts-active` + `<aside id="uw-shorts-left">`. |
| **Ganti tema Dark ↔ Light secara live** | Seluruh warna berasal dari `--yt-spec-*` / `--yt-sys-color-baseline--*` dan scroll fade memakai mask alfa — berpindah tema seketika tanpa reload dan tanpa artefak warna. |
| **Deskripsi sangat pendek / kosong** | Story Card menampilkan header Creator + judul + factoids dengan rapi dan 1 baris catatan tenang di body; tinggi kartu tetap seimbang tanpa area kosong rusak. |
| **Jendela dipersempit `< 2300px` atau rasio `< 2:1`** | Media query CSS langsung nonaktif instan tanpa animasi; JS ikut mencopot `data-uw-shorts-active` & `<aside>` agar 100% kembali native. |
