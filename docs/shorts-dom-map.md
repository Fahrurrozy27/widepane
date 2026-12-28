# DOM Map — YouTube Shorts (`/shorts/...`) (diamati 2026-12-28)

> Sumber: DOM Scout via Puppeteer lokal (`qa/harness/probe-shorts.mjs`) pada YouTube Shorts live (`3440×1300` gelap & terang + `1920×1080` gelap), diverifikasi silang secara visual terhadap screenshot baseline (`qa/screenshots/baseline-native-shorts-3440*.png`) dan raw probe JSON ([shorts-dom-probe.json](file:///d:/Youtube%20Plugin%20For%20Ultra%20Wide%20monitor/qa/shorts-dom-probe.json)).
>
> **Temuan paling krusial:** YouTube saat ini menjalankan **2 varian A/B DOM live secara bersamaan** pada `/shorts` (Polymer Sequence vs COW Carousel), tidak lagi menggunakan atribut `[is-active]` pada banyak `ytd-reel-video-renderer`, dan panel komentar/deskripsi berada di luar reel di `#anchored-panel` bersama.

---

## 1. Struktur Root & Dua Varian A/B Live (2026)

Pada `ytd-app`:
- Atribut aktif di `/shorts`: `ytd-app[is-shorts-page][guide-persistent-and-visible]`
- `ytd-masthead#masthead`: tinggi `56px` (`0,0 3440×56` / `1920×56`)
- Left navigation drawer (`tp-yt-app-drawer#guide[opened][persistent]` > `ytd-guide-renderer`): **TERBUKA permanen lebar `240px`** baik di `3440×1300` (`0,56 240×1244`) maupun di `1920×1080` (`0,56 240×1024`). `ytd-mini-guide-renderer` tersembunyi (`0×0`).
- `ytd-page-manager#page-manager` menampung `ytd-shorts[role="main"]` **sebagai saudara langsung** dari `ytd-watch-flexy[hidden]`.

### Hierarki `ytd-shorts` (Berlaku untuk kedua varian)
```text
ytd-app[is-shorts-page][guide-persistent-and-visible]
├─ div#masthead-container > ytd-masthead#masthead                     (0,0   3440×56)
├─ tp-yt-app-drawer#guide[opened][persistent] > ytd-guide-renderer    (0,56   240×1244)
└─ ytd-page-manager#page-manager
   ├─ ytd-watch-flexy[hidden]                                         (display: none saat di /shorts)
   └─ ytd-shorts[role="main"][shorts-layout="1|0"]                    (240,64 3200×1244; display: flex)
      ├─ div#offline-container[hidden]
      ├─ div#shorts-container                                         (240,64 3104×1244; margin-right: 96px)
      │  ├─ div#cinematic-shorts-scrim
      │  └─ div#shorts-inner-container                                (240,64 3104×1244)
      │     └─ [LIHAT VARIAN A atau VARIAN B DI BAWAH]
      ├─ div#shorts-panel-container                                   (240,64 3200×1244; position: absolute; pointer-events: none)
      │  ├─ div#anchored-panel-scrim[hidden]
      │  └─ div#anchored-panel.anchored-panel                         (480px wide; offscreen x=3440 saat tutup, x=2862 saat buka)
      │     ├─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]
      │     ├─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]
      │     └─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-shorts-audio-pivot"]
      └─ [Nav Arrows: ytd-shorts-nav-buttons (Varian A) ATAU div.navigation-container (Varian B)]  (3344,64 96×1244)
```

### Perbedaan Varian A vs Varian B di dalam `#shorts-inner-container`

| Aspek | Varian A — Polymer Sequence (tanpa `cow-carousel`) | Varian B — COW Carousel (`ytd-shorts[cow-carousel][migrate-reel-video-renderer-to-cow]`) |
|---|---|---|
| Isi `#shorts-inner-container` | `div#initial-player-container`, 10× `div[id="0".."9"].reel-video-in-sequence-new`, `div#overlay-initial-container` | `div#initial-player-container`, `ytd-shorts-carousel.ytdShortsCarouselHost`, `div#overlay-initial-container` |
| Slot aktif & komponen reel | Hanya **1** `ytd-reel-video-renderer#reel-video-renderer` di dalam `div[id="<idx>"].reel-video-in-sequence-new > div#reel-overlay-container` | Hanya **1** `ytd-reel-video-renderer-cow` di dalam `div.ytdShortsCarouselPlayerSlot > div#carousel-player-slide.reel-video-in-sequence-new > div#reel-overlay-container` |
| Thumbnail slide tetangga di DOM | **10 slot** (`id="0"` s.d. `id="9"`), masing-masing berisi `div.reel-video-in-sequence-thumbnail` dengan `background-image: url("https://i.ytimg.com/vi/<VIDEO_ID>/frame0.jpg")` | **3–4 slide windowed** (`div.ytdShortsCarouselSlide > div.ytdShortsCarouselThumbnail`; aktif punya `.ytdShortsCarouselActiveThumbnail`), masing-masing dengan `background-image: url("https://i.ytimg.com/vi/<VIDEO_ID>/frame0.jpg")` |
| Scroll container | `#shorts-container` (`overflow-y: scroll; scroll-snap-type: y mandatory`) | `#shorts-container` (`overflow: clip`), scroll dikelola oleh `ytd-shorts-carousel` |
| Tombol navigasi Up/Down | `ytd-shorts-nav-buttons.ytdShortsNavButtonsHost` (`#navigation-button-up`, `#navigation-button-down`) | `div.navigation-container.style-scope.ytd-shorts` (`#navigation-button-up`, `#navigation-button-down`) |
| Atribut `[is-active]` | **TIDAK ADA** | **TIDAK ADA** |

> **Peringatan CSS selector penting:**
> 1. Jangan pakai selector `ytd-reel-video-renderer[is-active]` (sudah tidak dipakai YouTube!). Gunakan `:is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow)` atau `#reel-overlay-container`.
> 2. Jangan pakai selector `div#0` (tidak valid di CSS karena ID diawali angka); gunakan `div[id="0"]` atau `.reel-video-in-sequence-new`.
> 3. **Di dalam `#reel-overlay-container` ke bawah**, struktur player, overlay metadata, action bar, player controls, scrubber, dan `#anchored-panel` **100% IDENTIK** di kedua varian!

---

## 2. Semua Atribut pada `ytd-shorts` dan `ytd-reel-video-renderer(-cow)`

### Atribut `ytd-shorts` (diamati langsung)
| Atribut | Nilai | Makna / Kondisi |
|---|---|---|
| `role` | `"main"` | Selalu ada |
| `is-dark` | `""` | Ada saat tema gelap (`html[dark]`), **hilang** saat tema terang |
| `shorts-layout` | `"1"` / `"0"` / `"3"` | `"1"` = panel tertutup (metadata diekstrak ke kiri); `"0"` = panel komentar/deskripsi terbuka; `"3"` = transisi singkat saat `ArrowDown` |
| `extract-overlay` | `""` | **Ada** saat panel tertutup (`shorts-layout="1"`); **dihapus** saat panel terbuka (`is-watch-while-mode`) |
| `is-watch-while-mode` | `""` | **Ditambahkan** saat engagement panel terbuka (komentar / deskripsi); **hilang** saat panel tertutup |
| `is-up-arrow-hidden` | `""` | Ada saat berada di Short pertama (`index=0`), hilang setelah `ArrowDown` |
| `enable-previous-continuation` | `""` | Selalu ada |
| `enable-neon-buttons` | `""` | Selalu ada |
| `cow-carousel` | `""` | Hanya pada Varian B (`ytd-shorts-carousel`) |
| `migrate-reel-video-renderer-to-cow` | `""` | Hanya pada Varian B (`ytd-reel-video-renderer-cow`) |
| `style` | `"--anchored-panel-width: 480px;"` | Inline style yang ditulis JS YouTube |

### Atribut `ytd-reel-video-renderer` (Varian A)
- Default: `id="reel-video-renderer"`, `guide-persistent-and-visible`, `extract-action-bar`, `extract-overlay`, `should-render-scrubber`
- Panel terbuka: `extract-overlay` **hilang**, `is-watch-while-mode` **ditambahkan** (`extract-action-bar` tetap ada)
- Short iklan / promo (diamati di Short #4 `5-PCCRo7_W0`): atribut `is-ads-overlay` ditambahkan dan beberapa elemen metadata/menu berbeda.

---

## 3. Data Short Tetangga (Previous & Next) yang Sudah Ada di DOM

Ini temuan strategis untuk fitur preview/rail *Up Next* di WidePane:

1. **Apa yang SUDAH ADA di pure DOM (bisa dibaca langsung dari content script isolated world tanpa request jaringan!):**
   - **Varian A:** Semua 10 slot `div[id="0".."9"].reel-video-in-sequence-new` hadir sekaligus sejak load awal (tetap 10 slot `0..9` setelah 3× `ArrowDown`, dengan slot `0..2` tetap di atas viewport `y < 0` dan `4..9` di bawah viewport `y > 1284`).
     - Di dalam setiap slot ada `div.reel-video-in-sequence-thumbnail` dengan inline style:
       `background-image: url("https://i.ytimg.com/vi/<VIDEO_ID>/frame0.jpg")`
     - Dari satu properti itu saja, kita langsung mendapatkan **URL thumbnail portrait full-res** DAN **`<VIDEO_ID>` persis** untuk Short sebelumnya maupun 6–9 Short berikutnya!
   - **Varian B (`cow-carousel`):** Slide windowed di `.ytdShortsCarouselSlide > .ytdShortsCarouselThumbnail`:
     - Di index 0: 3 slide di DOM (`0`, `+1`, `+2`).
     - Setelah `ArrowDown` ke index 1: 4 slide di DOM (`-1`, `0` dengan `.ytdShortsCarouselActiveThumbnail`, `+1`, `+2`).
     - Masing-masing juga memiliki inline `background-image: url("https://i.ytimg.com/vi/<VIDEO_ID>/frame0.jpg")`.
2. **Apa yang TIDAK ADA di DOM (dan juga tidak di `shortsSequence`) untuk Short yang belum aktif:**
   - **Tidak ada** judul, nama channel, avatar, jumlah like/komentar, atau elemen `<video>` untuk Short tetangga di DOM!
   - Bahkan di memory JS MAIN world (`ytd-shorts.__data.shortsSequence` & `shortsProcessedSequence`, berisi 8–9 item), setiap item hanya memuat `{ command, thumbnail, videoId, reelPlayerOverlayRenderer: { style, trackingParams, reelPlayerNavigationModel } }` — metadata lengkap (judul, channel, komentar, deskripsi) baru di-fetch YouTube saat Short tersebut menjadi aktif.
   - **Implikasi:** Rail thumbnail Previous / Up-Next berbasis poster portrait (`frame0.jpg`) + `videoId` bisa dibangun **100% instan dari pure DOM tanpa API call**, sementara judul/channel hanya tersedia untuk Short yang sedang aktif atau sudah pernah dikunjungi (bisa di-cache di memori lokal saat user scroll).
   - **Navigasi programatik:** Pada Varian A, `slot.scrollIntoView({ behavior: 'instant' })` bisa melompat slot; pada Varian B (`cow-carousel`), `#shorts-container` memakai `overflow: clip` sehingga navigasi paling aman & konsisten di kedua varian adalah menekan `#navigation-button-down button` / `#navigation-button-up button` (atau key event `ArrowDown` / `ArrowUp`).

---

## 4. Geometri Player, Aspect Ratio & Ruang Kosong (Wasted Space)

### Rantai DOM Player (Identik di Varian A & B)
```text
#reel-overlay-container
└─ ytd-reel-video-renderer (atau ytd-reel-video-renderer-cow)
   ├─ div#short-video-container
   │  ├─ div#sticker-layer
   │  ├─ div#cinematic-container > div#shorts-cinematic-container
   │  ├─ div#video-filtering-overlay-container
   │  └─ div.player-wrapper
   │     ├─ div#player-container.player-container       (border-radius: 12px)
   │     │  ├─ ytd-player#player > div#container > div#shorts-player.html5-video-player > div.html5-video-container > video.html5-main-video
   │     │  └─ div.player-controls > ytd-shorts-player-controls
   │     └─ div#scrubber (tinggi 3px di bawah player; yt-progress-bar di dalamnya)
   └─ div#experiment-overlay.overlay
      └─ ytd-reel-player-overlay-renderer-cow
         └─ yt-reel-player-overlay-view-model
            ├─ div.ytReelPlayerOverlayViewModelMetadataContainer > ... > yt-reel-metapanel-view-model
            └─ div.ytReelPlayerOverlayViewModelActionsContainer  > reel-action-bar-view-model
```

### Tabel Geometri Aktual (`getBoundingClientRect()`)

| Elemen | `3440×1300` Default (Panel Tutup) | `3440×1300` Panel Komentar Buka | `1920×1080` Default | `1920×1080` Panel Komentar Buka |
|---|---|---|---|---|
| `ytd-masthead#masthead` | `0,0 3440×56` | `0,0 3440×56` | `0,0 1920×56` | `0,0 1920×56` |
| `tp-yt-app-drawer#guide` (kiri) | `0,56 240×1244` | `0,56 240×1244` | `0,56 240×1024` | `0,56 240×1024` |
| `ytd-shorts` | `240,64 3200×1244` | `240,64 3200×1244` | `240,64 1680×1024` | `240,64 1680×1024` |
| `#shorts-container` | `240,64 3104×1244` | `240,64 3104×1244` | `240,64 1584×1024` | `240,64 1584×1024` |
| **`#player-container` / `<video>`** | **`1453,64 677×1204`** | **`1189,64 677×1204`** (`-264px`) | **`755,64 554×984`** | **`491,64 554×984`** (`-264px`) |
| `yt-reel-metapanel-view-model` | **`256,1104 480×148`** (pojok kiri bawah!) | **`1205,1112 480×140`** (menimpa video!) | `256,884 480×148` | `507,892 480×140` |
| `reel-action-bar-view-model` (rail kanan video) | `2143,830 48×438` | `1879,830 48×438` (ikut geser `-264px`) | kanan video `+12px` | kanan video `+12px` |
| `#anchored-panel` (komentar/deskripsi) | offscreen `x=3440` (`482×1207`) | **`2863,65 480×1205`** (`right: 96px`) | offscreen | **`1343,65 480×985`** |
| `#navigation-button-down` | `3360,694 56×56` (rail kanan `96px`) | `3360,694 56×56` | `1840,584 56×56` | `1840,584 56×56` |

### Analisis Ruang Terbuang di `3440×1300` (Diverifikasi dengan Screenshot)
1. **Default (Panel Tutup — `baseline-native-shorts-3440.png`):**
   - Player portrait 9:16 hanya memakan **`677px` dari `3440px` (19,7% lebar layar)**!
   - Karena `ytd-shorts[extract-overlay]`, `.ytReelPlayerOverlayViewModelMetadataContainer` diberi `width: 1213.38px; margin-right: 677.25px`, sehingga metadata (`480×148`) terdampar sendirian di pojok kiri bawah (`x=256..736, y=1104..1252`), terpisah **`717px` ruang hitam kosong** dari video (`x=1453`) dan **`1040px` ruang kosong vertikal** di atasnya!
   - Di kanan action bar (`x=2191`) hingga nav rail (`x=3344`), terhampar **`1153px` ruang hitam kosong murni**!
   - **Total ruang horizontal terbuang: `717 + 1153 = 1870px` (>54% lebar monitor ultrawide)!**
2. **Saat Komentar Dibuka (`baseline-native-shorts-3440-comments.png`):**
   - YouTube menggeser `ytd-reel-video-renderer(-cow)` ke kiri sebesar **`left: -264px`** (`x=1453 → 1189`) dan memarkir `#anchored-panel` (`480px`) di ujung paling kanan (`x=2863..3343`).
   - **Regresi UX bawaan YouTube:** atribut `extract-overlay` dihapus (`shorts-layout="0"`), sehingga **metadata melompat kembali ke dalam bawah video (`x=1205..1685`), menutupi subtitle video!**
   - Meski panel komentar sudah terbuka, masih ada **`949px` ruang kosong di kiri video** (`240..1189`) DAN **`936px` ruang kosong di tengah antara action bar (`1927`) dan panel komentar (`2863`)** — total **`1885px` ruang kosong** tetap terbuang!

---

## 5. Overlay, Metadata, Action Bar & Controls (Selector Eksak)

### A. Metadata (`yt-reel-metapanel-view-model`)
Berada di dalam `div.ytReelPlayerOverlayViewModelMetadataContainer > div.ytReelPlayerOverlayViewModelMetadataContainerMetapanel > yt-reel-metapanel-view-model.ytReelMetapanelViewModelHost`. Setiap baris dibungkus `div.ytReelMetapanelViewModelMetapanelItem`:
1. **Suggested action / lokasi pill (opsional):** `yt-shorts-suggested-action-view-model` (`256,1104 117×36`, mis. `"Indonesia"`)
2. **Channel avatar, @handle & Subscribe:** `yt-reel-channel-bar-view-model.ytReelChannelBarViewModelHost` (`256,1140 245×48`)
   - Link channel: `yt-reel-channel-bar-view-model a[href^="/@"]`
   - Tombol Subscribe: `yt-subscribe-button-view-model button` di dalam channel bar
3. **Judul / caption Short:** `yt-shorts-video-title-view-model.ytShortsVideoTitleViewModelHost` > `h1.ytShortsVideoTitleViewModelShortsVideoTitle` (`256,1188 480×36`)
4. **Badge AI / Carousel video terkait / Sound metadata (opsional):** `yt-reel-carousel-view-model.ytReelCarouselViewModelHost` (`256,1224 480×28`) atau `yt-reel-sound-metadata-view-model`

### B. Action Bar (`reel-action-bar-view-model`)
Berada di `div.ytReelPlayerOverlayViewModelActionsContainer > reel-action-bar-view-model.ytwReelActionBarViewModelHost.ytwReelActionBarViewModelHostDesktop` (`x=2143, y=830..1268` saat default):
| Urutan | Tag / Selector | `aria-label` | Rect (`3440×1300` default) |
|---|---|---|---|
| 0 | `like-button-view-model` | `"like this video along with ..."` | `2143,830 48×78` (`49K`) |
| 1 | `button-view-model` (Comments) | `"View <N> comments"` | `2143,908 48×78` (`127`) |
| 2 | `toggle-button-view-model` (Save) | `"Save"` | `2143,986 48×78` (`Save`) |
| 3 | `button-view-model` (Share) | `"Share"` | `2143,1064 48×78` (`Share`) |
| 4 | `button-view-model` (Remix) | `"Remix"` | `2143,1142 48×78` (`Remix`) |
| 5 | `pivot-button-view-model > a` (Sound) | `"See more videos using this sound"` | `2147,1220 40×48` (ikon audio `40×40`) |

> **Catatan penting:** Di UI desktop Shorts 2026 ini (`ytwReelActionBarViewModelHostDesktop`), **tidak ada tombol Dislike maupun tombol `...` (More actions) di action bar samping!** Tombol Dislike tidak dirender, dan tombol **More actions (`...`) pindah ke bar kontrol atas di dalam player**.

### C. Top Player Controls & Scrubber
- **Kontrol atas (`ytd-shorts-player-controls`, `1453,64 677×96`):**
  - `#left-controls > #play-pause-button-shape > button[aria-label="Pause (k)"]` (`1469,80 48×48`)
  - `#left-controls > volume-controls > ... > button.ytdVolumeControlsMuteIconButton[aria-label="Mute (m)"]` (`1525,80 48×48`)
  - `#right-controls > .ytdShortsPlayerControlsTrailingButton > button-view-model > button[aria-label="More actions"]` (`2067,80 48×48`) — **ini pintu masuk menu `...` (Description, Ambient mode, Captions, Full screen, Playback speed, Report, Send feedback)!**
- **Scrubber bawah:** `#scrubber` (`1453,1268 677×3`) & `yt-progress-bar` (`1461,1254 661×24`).

### D. Tombol Navigasi Up / Down
- Terletak di rail kanan `96px` (`x=3344..3440` di 3440px; `x=1824..1920` di 1920px).
- `#navigation-button-up` (`3360,686 56×56`, `button[aria-label="Previous video"]`, tersembunyi via `.ytdShortsNavButtonsUpArrowHidden` / `ytd-shorts[is-up-arrow-hidden]` pada Short ke-0).
- `#navigation-button-down` (`3360,694 56×56`, `button[aria-label="Next video"]`).

---

## 6. Panel Komentar & Deskripsi (`#anchored-panel`) — KRITIS!

### Lokasi & Struktur DOM
Semua engagement panel Shorts berada di **satu wadah bersama** di bawah `ytd-shorts` (BUKAN di dalam `ytd-reel-video-renderer`!):
```text
ytd-shorts
└─ div#shorts-panel-container                             (position: absolute; 3200×1244; pointer-events: none)
   └─ div#anchored-panel.anchored-panel                   (position: absolute; width: 480px; height: 1205px; border-radius: 12px)
      ├─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]
      ├─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]
      └─ ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-shorts-audio-pivot"]
```
- Ketiga panel selalu **hadir bersamaan sebagai saudara (siblings)** di dalam `#anchored-panel` dengan atribut `shorts-panel`, `is-watch-while-panel`, `match-content-theme`, dan `visibility="ENGAGEMENT_PANEL_VISIBILITY_HIDDEN" | "ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"`.
- Saat semua panel tertutup: `#anchored-panel` diposisikan offscreen di `left: 3200px` (`x=3440`).
- Saat salah satu panel dibuka: `#anchored-panel` berpindah ke `right: 96px` (`x=2862..3344`, lebar `480px`, tinggi `1205px`), `ytd-shorts` menerima `is-watch-while-mode` + `shorts-layout="0"` dan melepas `extract-overlay`, sedangkan `ytd-reel-video-renderer(-cow)` bergeser `left: -264px`.

### Perilaku `ArrowDown` Saat Komentar Terbuka (TERUJI 4 SHORT BERUNTUN!)
- **Panel komentar TETAP TERBUKA (`ENGAGEMENT_PANEL_VISIBILITY_EXPANDED`) saat pindah ke Short #2, #3, #4!** YouTube **TIDAK** menutupnya.
- **Isi komentar refresh otomatis & bersih** untuk setiap Short:
  - Short #1 (`f1bYUIxwjyM`): 20 thread (`@KenapaSih-01`: `"Sein kanan Belok Kiri..."`)
  - Short #2 (`RnSF93mPLr4`): 20 thread (`@AulianZbasira`: `"The cameraman by the last guy:"`)
  - Short #3 (`y9nLhxlNub8`): 3 thread (`@IMPERIUM-17D`: `"Naahhhhhh bisa banget..."`)
  - Short #4 (`5-PCCRo7_W0`): 2 thread (`@akuriyan2947`: `"ajak aku te"`)
- Catatan transisi: selama perpindahan `ArrowDown`, atribut `ytd-shorts[shorts-layout]` berkedip singkat `"0" → "3" → "0"` (~170ms). Selector CSS WidePane tidak boleh panik / un-mount hanya karena `shorts-layout="3"` sesaat!

### Panel Deskripsi & Koeksistensi dengan Komentar
- Pintu native: klik `ytd-shorts-player-controls button[aria-label="More actions"]` → popup `yt-list-item-view-model` berisi: `Description`, `Ambient mode`, `Captions`, `Full screen`, `Playback speed`, `Report`, `Send feedback`.
- Klik `Description` membuka `[target-id="engagement-panel-structured-description"]` (`visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"`, `2863,65 480×1148`) dan otomatis menyembunyikan `[target-id="engagement-panel-comments-section"]` (`ENGAGEMENT_PANEL_VISIBILITY_HIDDEN`). Sebaliknya, klik tombol Komentar saat Deskripsi terbuka menutup Deskripsi dan membuka Komentar.
- **TEMUAN EMAS:** Bahkan saat `visibility="ENGAGEMENT_PANEL_VISIBILITY_HIDDEN"` (tanpa pernah klik menu `...` → Description!), node `ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-structured-description"]` **SUDAH BERISI DATA DESKRIPSI LENGKAP DI DOM** (judul, nama channel, jumlah Likes, jumlah Views, tanggal rilis, dan teks deskripsi penuh — `1.427` karakter pada Short uji!) **DAN otomatis diperbarui YouTube setiap kali `ArrowDown`!**
- **Artinya untuk WidePane:** Deskripsi dan Komentar **bisa ditampilkan bersamaan secara simultan** (mis. Komentar di panel kanan, Deskripsi + Metadata di panel kiri!) karena kedua node sudah ada & sinkron di `#anchored-panel`! (Catatan: pada Short uji tidak ada tombol Transcript di dalam panel deskripsi.)

---

## 7. Transisi SPA & Intra-Shorts

### A. Pindah antar-Short (`ArrowDown` / `ArrowUp`)
- Menggunakan **Navigation API (`navigationType: "replace"`)** — `history.length` **tidak bertambah** (tetap `2`), sehingga tombol Back browser langsung keluar dari Shorts menuju halaman sebelumnya, bukan ke Short sebelumnya.
- **Urutan event YouTube yang BENAR-BENAR terpicu pada setiap `ArrowDown` / `ArrowUp`:**
  1. `yt-navigate-start` (target `ytd-app`, URL masih Short lama)
  2. `yt-page-data-fetched` (target `ytd-app`, URL sudah `/shorts/<newId>`)
  3. `yt-page-data-updated` (target `ytd-page-manager`)
  4. `yt-navigate-finish` (target `ytd-app`)
- **TIDAK terpicu:** `yt-reel-change` (tidak ada), `yt-page-type-changed` (hanya saat ganti tipe halaman).

### B. Transisi Cross-Page (`/watch` ↔ `/shorts` via Guide / `history.back()` / `history.forward()`)
- Urutan event: `yt-navigate-start` → `yt-page-type-changed` (+ `popstate` saat Back/Forward) → `yt-page-data-fetched` → `yt-page-data-updated` → `yt-navigate-finish`.
- **PENTING untuk manajemen state WidePane:** Setelah SPA dari `/watch` ke `/shorts` dan kembali lagi, **BOTH `ytd-watch-flexy` AND `ytd-shorts` tetap terpasang (mounted) di dalam `ytd-page-manager` secara bersamaan!** YouTube hanya men-toggle atribut `[hidden]` (`display: none`) dan `ytd-app[is-shorts-page]`.
- Oleh karena itu, deteksi halaman aktif **wajib memeriksa `location.pathname.startsWith('/shorts')` DAN `ytd-shorts:not([hidden])`** (jangan hanya `!!document.querySelector('ytd-shorts')`!).

---

## 8. Tema (Dark & Light) & CSS Custom Properties

YouTube menggunakan `html[color-version="v2_0"]`. **Variabel legacy `--yt-spec-*` bernilai KOSONG (`""`) pada live YouTube v2_0** — semua warna aktif berasal dari `--yt-sys-color-baseline--*` (sama seperti watch page di `extension/content.css`, tetap aman pakai `var(--yt-spec-..., var(--yt-sys-color-baseline--...))`).

### Token Warna Tema (`html`)
| Token | Dark (`PREF: f6=400`, `html[dark]`, `ytd-shorts[is-dark]`) | Light (`PREF: f6=80000`, tanpa `[dark]` / `[is-dark]`) |
|---|---|---|
| `html` computed `background-color` | `rgb(15, 15, 15)` | `rgb(255, 255, 255)` |
| `--yt-sys-color-baseline--base-background` | `#0f0f0f` | `#fff` |
| `--yt-sys-color-baseline--surface-container` | `#181818` | `#f9f9f9` |
| `--yt-sys-color-baseline--raised-background` | `#212121` | `#fff` |
| `--yt-sys-color-baseline--menu-background` | `#282828` | `#fff` |
| `--yt-sys-color-baseline--additive-background` | `rgba(255,255,255,0.1)` | `rgba(0,0,0,0.05)` |
| `--yt-sys-color-baseline--outline` | `rgba(255,255,255,0.2)` | `rgba(0,0,0,0.1)` |
| `--yt-sys-color-baseline--text-primary` | `#f1f1f1` | `#0f0f0f` |
| `--yt-sys-color-baseline--text-secondary` | `#aaa` | `#606060` |
| `--yt-sys-color-baseline--call-to-action` | `#3ea6ff` | `#065fd4` |
| `--reel-metadata-color` (di active reel) | `#f1f1f1` (default) / `#fff` (panel buka) | `#0f0f0f` |

### Variabel Layout & Sizing Shorts
- **Di `ytd-app` / `ytd-shorts`:**
  - `--ytd-toolbar-height: 56px`
  - `--app-drawer-width: 240px`
  - `--ytd-persistent-guide-width: 240px`
  - `--ytd-mini-guide-width: 72px`
- **Di `ytd-shorts` (inline & computed):**
  - `--anchored-panel-width: 480px` *(inline di `ytd-shorts`)*
  - `--ytd-shorts-masthead-height: 56px`
  - `--ytd-shorts-player-ratio: 0.5625` *(9:16; juga diset inline di active slot)*
  - `--ytd-shorts-player-height: calc(100vh - 96px - 0px)` (`1204px` di `h=1300`; `984px` di `h=1080`)
  - `--ytd-shorts-player-width: calc((100vh - 56px - 40px - 0px)*0.5625)` (`677.25px` di `h=1300`; `553.5px` di `h=1080`)
  - `--reels-navigation-justify-content: center`
- **Di active slot / active reel:**
  - `--ytd-shorts-player-width: min(calc((100vh - 56px - 40px - 0px)*0.5625), calc(100vw - 240px - 52px))`

---

## 9. Ringkasan Implikasi Desain untuk WidePane Shorts Mode

1. **Wajib support kedua varian A/B (`ytd-reel-video-renderer` & `ytd-reel-video-renderer-cow` + `ytd-shorts-carousel`)** — pakai selector tahan-varian (`ytd-shorts`, `#shorts-container`, `#reel-overlay-container`, `#short-video-container`, `#experiment-overlay`, `yt-reel-player-overlay-view-model`, `#shorts-panel-container`, `#anchored-panel`).
2. **Jangan mengandalkan `[is-active]`** — gunakan `ytd-shorts:not([hidden])` dan `yt-navigate-finish` / `yt-page-data-updated` untuk mendeteksi perpindahan Short.
3. **Auto-open komentar terasa native & sangat stabil:** YouTube sendiri mempertahankan panel komentar tetap terbuka dan me-refresh thread secara otomatis saat `ArrowDown`, cukup klik 1× `ytd-shorts button[aria-label*="comment" i]` (atau biarkan user buka) dan posisikan `#anchored-panel` bersebelahan rapi dengan stage video tanpa celah `936px`!
4. **Cegah metadata melompat menimpa video saat komentar terbuka:** Saat `is-watch-while-mode` aktif, YouTube mematikan `extract-overlay` sehingga metadata menutupi bagian bawah video. WidePane bisa meng-override layout `.ytReelPlayerOverlayViewModelMetadataContainer` agar metadata **selalu berada di kolom kiri** berdampingan dengan player — dan bahkan menampilkan **Deskripsi penuh** (yang sudah tersedia di DOM `engagement-panel-structured-description`!) sekaligus dengan **Komentar** di kolom kanan!
5. **Thumbnail Up-Next / Previous sudah gratis di DOM:** Kedua varian sama-sama menaruh `background-image: url("https://i.ytimg.com/vi/<VIDEO_ID>/frame0.jpg")` di DOM untuk slide tetangga (10 slot di Varian A, 3–4 slide windowed di Varian B).
