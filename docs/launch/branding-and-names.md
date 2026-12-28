# Strategi Brand, Penamaan & Posisi Produk — YouTube Ultrawide Layout Extension

> Dokumen persiapan rilis untuk **GitHub** dan **Chrome Web Store (CWS)**
> Input: `docs/PRD.md` (v1.2), `docs/design-spec.md` (v1.1), `extension/manifest.json`, `extension/popup/`, `extension/icons/icon-128.png`
> Prinsip: **Bebas kolisi, aman dari trademark Google/YouTube, mudah diingat secara global, dan langsung membedakan diri dari ekstensi pemotong video (*video cropper*).**

---

## 1. Lanskap Kompetitor & Positioning

Mayoritas ekstensi "ultrawide YouTube" di Chrome Web Store saat ini menyelesaikan masalah yang **berbeda total** dari produk kita: mereka memotong (*crop*) atau menarik (*stretch*) video agar menghilangkan *black bars* 21:9, atau menjejali YouTube dengan ratusan tombol pengaturan.

| Kompetitor / Kategori | Fokus Utama | Kelemahan di Monitor 34" (21:9) & 49" (32:9) | Posisi Kita vs Mereka |
|---|---|---|---|
| **Ultrawidify** | Auto-detect & *crop/zoom/pan* aspek rasio video untuk menghapus *letterbox/pillarbox* 21:9 & 32:9. | Hanya memanipulasi bingkai di dalam player; komentar tetap tersembunyi di bawah layar dan halaman tetap boros ruang vertikal. | Kita **tidak memotong video** — video 16:9 tetap utuh dan native, sementara ruang kosong di kanan dimanfaatkan jadi kolom percakapan & konteks. |
| **UltraWide Video / UltraWideo / UltraWide for YouTube** | *Zoom-to-fill* atau *stretch* video agar memenuhi layar penuh (YouTube, Netflix, dll.). | Sama seperti Ultrawidify: memotong bagian atas/bawah video 16:9 dan tidak memperbaiki tata letak halaman `/watch`. | Pelengkap (*complementary*), bukan pengganti — kita membereskan **arsitektur halaman tonton**, bukan rasio bingkai video. |
| **Ambient light for YouTube** | Efek pendar cahaya ambien di sekitar video + filter warna & hapus *black bars*. | Efek visual kosmetik (beban GPU/WebGL); tidak mengatasi masalah scroll komentar atau sempitnya live chat. | Prinsip kita **tenang, ringan, native-feel** (CSS-first, tanpa efek berat atau warna hardcode). |
| **Enhancer for YouTube™ / Improve YouTube! (ImprovedTube)** | *Swiss-army knife* dengan 170–300+ pengaturan (kecepatan, tema, codec, tombol tambahan, sembunyikan elemen). | Sangat padat (*bloat*), panel pengaturan rumit, dan tidak menyediakan tata letak Cockpit 3 kolom tanpa scroll halaman. | Kita menerapkan filosofi **anti-bloat**: maksimal 2 toggle bahasa awam, nol perubahan kontrol player, langsung bekerja otomatis. |
| **Sidesy / Comments Sidebar for YouTube** | Memindahkan kolom komentar ke panel samping kanan (2 kolom). | Mengorbankan posisi rekomendasi (pindah ke bawah) atau hanya didesain untuk layar 16:9 biasa — belum memanfaatkan lebar 3440px untuk 3 kolom sekaligus. | Kita menampilkan **Video + Komentar/Live Chat + Rekomendasi/Playlist/Chapters** berdampingan dalam satu layar tanpa scroll dokumen. |
| **3 Column View for YouTube** | Kompetitor paling dekat: membagi halaman tonton menjadi 3 kolom dengan divider geser manual. | Menuntut pengguna menggeser lebar kolom secara manual; tidak memiliki *height-driven* auto-sizing, gate ultrawide otomatis yang diam di layar 16:9/Theater/Fullscreen, perlakuan khusus live chat tinggi penuh + chat replay, maupun fallback aman saat DOM berubah. | **Zero-config & adaptif**: ukuran otomatis dihitung dari tinggi layar, otomatis nonaktif di 16:9 / half-screen / Theater / Fullscreen, mendukung VOD, live, premiere, dan chat replay secara rapi. |
| **Wide Stage** *(GitHub)* | Memperbesar player hingga memenuhi seluruh tab dan menyembunyikan sidebar & komentar. | Kebalikan dari kebutuhan membaca komentar atau mengikuti live chat sambil menonton. | Kita menjaga video **selalu terlihat berdampingan** dengan percakapan dan rekomendasi. |

