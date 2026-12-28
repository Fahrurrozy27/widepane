# PRD — WidePane Shorts Studio: YouTube Shorts untuk Monitor Ultrawide

> Versi 1.0 · Pemilik: UI/UX Designer · Status: Siap dibangun
>
> Pendamping: [`docs/PRD.md`](PRD.md) (halaman `/watch`), [`docs/shorts-dom-map.md`](shorts-dom-map.md) (DOM live Varian A & B), [`docs/design-spec-shorts.md`](design-spec-shorts.md) (spesifikasi visual & CSS).
> Prinsip WidePane: **tenang, compact, native-feeling, tidak overengineering** — terasa seperti satu produk utuh bersama WidePane Watch.

---

## 1. Masalah & Eksplorasi 4 Konsep Baru

Di monitor ultrawide 34" (`3440×1440`, viewport browser `±3440×1300`), YouTube Shorts bawaan menyia-nyiakan >54% layar:
- **Default (panel tutup):** Video 9:16 hanya memakan `677px` (**19,7%** lebar layar), sementara metadata terdampar di pojok kiri bawah berjarak `717px` dari video dan tombol panah `↓` mengambang `1.153px` di tepi kanan.
- **Komentar terbuka:** YouTube membuang `extract-overlay` sehingga **metadata kembali menimpa subtitle video**, sekaligus menyisakan dua jurang kosong raksasa (`949px` di kiri video dan `936px` antara tombol aksi dengan panel komentar di tepi kanan!).

Namun, pemetaan DOM live mengungkap **3 kekuatan murni DOM (0 API call, 0 izin tambahan)** yang belum dimanfaatkan ekstensi mana pun:
1. **Deskripsi lengkap selalu sinkron di DOM:** `engagement-panel-structured-description` (judul penuh, channel, likes, views, tanggal, teks deskripsi lengkap) sudah terisi dan ter-update otomatis tiap Short **meski komentar sedang terbuka**.
2. **Poster & antrean Short tetangga gratis di DOM:** URL poster portrait (`frame0.jpg`) dan `videoId` untuk Short sebelumnya & berikutnya sudah tersedia langsung di DOM (10 slot di Varian A, 3–4 slide di Varian B), ditambah cache memori sesi lokal untuk judul/channel Short yang baru ditonton.
3. **Komentar sticky native:** Membuka komentar sekali membuat YouTube otomatis mempertahankannya tetap terbuka dan menyegarkan thread setiap kali pindah Short (`ArrowDown`/`ArrowUp`).

### Ideation & Kritik Jujur (4 Konsep)

| Konsep | Gambaran Singkat | Ergonomi & Kognitif | Stabilitas DOM (Varian A + B) | Keputusan |
|---|---|---|---|---|
| **1. Editorial Filmstrip Studio** (*3-Kolom Simetris Berpusat*) | Video 9:16 tetap **di tengah poros mata** (`0°` putar leher), bebas overlay subtitle; diapit **Kiri: Story + Deskripsi penuh + Live Reel Filmstrip** dan **Kanan: Komentar selalu terbuka**. | Sangat tenang; seluruh informasi penting berada di zona pandang tengah tanpa perlu menoleh jauh. | Sangat tinggi — tidak menyentuh `<video>` maupun mekanisme scroll/carousel native. | **✅ TERPILIH** ("WidePane Shorts Studio") |
| **2. Horizontal Cover-Flow Carousel** | Mengubah aliran Shorts menjadi deretan poster horizontal memudar di kiri-kanan video utama, komentar tetap di drawer toggle. | **Gagal natural mapping:** wheel/panah atas-bawah menggerakkan visual kiri-kanan terasa janggal; 65% layar habis untuk poster statis sementara komentar tetap tersembunyi. | Rapuh — memaksa transformasi slide di dalam `ytd-shorts-carousel` (Varian B) rawan bentrok. | **❌ DI-KILL** *(ide visual poster peek diambil ke Filmstrip Konsep 1)* |
| **3. Multi-Up Shorts Wall** (*2–3 Short Paralel*) | Menampilkan 2–3 feed Short 9:16 berdampingan sekaligus seperti dinding monitor; klik untuk unmute. | **Kekacauan perhatian & audio:** beberapa video gerak cepat bersamaan melelahkan mata dan merusak filosofi tenang WidePane. | **Mustahil secara bersih:** YouTube hanya merender **1 `<video>` aktif**; memaksa multi-player butuh fetch/iframe tidak resmi. | **❌ DI-KILL TOTAL** |
| **4. Ambient Magazine Bento** (*Stage Kiri + Bento 2×2 Kanan*) | Mengikuti `/watch` dengan video di sisi kiri, sisi kanan dibagi kotak bento (Story, Audio, Mood, Komentar). | **Buruk untuk leher:** video portrait hanya `677px`, memarkirnya di kiri memaksa kepala menoleh `~24°` terus-menerus; kotak bento memotong kolom komentar jadi terlalu pendek & terasa seperti dashboard. | Sedang — banyak modul custom yang terasa asing dari UI YouTube. | **❌ DI-KILL** *(ide kartu Creator + Full Story diambil ke Kolom Kiri Konsep 1)* |