### Pernyataan Positioning Singkat
> **Kompetitor lain memotong video Anda atau menjejali YouTube dengan puluhan tombol. Produk kita menata ulang halaman tonton YouTube menjadi tata letak 3 kolom yang tenang, terasa bawaan YouTube, dan tanpa scroll halaman—khusus untuk monitor ultrawide.**

---

## 2. Hasil Cek Kolisi Nama Kerja `UltraWatch` (dan Audit Aset Saat Ini)

Pengecekan menyeluruh dilakukan pada **Chrome Web Store**, **GitHub**, dan hasil pencarian web/trademark global terhadap nama kerja `UltraWatch`:

| Kanal | Status | Temuan Jujur |
|---|---|---|
| **Chrome Web Store** | ⚠️ **Risiko Salah Paham Tinggi** | Belum ada ekstensi YouTube bernama persis `UltraWatch` (yang muncul hanya ekstensi new-tab tidak terkait: *Apple Watch Ultra 4 — watchOS 27 New Tab*). **Namun**, kata kunci `Ultra...` di kategori YouTube CWS sudah sangat jenuh oleh `UltraWide Video`, `UltraWideo`, `Ultrawidify`, dan `UltraWide for YouTube`. Pengguna hampir pasti langsung mengira `UltraWatch` adalah ekstensi pemotong *black bars* video, bukan ekstensi *3-column layout*. |
| **GitHub** | ❌ **Ada Kolisi Fungsional** | Terdapat modul/skill AI aktif bernama **`ultrawatch`** (di repo `maxgfr/skills`) yang secara spesifik juga berfungsi untuk "menonton video" (parsing transkrip dan frame video bagi AI agent). |
| **SEO Global & Trademark Noise** | ❌ **Sangat Buruk (Tenggelam Total)** | 1. **Overwatch 2 Season 11** secara resmi bertajuk **"Super Mega Ultrawatch"** (Blizzard Entertainment) — membanjiri Google, YouTube, Reddit, dan GitHub Gist.<br>2. Kata `UltraWatch` juga ramai dipakai aplikasi pendamping *smartwatch* (klon Apple Watch Ultra) di toko aplikasi mobile.<br>Akibatnya, pengguna yang mencari nama ekstensi kita di Google/YouTube akan tenggelam oleh konten game & jam tangan pintar. |

### Audit Kritis Aset Saat Ini (Wajib Diperbaiki Sebelum Submit CWS)
1. **Format Judul di `extension/manifest.json` Berisiko Trademark:**
   - Saat ini tertulis: `"UltraWatch — YouTube Cockpit for Ultrawide"`.
   - Menempatkan frasa `"YouTube Cockpit"` **sebelum** kata `"for"` berisiko ditolak oleh tim review CWS di bawah kebijakan *Impersonation & Intellectual Property* karena dapat terkesan sebagai produk resmi milik YouTube/Google.
   - **Perbaikan wajib:** Selalu gunakan pola `<BrandName> — <Deskriptor> for YouTube` (contoh: `WidePane — Ultrawide Layout for YouTube`).
2. **Warna Merah pada `extension/icons/icon-128.png`:**
   - Secara bentuk, ikon saat ini **sudah sangat tepat**: 3 kolom geometris di dalam kotak gelap membulat, **tanpa** segitiga tombol play.
   - **Namun**, blok kiri besar memakai merah terang yang sangat identik dengan merah khas merek YouTube (`#FF0033`/`#FF0000`). Untuk menghindari potensi teguran *Impersonation / brand-color mimicry* di CWS, ganti warna blok kiri tersebut ke warna merek mandiri (mis. biru aksen `#3EA6FF` / `#2563EB` yang sudah selaras dengan switch popup di `design-spec.md`).

### Daftar Kandidat Populer yang Sudah Diuji & Dieliminasi (Kolisi Nyata)
Sebagai catatan agar tidak memilih nama yang sudah terpakai:
- ❌ **`WideStage`** — Kolisi langsung di GitHub (`deepakness/wide-stage-youtube`, ekstensi layout YouTube!).
- ❌ **`SideStage`** — Kolisi langsung di CWS (*SideStage: Karaoke Queue and Second-Screen Player* untuk YouTube) dan repo GitHub (`pixityy/sidestage`, `danny19862025/sidestage`).
- ❌ **`WatchDeck`** — Kolisi langsung di CWS (*WatchDeck*, ekstensi Chrome khusus YouTube).
- ❌ **`CineDeck`** — Kolisi merek dagang terdaftar (**Cinedeck**, brand perangkat keras & lunak *broadcast video* profesional).
- ❌ **`SideDeck`** — Kolisi langsung di CWS (*SideDeck*, ekstensi sidebar Chrome).
- ❌ **`TriPane`** — Kolisi langsung dengan **TriPane** (aplikasi developer multi-engine browser oleh ArcaTechLab).
- ❌ **`Triframe`** — Kolisi di GitHub (`cbib/triframe`, `METR/triframe_inspect`).

---

## 3. Top 5 Kurasi Nama Brand (Terverifikasi Bebas Kolisi)

Semua 5 nama di bawah ini telah diverifikasi **bebas kolisi di Chrome Web Store maupun repositori GitHub**, mematuhi kebijakan trademark CWS (tidak diawali "YouTube", menggunakan struktur `... for YouTube`), memiliki **judul ≤ 49 karakter** (jauh di bawah batas maks 75 karakter dan batas aman 55 karakter agar tidak terpotong di kartu pencarian CWS), serta **short description ≤ 132 karakter** yang langsung menjual manfaat tanpa jargon teknis.

### Ringkasan Perbandingan Cepat

| Peringkat | Nama Brand | Karakter / Vibe | CWS & GitHub | Judul CWS (Karakter) | Slug GitHub |
|---|---|---|---|---|---|
| **#1 ⭐ Rekomendasi Utama** | **WidePane** | Best Overall (seimbang, global, jelas) | ✅ Bersih | `WidePane — Ultrawide Layout for YouTube` **(39)** | `widepane` |
| **#2** | **PanoStage** | Designer / Minimalist Studio | ✅ Bersih | `PanoStage — Ultrawide Layout for YouTube` **(40)** | `panostage` |
| **#3** | **WideDeck** | Ergonomic / Cockpit / Power-User | ✅ Bersih* | `WideDeck — Ultrawide Cockpit for YouTube` **(40)** | `widedeck` |
| **#4** | **WideWatch** | Crisp & Descriptive (CTR CWS tertinggi) | ✅ Bersih | `WideWatch — 3-Column Ultrawide Layout for YouTube` **(49)** | `widewatch` |
| **#5** | **WideBento** | Playful / Catchy Indie | ✅ Bersih | `WideBento — Ultrawide Layout for YouTube` **(40)** | `widebento` |

*\*Catatan lokal Indonesia untuk WideDeck dijelaskan pada detail #3 di bawah.*

---

### #1 — **WidePane** ⭐ *(Rekomendasi Utama untuk GitHub + Chrome Web Store)*
**Karakter:** *Best Overall* — seimbang, modern, mudah diingat, berdaya tarik global, sangat mudah dieja dan diucapkan.