**Mengapa Konsep #1 menang mutlak:** Berbeda dari video 16:9 `/watch` yang lebar (`1948px`) sehingga wajar di kiri, video 9:16 wajib **berpusat tepat di depan mata**. Konsep #1 menggabungkan **panggung tengah bersih**, **kartu Full Story** (dari Konsep 4), dan **Live Reel Filmstrip** (dari Konsep 2) dalam ritme visual 3 kolom yang 100% menyatu dengan WidePane Watch.

---

## 2. Konsep Terpilih: "WidePane Shorts Studio"

```text
┌─────────────────────────── masthead YouTube 56px (native) ───────────────────────────┐
│ Guide │  ┌─── KOLOM 1 (KIRI) ───┐ ┌─ KOLOM 2 (TENGAH) ─┐ ┌─── KOLOM 3 (KANAN) ────┐ │
│ 240px │  │ Creator · Subscribe  │ │                    │ │ Comments (auto-open)   │ │
│ (atau │  │ Judul Penuh + Stats  │ │   STAGE 9:16       │ │ Urutkan · ✕            │ │
│  72px │  │ Deskripsi Scrollable │ │   (kanvas bersih,  │ │                        │ │
│  /0px)│  ├──────────────────────┤ │   0 timpa subtitle)│ │ Thread komentar native │ │
│       │  │ LIVE REEL FILMSTRIP  │ │                    │ │ scroll independen &    │ │
│       │  │ [Prev][NOW][+1][+2]  │ │        [ActionRail]│ │ refresh tiap Short     │ │
│       │  │ ↑ ↓ Space M          │ │        Like..Sound │ │ (juga Audio Pivot)     │ │
│       │  └──────────────────────┘ └────────────────────┘ └────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

### Peran Tiga Kolom
1. **Kolom 1 (Kiri — Story & Live Reel Filmstrip):**
   - **Kartu Creator & Full Story (atas):** Avatar, channel, tombol Subscribe (terhubung ke tombol native), judul penuh tanpa terpotong elipsis, ringkasan angka (*Likes · Views · Tanggal*), badge lokasi/iklan/tautan terkait, serta **deskripsi lengkap yang bisa di-scroll independen** — membebaskan kanvas video 100% dari teks metadata.
   - **Live Reel Filmstrip (bawah):** Deretan kartu poster 9:16 taktil yang dibaca murni dari DOM (`frame0.jpg` + `videoId`) dan cache sesi lokal:
     - *Sebelumnya / Riwayat Sesi:* Menampilkan poster + judul/channel yang baru ditonton — klik 1× untuk kembali jika tidak sengaja terlewat scroll.
     - *Sedang Diputar:* Disorot cincin aksen native.
     - *Berikutnya (Up Next):* Pratinjau visual antrean Short berikutnya — klik untuk langsung melompat maju.
     - Dilengkapi tombol panah `↑` / `↓` ringkas (memicu navigasi native) dan baris petunjuk pintasan tenang (`↑ ↓` · `Space` · `M`).
2. **Kolom 2 (Tengah — Clean 9:16 Stage + Action Rail):**
   - Player 9:16 setinggi penuh native tepat di poros tengah penglihatan, tanpa tumpukan teks di atas subtitle, dan tetap mempertahankan kontrol atas (Pause/Mute/`...`) serta scrubber bawah.
   - Diapit rapat (`12px`) oleh **Action Rail vertikal native** (Like, Comment, Save, Share, Remix, Sound) — tidak lagi terpisah `936px` dari komentar, dan **tidak pernah bergeser `-264px`** saat panel kanan dibuka/ditutup.
3. **Kolom 3 (Kanan — Always-Open Comments / Engagement Panel):**
   - Panel komentar native (`#anchored-panel`) **dibuka otomatis 1× saat masuk Shorts**, duduk rapat di sebelah kanan Action Rail, scroll independen, dan menyegarkan isi otomatis di tiap Short.
   - **Menghormati kendali user:** jika user menekan tombol `✕` untuk menutup komentar, WidePane tidak akan membukanya paksa lagi selama sesi berjalan (video tetap diam di tengah tanpa melompat).
   - Mendukung mulus pergantian ke panel **Audio Pivot / Remix** saat user menekan ikon Sound, atau deskripsi native bila dibuka dari menu `...`.