- **Pelafalan & Makna:** `WAYD-peyn` (`/ˈwaɪd.peɪn/`). Gabungan *Wide* (monitor ultrawide 21:9 & 32:9) + *Pane* (panel kaca / bidang kolom berdampingan). Kata *Pane* langsung memisahkan posisi produk dari para pemotong video (`Ultrawidify`, `UltraWideo`): pengguna langsung menangkap bahwa ini adalah **tata letak multi-panel**, bukan pemotong *black bars*.
- **Hasil Cek Kolisi (CWS + GitHub):**
  - **Chrome Web Store:** ✅ **Bersih (0 kolisi).** Tidak ada ekstensi bernama *WidePane* (ekstensi terdekat hanya *Wide GitHub*, beda fungsi & situs).
  - **GitHub:** ✅ **Bersih (0 kolisi repo).** Tidak ada proyek/ekstensi populer bernama `widepane` (hanya muncul sporadis sebagai nama kelas CSS/container internal di template UI).
  - **Web/Trademark:** ✅ Tidak ada startup, aplikasi desktop, atau merek dagang software aktif dengan nama ini.
- **Judul Chrome Web Store (39 / 75 karakter):**
  ```text
  WidePane — Ultrawide Layout for YouTube
  ```
- **Short Description CWS — English (131 / 132 karakter):**
  ```text
  Watch YouTube videos, comments, live chat, and recommendations side by side in a calm 3-column layout built for ultrawide monitors.
  ```
- **GitHub Repo Slug:** `widepane` *(alternatif deskriptif: `widepane-youtube`)*
- **Catatan Ikon & Identitas Visual:**
  - Pertahankan konsep brilian dari ikon saat ini (3 kolom proporsional di dalam squircle gelap `#18181B`), **tetapi ganti warna blok kiri dari merah YouTube menjadi biru aksen tenang (`#3EA6FF` / `#2563EB`)** yang selaras dengan warna switch popup di `design-spec.md`, sedangkan 2 kolom kanan memakai abu-abu terang (`#E4E4E7` & `#A1A1AA`).
  - Efek visual: jernih hingga ukuran 16×16 di toolbar, bernuansa *architectural glass pane*, dan **100% bebas dari siluet/warna tombol play merah YouTube**.

**Mengapa #1 ini paling kuat?** Nama 2 suku kata yang langsung terdengar seperti utilitas desktop/browser kelas atas (sejajar dengan *Magnet*, *Rectangle*, *Raycast*), bebas konflik di semua kanal, menjelaskan *layout/pane* tanpa terdengar kaku, dan cocok untuk jangka panjang bila suatu hari berkembang menjadi ekstensi multi-fitur atau situs dokumentasi (`widepane.dev`).

---

### #2 — **PanoStage**
**Karakter:** *Designer / Minimalist Studio* — terasa editorial, arsitektural, dan premium seperti produk buatan studio desain independen (Linear / Arc / Kinfolk vibe).

- **Pelafalan & Makna:** `PA-no-steyj` (`/ˈpænoʊ.steɪdʒ/`). Gabungan *Pano* (panoramik — keluasan layar ultrawide yang tenang) + *Stage* (langsung mengangkat istilah **Kolom 1: Stage** dari `docs/PRD.md`, tempat video tampil utuh sebagai panggung utama).
- **Hasil Cek Kolisi (CWS + GitHub):**
  - **Chrome Web Store:** ✅ **Bersih (0 kolisi).**
  - **GitHub:** ✅ **Bersih (0 kolisi repo).** (Hanya ditemukan 1 penyebutan minor sebagai nama komponen Vue internal untuk Krpano di sebuah artikel blog CSDN — nol konflik repositori maupun produk).
  - **Web/Trademark:** ✅ **Bersih total** — tidak ada merek dagang atau aplikasi terdaftar.
- **Judul Chrome Web Store (40 / 75 karakter):**
  ```text
  PanoStage — Ultrawide Layout for YouTube
  ```
- **Short Description CWS — English (121 / 132 karakter):**
  ```text
  Turn your ultrawide YouTube watch page into a calm 3-column stage—video, comments or live chat, and Up Next side by side.
  ```
- **GitHub Repo Slug:** `panostage` *(alternatif: `panostage-youtube`)*
- **Catatan Ikon & Identitas Visual:**
  - Estetika *Swiss grid / studio*: bingkai luar gelap obsidian (`#111113`) bersudut melengkung halus (radius 12px mengikuti bahasa visual YouTube), berisi 1 kanvas lebar berwarna putih hangat (`#F4F4F5`) atau aksen garis tipis *indigo/ice-blue* di kiri, didampingi 2 garis kolom tipis vertikal di kanan. Minimalis, dewasa, tanpa ikon play dan tanpa warna merah YouTube.

---

### #3 — **WideDeck**
**Karakter:** *Ergonomic / Cockpit / Power-User* — presisi, taktis, dan memberi kesan meja kendali (*flight deck*) yang rapi bagi pemilik monitor 34" atau 49".

- **Pelafalan & Makna:** `WAYD-dek` (`/ˈwaɪd.dek/`). Gabungan *Wide* (ultrawide) + *Deck* (*flight deck / command deck* — padanan paling ringkas dan modern untuk konsep **"Cockpit Layout"** di PRD, dengan aura akrab bagi power-user seperti *Stream Deck* atau *TweetDeck*).
- **Hasil Cek Kolisi (CWS + GitHub):**
  - **Chrome Web Store:** ✅ **Bersih (0 kolisi).** (Berbeda dari `WatchDeck` dan `SideDeck` yang sudah dipakai).
  - **GitHub:** ✅ **Bersih (0 kolisi repo).**
  - **Catatan Konteks Lokal (Non-Software):** Secara software global 100% bersih; namun di luar industri software, frasa "Wide Deck" dikenal di Indonesia sebagai varian bak mobil pikap *Suzuki New Carry Wide Deck* (dan profil lembaran atap di Afrika Selatan). Tidak berdampak pada SEO/kebijakan CWS berbahasa Inggris, tetapi patut menjadi pertimbangan selera bagi developer Indonesia.
- **Judul Chrome Web Store (40 / 75 karakter):**
  ```text
  WideDeck — Ultrawide Cockpit for YouTube
  ```
- **Short Description CWS — English (129 / 132 karakter):**
  ```text
  Arrange YouTube into a zero-scroll 3-column cockpit on ultrawide screens: keep video, live chat or comments, and Up Next in view.
  ```
- **GitHub Repo Slug:** `widedeck` *(alternatif: `widedeck-youtube`)*
- **Catatan Ikon & Identitas Visual:**
  - Gaya *tactile instrument / HUD*: sudut membulat agak tegas pada latar abu-abu gelap matte (`#141619`), menampilkan 3 blok modul sejajar horizontal dengan garis aksen *cyan/teal* (`#38BDF8`) atau *amber* lembut ala panel kokpit ergonomis. Nol kemiripan dengan tombol play merah YouTube.

---

### #4 — **WideWatch**
**Karakter:** *Crisp & Descriptive* — paling lugas untuk memaksimalkan *organic search click-through rate (CTR)* di Chrome Web Store.

- **Pelafalan & Makna:** `WAYD-woch` (`/ˈwaɪd.wɒtʃ/`). Gabungan *Wide* (layar ultrawide) + *Watch* (spesifik mengincar pengalaman menonton di halaman `/watch` — sekaligus evolusi langsung yang jauh lebih bersih dari nama kerja `UltraWatch` tanpa beban noise Overwatch 2 maupun smartwatch!).
- **Hasil Cek Kolisi (CWS + GitHub):**
  - **Chrome Web Store:** ✅ **Bersih (0 kolisi).** Tidak ada ekstensi bernama *WideWatch*.
  - **GitHub:** ✅ **Bersih (0 kolisi repo).**
  - **Web/Trademark:** ✅ Tidak ada aplikasi/software terkenal bernama *WideWatch* (hanya kemiripan parsial dengan jam tangan fisik "World Wide Watch" dan istilah hukum "trademark watch").
- **Judul Chrome Web Store (49 / 75 karakter):**
  ```text
  WideWatch — 3-Column Ultrawide Layout for YouTube
  ```
  *(Memuat sekaligus 4 kata kunci pencarian organik tertinggi di CWS: `3-Column`, `Ultrawide`, `Layout`, dan `for YouTube`, tetapi tetap di bawah 50 karakter sehingga aman dari pemotongan tile!)*