### Kebutuhan Fungsional Shorts

| ID | Kebutuhan | Prioritas |
|---|---|---|
| SF1 | Layout 3 kolom terpusat (*Golden Triptych*) di `/shorts/...` yang adaptif otomatis terhadap status Left Guide YouTube (`240px` / `72px` / `0px`). | P0 |
| SF2 | Kanvas video 9:16 bersih dari overlay metadata (0 timpa subtitle) sekaligus menampilkan judul penuh + deskripsi lengkap di Kolom 1 secara sinkron di setiap Short. | P0 |
| SF3 | Panel komentar native terbuka otomatis di Kolom 3 (menghormati manual close `✕`), scroll independen, dan refresh otomatis saat `ArrowDown`/`ArrowUp`. | P0 |
| SF4 | Live Reel Filmstrip (Prev/Session Trail + Active + Up Next) murni dari DOM `frame0.jpg` + cache sesi, mendukung klik lompat maju/mundur & tombol `↑`/`↓`. | P0 |
| SF5 | Paritas penuh untuk kedua varian DOM YouTube live (**Varian A Polymer Sequence** dan **Varian B COW Carousel**). | P0 |
| SF6 | Transisi SPA bersih (`/shorts` ↔ `/watch` ↔ Home, Back/Forward) dan pemulihan 100% native seketika saat toggle dimatikan atau jendela dipersempit. | P0 |
| SF7 | Dukungan penuh tema gelap & terang live (hanya token CSS YouTube, 0 warna hardcode) serta penanganan tenang untuk iklan (`[is-ads-overlay]`), komentar nonaktif, dan Short #0. | P0 |
| SF8 | Integrasi sakelar & status popup yang jelas dalam bahasa awam (EN + ID). | P0 |

---

## 3. Gate Aktivasi, Integrasi Popup & Non-Tujuan

### Gate Aktivasi (Identik & Tenang seperti Watch)
WidePane Shorts Studio aktif **hanya jika semua kondisi terpenuhi**:
1. URL diawali `/shorts/` **DAN** elemen `ytd-shorts` hadir serta tidak memiliki `[hidden]`.
2. Media query CSS terpenuhi: `(min-width: 2300px) and (min-aspect-ratio: 2/1)`.
3. Bukan mode Fullscreen (`!document.fullscreenElement`).
4. Pengaturan aktif: `enabled === true` **DAN** `enableShorts === true`.

Di luar kondisi tersebut (monitor 16:9 `1920×1080`, 4K 16:9, jendela di-snap setengah layar, Fullscreen, atau salah satu sakelar OFF) → **100% YouTube Shorts asli** tanpa sisa style atau node injeksi.

### Keputusan UX Popup (Komitmen Tunggal)
Evaluasi dua opsi untuk menjaga kejelasan bagi pengguna awam (Pak Budi) dan tinggi popup `≤ 290px`:
- *Opsi B (2 sakelar saja, sakelar ke-2 merangkap "sembunyikan panel samping" di Watch & Shorts):* **Ditolak.** Satu sakelar punya dua arti berbeda di Watch vs Shorts (membingungkan), dan user tidak bisa mematikan mode Shorts secara terpisah tanpa mematikan Watch.
- **✅ Opsi A (DIPILIH — 3 sakelar bersih, tinggi terhitung `~272–284px ≤ 290px`):** Menambah tepat **1 sakelar ke-3** (`enableShorts`, default `true`, ikut nonaktif/redup saat sakelar utama OFF). Setiap sakelar punya 1 makna lugas; 100% kompatibel mundur dengan penyimpanan `chrome.storage.sync` yang ada.

| Key i18n | English (`_locales/en/messages.json`) | Bahasa Indonesia (`_locales/id/messages.json`) |
|---|---|---|
| `toggleLayoutLabel` | Ultrawide layout | Tata letak layar lebar |
| `toggleLayoutHint` | Videos, comments, and side panels side by side | Video, komentar, dan panel samping berdampingan |
| `toggleContextLabel` | Show recommendations column | Tampilkan kolom rekomendasi |
| `toggleContextHint` | Up Next videos, playlists, and chapters on Watch | Video berikutnya, playlist, dan bab di halaman tonton |
| `toggleShortsLabel` | Shorts Studio layout | Tata letak Shorts Studio |
| `toggleShortsHint` | Story, Reel Filmstrip, and comments beside Shorts | Deskripsi, strip reel, dan komentar di samping Shorts |
| `statusShortsDisabled` | Shorts Studio turned off | Shorts Studio dimatikan |
| `statusNone` | Open a YouTube video or Short | Buka video atau Shorts di YouTube |
| `footerNote` | Activates automatically on YouTube Watch and Shorts on ultrawide screens. | Aktif otomatis di halaman video dan Shorts saat jendela selebar monitor ultrawide. |