- **Short Description CWS — English (129 / 132 karakter):**
  ```text
  View YouTube watch pages in 3 columns on ultrawide monitors—video, comments or live chat, and Up Next side by side, no scrolling.
  ```
- **GitHub Repo Slug:** `widewatch` *(alternatif: `widewatch-youtube`)*
- **Catatan Ikon & Identitas Visual:**
  - Kontras tinggi dan instan terbaca di ukuran kecil: siluet monitor ultrawide tipis dengan 3 bagian kolom kontras jelas — blok kiri biru terang (`#065FD4` / `#3EA6FF`), dua kolom kanan berisi garis-garis mikro yang mengisyaratkan daftar komentar & rekomendasi. Bersih dari merah YouTube dan segitiga play.

---

### #5 — **WideBento**
**Karakter:** *Playful / Catchy Indie* — segar, ramah, dan sangat mudah mencuri perhatian komunitas *indie tech*, Product Hunt, Hacker News, dan `r/ultrawidemasterrace`.

- **Pelafalan & Makna:** `WAYD-ben-toh` (`/ˈwaɪd.ˈbɛn.toʊ/`). Gabungan *Wide* (monitor ultrawide) + *Bento* (kotak makan bento Jepang & tren tata letak UI *"Bento Grid"* — langsung menggambarkan 3 kompartemen rapi di mana video, obrolan, dan rekomendasi duduk manis di ruangnya masing-masing tanpa saling bertumpuk).
- **Hasil Cek Kolisi (CWS + GitHub):**
  - **Chrome Web Store:** ✅ **Bersih (0 kolisi).** (Hanya ada *Bento - New Tab Page*, berbeda nama & fungsi total).
  - **GitHub:** ✅ **Bersih (0 kolisi repo).**
  - **Web/Trademark:** ✅ **Bersih** — tidak ada brand software atau ekstensi terdaftar dengan nama ini.
- **Judul Chrome Web Store (40 / 75 karakter):**
  ```text
  WideBento — Ultrawide Layout for YouTube
  ```
- **Short Description CWS — English (127 / 132 karakter):**
  ```text
  Organize YouTube on ultrawide monitors into a neat 3-column bento: watch video, read comments or live chat, and browse Up Next.
  ```
- **GitHub Repo Slug:** `widebento` *(alternatif: `widebento-youtube`)*
- **Catatan Ikon & Identitas Visual:**
  - Gaya *playful bento box*: wadah squircle gelap lembut (`#1E1E24`) dengan 3 kompartemen membulat berjarak lega (*gap* jelas) memakai palet pastel-modern — mis. blok kiri utama biru-indigo lembut (`#6366F1`), kolom tengah *sky/mint* (`#38BDF8`), dan kolom kanan abu-hangat (`#CBD5E1`). Ramah, unik, dan jauh dari estetika logo merah YouTube.

---

### Daftar Periksa Kepatuhan Trademark Chrome Web Store (Untuk Nama Apa Pun yang Dipilih)
- ✅ **Jangan pernah** mengawali judul dengan kata `"YouTube ..."` atau `"Official ..."`.
- ✅ **Selalu gunakan** pola `<BrandName> — <Fungsi> for YouTube` (atau `<BrandName> for YouTube`).
- ✅ **Sertakan disclaimer non-afiliasi** di bagian bawah *Detailed Description* CWS dan `README.md`:
  > *Disclaimer: `<BrandName>` is an independent browser extension and is not affiliated with, endorsed by, or sponsored by YouTube or Google LLC. YouTube is a trademark of Google LLC, referenced solely to indicate compatibility.*
- ✅ **Bebas aset resmi YouTube:** Jangan gunakan segitiga tombol play merah, logo YouTube, atau palet merah-putih khas YouTube di ikon ekstensi, *promo tile*, maupun *marquee banner* (screenshot pemakaian nyata di halaman YouTube tetap diperbolehkan untuk mendemonstrasikan fungsi ekstensi).

---

## 4. Rekomendasi Bahasa Produk untuk Chrome Web Store & Popup (`_locales`)

### Temuan Ketidakselarasan Saat Ini di Kode
Saat ini terdapat ketidakselarasan bahasa antar komponen ekstensi:
- `extension/manifest.json` ditulis dalam **Bahasa Inggris**.
- `extension/popup/popup.html` (`<html lang="id">`) dan `extension/popup/popup.js` seluruhnya masih hardcoded dalam **Bahasa Indonesia** (`"Tata letak layar lebar"`, `"Tampilkan kolom rekomendasi"`, `"Aktif di tab ini"`, dst.).

Jika dikirim langsung ke CWS dalam kondisi seperti ini, **reviewer Chrome Web Store** (yang umumnya menguji dalam locale `en`) maupun pengguna global yang membaca listing berbahasa Inggris akan bingung saat mengklik ikon ekstensi dan mendapati UI popup berbahasa Indonesia.

### Strategi yang Direkomendasikan: English Primary + Native Chrome `_locales` (`en` & `id`)

1. **Bahasa Inggris sebagai Bahasa Utama (Default) di CWS & Ekstensi (`"default_locale": "en"`):**
   - Segmen pengguna monitor ultrawide 34" 21:9 & 49" 32:9 bersifat sangat global (Amerika Utara, Eropa, Asia Timur, komunitas `r/ultrawidemasterrace`, kreator & developer).
   - Listing berbahasa Inggris memaksimalkan pencarian organik global dan mempermudah proses review CWS tanpa hambatan bahasa.
2. **Aktifkan Internasionalisasi Bawaan Chrome (`_locales/en/messages.json` & `_locales/id/messages.json`):**
   - **Nol izin tambahan**, **nol library eksternal**, dan ukuran file sangat kecil (< 2 KB).
   - Chrome otomatis memilih bahasa sesuai setelan browser pengguna:
     - Reviewer CWS & pengguna internasional otomatis melihat **English**.
     - Pengguna Indonesia dengan Chrome berbahasa Indonesia otomatis melihat **Bahasa Indonesia** yang ramah dan awam seperti desain awal PRD.
   - Di `manifest.json`, gunakan `"default_locale": "en"`, `"name": "__MSG_extName__"`, dan `"description": "__MSG_extDescription__"`. Di `popup.html`/`popup.js`, panggil `chrome.i18n.getMessage(...)` untuk teks label dan status.
3. **Tambahkan Localized Store Listing di CWS Developer Dashboard:**
   - Isi halaman listing utama dalam **English (`en`)**, lalu tambahkan terjemahan **Indonesian (`id`)** di tab *Store Listing* CWS agar pengguna dari Indonesia tetap mendapatkan judul & deskripsi yang akrab saat menjelajahi Chrome Web Store.

### Contoh Pemetaan String Popup (`en` ↔ `id`) Siap Pakai

| Key (`messages.json`) | English (`en` — Default) | Bahasa Indonesia (`id`) |
|---|---|---|
| `toggleLayoutLabel` | Ultrawide 3-column layout | Tata letak layar lebar |
| `toggleLayoutHint` | Video, comments or live chat, and Up Next side by side | Video, komentar, dan video berikutnya berdampingan |
| `toggleContextLabel` | Show recommendations column | Tampilkan kolom rekomendasi |
| `toggleContextHint` | Up Next videos, playlists, and chapters on the right | Video berikutnya, playlist, dan bab video di kolom kanan |
| `statusActive` | Active on this tab | Aktif di tab ini |
| `statusViewport` | Window too narrow — widen your browser window | Jendela kurang lebar — perbesar jendela |
| `statusTheater` | Theater or fullscreen mode: native layout | Mode bioskop/layar penuh: tampilan asli |
| `statusDisabled` | Turned off | Dimatikan |
| `statusUnsupported` | Unsupported YouTube layout: using native view | Tampilan YouTube ini belum didukung: tampilan asli |
| `statusPending` | Loading video… | Memuat video… |
| `statusNone` | Open a YouTube video | Buka sebuah video YouTube |
| `footerNote` | Activates automatically on YouTube watch pages on ultrawide screens. | Berlaku otomatis di halaman video saat jendela browser selebar monitor ultrawide. |