### Non-Tujuan (Sengaja Tidak Dikerjakan)
- Tidak mengubah pemutaran video (crop, stretch, looping, kecepatan, kualitas, atau autoplay).
- Tidak melakukan request jaringan/API (YouTube Data API, scraping, atau telemetri); 0 izin manifest baru (tetap hanya `storage`).
- Tidak memblokir atau menyembunyikan iklan Shorts (`[is-ads-overlay]` tetap tampil jujur).
- Tidak mengubah Shorts di layar standar (`≤ 1920px`, rasio `< 2:1`) atau mode Fullscreen.
- Tidak menambah slider ukuran, preset layout, atau tema warna kustom.

---

## 4. Kriteria Lulus (Acceptance `S-A1` s.d. `S-A10`)

Diuji pada viewport utama **`3440×1300`** (gelap & terang), serta **`2560×950`**, **`5120×1340`**, dan kontrol negatif **`1920×1080`**.

| ID | Skenario Uji | Lulus Jika |
|---|---|---|
| **S-A1** | Buka `/shorts/<id>` di `3440×1300` (Dark & Light) | 3 kolom simetris tampil rapi di tengah tanpa scroll halaman; seluruh warna mengikuti token tema aktif (kontras terbaca di gelap & terang); jarak Stage↔Komentar `≤ 24px` (bukan celah `936px`). |
| **S-A2** | Responsif ultrawide `2560×950` & `5120×1340` + toggle Guide (`240px`/`72px`) | Tidak ada overflow horizontal, tidak ada tumpang-tindih antar kolom, rasio 9:16 video utuh, dan Studio terpusat rapi saat Left Guide dibuka/ditutup. |
| **S-A3** | Kontrol negatif `1920×1080` & Fullscreen | 0 perubahan visual/DOM dari WidePane (100% YouTube Shorts asli); keluar Fullscreen memulihkan Studio dengan bersih. |
| **S-A4** | Navigasi `5× ArrowDown` lalu `3× ArrowUp` | Panel komentar tetap terbuka & menampilkan thread yang cocok dengan tiap Short; Kartu Story (judul, channel, stats, deskripsi) dan highlight Live Reel Filmstrip ikut sinkron tanpa kedip atau duplikasi node. |
| **S-A5** | Klik kartu Live Reel Filmstrip (Up Next & Previous/History) | Mengklik kartu `+1`/`+2` melompat ke Short target; mengklik kartu *Prev* (yang menampilkan judul dari cache sesi) memutar ulang Short sebelumnya; tombol `↑` nonaktif rapi pada Short #0. |
| **S-A6** | Nol tumpang-tindih subtitle | Di semua Short uji, area bawah player 9:16 bebas dari `yt-reel-metapanel-view-model`; subtitle tetap 100% terbaca sementara judul penuh + deskripsi dapat dibaca & di-scroll di Kolom 1. |
| **S-A7** | Paritas Varian A & Varian B (`cow-carousel`) | Layout 3 kolom, auto-open komentar, Story Card, dan Live Reel Filmstrip (10 slot di Varian A; 3–4 slide di Varian B) bekerja bersih tanpa tergantung `[is-active]` atau selector ID numerik. |
| **S-A8** | Navigasi SPA `/shorts` ↔ `/watch` ↔ Home + Back/Forward | Masuk `/watch` mengaktifkan Cockpit Watch bersih; kembali ke `/shorts` mengaktifkan Shorts Studio tanpa elemen ganda; masuk Home memulihkan YouTube 100% asli dan menghapus `<aside>` injeksi. |
| **S-A9** | Toggle popup OFF/ON (`enabled` dan `enableShorts`) | Mematikan salah satu sakelar langsung memulihkan Shorts native seketika tanpa reload; menyalakannya kembali memulihkan Studio seketika; popup tetap tinggi `≤ 290px`. |
| **S-A10** | Kasus khusus & kestabilan konsol | Short dengan komentar nonaktif, Short iklan (`[is-ads-overlay]`), manual close `✕` pada komentar (tidak dibuka paksa lagi), serta klik Sound (Audio Pivot) tertangani rapi dengan **0 error konsol** dari ekstensi. |
