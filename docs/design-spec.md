# Design Spec — UltraWatch "Cockpit Layout"

> Versi 1.1 · Pemilik: UI/UX Designer · Input: `docs/PRD.md` (v1.2) · Pembaca utama: Engineer
> **Perubahan 1.1 (backlog iterasi 2):** chat = lebar komentar (720/800), deskripsi VOD di atas kolom 2, kartu "Open panel" saat chat ditutup, rumus kolom 2 dibatasi `W_sisa − ctx-min`, popup bahasa awam.
> Prinsip: **native-feel, compact, tenang.** Kita *menata ulang* elemen YouTube, bukan mendesain ulang.
> Selector di dokumen ini hanya **petunjuk peran** (`ytd-watch-flexy`, `#primary`, `#secondary`, `#below`, `ytd-watch-metadata`, `ytd-comments`, `ytd-live-chat-frame`, `#related`). Selector final ada di `docs/dom-map.md`.

---

## 0. Kritik terhadap PRD

Konsep 3 kolom (Stage → Conversation → Context) **dipertahankan**. Urutannya benar: lirikan yang paling sering (video ↔ komentar/chat) adalah jarak terpendek; rekomendasi (jarang dilihat) ada di pinggir kanan, sama seperti YouTube asli → muscle memory aman (penting untuk Pak Budi).

| # | Masalah nyata di monitor ultrawide | Usulan | Status |
|---|---|---|---|
| K1 | **Komentar di Context (§3.1) memakai infinite-load** → komentar terus bertambah dan rekomendasi di bawahnya **tidak pernah terjangkau**. Bug desain. | Komentar-di-Context menjadi **kotak berbatas tinggi** dengan scroll sendiri; rekomendasi tetap di bawahnya. | ✅ Diadopsi |
| K2 | "Kolom 2 disembunyikan jika tidak ada chat & komentar." Status "komentar nonaktif" baru diketahui **1–2 detik setelah load** (komentar lazy-load) → seluruh grid melompat, video bergeser. Juga beda layout antar video = tidak tenang. | Kolom 2 **selalu ada**; tampilkan *empty state* tenang ("Komentar dinonaktifkan"). | ✅ Diadopsi (ubah PRD §3.1) |
| K3 | Kolom 2 maks 760px → baris komentar ±100 karakter, terlalu panjang dibaca. | Komentar **dan chat** maks 720px (F7: 800px); teks komentar maks 75ch. Chat YouTube inline (nama+pesan satu baris), lebar sama menghapus geser grid antar mode. | ✅ Diadopsi (diubah iterasi 2) |
| K4 | Tinggi blok meta tidak stabil (judul 1 vs 2 baris, baris hashtag di atas judul, merch shelf/info panel di `#below`) → tinggi video berubah per video = player "bernafas" saat navigasi SPA. | Tinggi meta **dicadangkan tetap 116px**. Baris hashtag (super-title) disembunyikan (hashtag tetap ada di deskripsi). Shelf tambahan pindah ke Context. Judul 1 baris → sisa 28px jadi ruang kosong di bawah, bukan video yang membesar. | ✅ Diadopsi |
| K5 | Di 2560×950 stage hanya ±1326px → baris channel + 6 tombol aksi berlabel nyaris tidak muat, YouTube akan membungkus ke 2 baris dan merusak tinggi meta. | Baris meta **nowrap**; container query: stage < 1200px → tombol sekunder **ikon saja**. | ✅ Diadopsi |
| K6 | Ergonomi: video di kiri → pusat video ±720px kiri dari tengah layar (±13° di 34"). Sedikit menoleh selama berjam-jam. | Tidak mengubah urutan (muscle memory > 13°). Sisa lebar dibagi rata kiri-kanan (grid di tengah) sehingga stage tidak menempel ke tepi. Opsi "video di tengah" → Later. | ⚠️ Mitigasi saja |
| K7 | 5120×1340 (32:9): kolom samping mentok di maks → ruang kosong ±860px per sisi. | Sesuai PRD: grid di tengah. Di tema gelap terasa seperti mode theater, tenang. Grid rekomendasi 2 kolom → Later. | ✅ Sesuai PRD |
| K8 | Deskripsi pindah jauh dari judul (kiri → kanan) — Pak Budi bisa mencari deskripsi di bawah judul. | Mode komentar: kartu deskripsi native di **atas kolom 2** (bersebelahan dengan video, urutan baca native). Mode chat: paling atas kolom 3. | ✅ Diubah iterasi 2 |
| K9 | Fade/shadow scroll dengan warna hardcode rusak di tema terang/gelap. | Fade pakai **mask** (tidak bergantung warna); garis pakai `--yt-spec-10-percent-layer`. | ✅ Diadopsi |
| K10 | Kondisi aktif (lebar ≥2300, rasio ≥2, bukan theater/fullscreen) bisa dievaluasi **murni oleh CSS** → tidak ada kedip saat resize. | Gate CSS: `@media (min-width: 2300px) and (min-aspect-ratio: 2/1)` + atribut `[theater]`/`[fullscreen]` milik YouTube. JS memakai string `matchMedia` yang sama. | ✅ Diadopsi (hint implementasi) |
| K11 | Celah PRD: user menekan "Sembunyikan chat" → kolom 2 nyaris kosong. Dan F7 + chat replay → komentar tidak punya tempat. | Kartu native `#teaser-carousel` ('Live chat · Open panel') dipindah ke atas kolom 2; sisa kolom kosong. (`#show-hide-button` tidak lagi dirender YouTube.) F7 + chat: komentar tidak ditampilkan (user memilih mode minimal). Auto-swap → Later. | ⚠️ Didokumentasikan |

---

## 1. Grid

### 1.1 Token (didefinisikan pada host grid, mis. `ytd-watch-flexy`, agar diwarisi player)

```css
--uw-mast:      var(--ytd-masthead-height, 56px);   /* tinggi masthead */
--uw-pad-x:     24px;                               /* padding kiri/kanan */
--uw-pad-y:     16px;                               /* jarak ke masthead & ke bawah layar */
--uw-gap:       clamp(16px, 0.7vw, 24px);           /* 2560→17.9 · 2752→19.3 · ≥3430→24 */
--uw-meta-h:    116px;                              /* lihat §2.2 */
--uw-conv-min:  400px;  --uw-conv-max: 720px;       /* semua mode (komentar & chat) */
--uw-ctx-min:   360px;  --uw-ctx-max:  560px;
```

### 1.2 Rumus (CSS-only, tanpa JS)

```css
--uw-col-h:   calc(100dvh - var(--uw-mast) - 2 * var(--uw-pad-y));        /* tinggi semua kolom */
--uw-inner-w: calc(100vw - 2 * var(--uw-pad-x) - 2 * var(--uw-gap));      /* lebar untuk 3 kolom */
--uw-stage-w: min(
  calc((var(--uw-col-h) - var(--uw-meta-h)) * 16 / 9),                   /* ideal: ditentukan TINGGI */
  calc(var(--uw-inner-w) - var(--uw-conv-min) - var(--uw-ctx-min))        /* video mengecil jika sempit */
);
--uw-rest:    calc(var(--uw-inner-w) - var(--uw-stage-w));
--uw-conv-w:  clamp(var(--uw-conv-min), var(--uw-rest) * 0.55, min(var(--uw-conv-max), var(--uw-rest) - var(--uw-ctx-min)));
--uw-ctx-w:   clamp(var(--uw-ctx-min), var(--uw-rest) - var(--uw-conv-w), var(--uw-ctx-max));

display: grid;
grid-template-columns: var(--uw-stage-w) var(--uw-conv-w) var(--uw-ctx-w);
grid-template-rows: var(--uw-col-h);
column-gap: var(--uw-gap);
justify-content: center;          /* sisa lebar (layar sangat lebar) dibagi rata kiri-kanan */
padding: var(--uw-pad-y) var(--uw-pad-x);
block-size: calc(100dvh - var(--uw-mast));
```

- Dokumen **tidak scroll** (overflow halaman dikunci hanya saat Cockpit aktif).
- `100vw` aman karena saat Cockpit aktif dokumen tidak punya scrollbar.
- **Jangan** pakai `container-type` pada host grid / kolom: containment membuat konteks containing-block baru untuk elemen `fixed` milik YouTube (risiko overlay player/menu). Container query hanya dipakai di blok meta (§2.3).
- Lebar video selalu ⇒ tinggi `stage-w × 9/16` (rasio 16:9 terkunci). Jika video mengecil karena lebar, sisa tinggi muncul di **bawah** blok meta (stage tetap rata atas).

### 1.3 Kolom Context disembunyikan (F7)

```css
--uw-inner-w: calc(100vw - 2 * var(--uw-pad-x) - var(--uw-gap));         /* 1 gap */
--uw-stage-w: min(ideal, calc(var(--uw-inner-w) - var(--uw-conv-min)));
--uw-conv-w:  clamp(var(--uw-conv-min), var(--uw-rest), 800px);          /* semua mode */
grid-template-columns: var(--uw-stage-w) var(--uw-conv-w);
```
Deskripsi (kartu collapsed) pindah ke **atas kolom 2**, di atas header komentar (ikut scroll; header sortir tetap sticky setelahnya). Di mode chat, deskripsi tidak ditampilkan di kolom 2 (chat butuh tinggi penuh) — deskripsi tersembunyi; komentar juga tidak tampil (K11). Hasil: "focus mode" — stage + percakapan di tengah layar.

---

## 2. Kolom 1 — Stage (tidak pernah scroll)

### 2.1 Struktur vertikal

| Bagian | Tinggi | Catatan |
|---|---|---|
| Player | `stage-w × 9/16` | Radius 12px native (mode default YouTube sudah membulatkan player; pertahankan). Player tetap native 100%. |
| Jarak player → judul | 12px | |
| Judul | 2 × 28px = 56px (dicadangkan) | Font native (20px/28px, 700). `line-clamp: 2`, ellipsis. |
| Jarak judul → baris channel | 8px | |
| Baris channel + aksi | 40px | Satu baris, tidak boleh wrap. |
| **Total `--uw-meta-h`** | **116px** | Dicadangkan tetap; `overflow: clip` pada blok meta. |

### 2.2 Isi blok meta (`ytd-watch-metadata`)
- **Disembunyikan di Stage:** baris hashtag/super-title di atas judul; deskripsi (`#description`, pindah ke Context); shelf apa pun di `#below` selain meta (merch, tiket, donasi, info panel, produk) → pindah ke Context di bawah deskripsi, atau disembunyikan bila tidak aman dipindah. **Stage tidak boleh bertambah tinggi oleh apa pun.**
- **Baris channel (kiri):** avatar 40px · nama channel (ellipsis, `max-inline-size: 280px`) + jumlah subscriber 12px secondary · tombol Join (jika ada) · Subscribe. Jarak antar elemen 12px (native).
- **Baris aksi (kanan, `margin-inline-start: auto`):** Like|Dislike (segmented, label jumlah tetap) · Share · Download · Clip/Thanks · Save · ⋯. Tinggi tombol 36px native, gap 8px. Kelebihan tombol tetap masuk menu ⋯ oleh logika native YouTube.

### 2.3 Kompaksi berbasis container query
Blok meta diberi `container: uw-meta / inline-size` (aman: isi menu/tooltip di-render di `ytd-popup-container`).

| Kondisi | Hasil |
|---|---|
| `@container uw-meta (width < 1200px)` | Share, Download, Clip, Thanks, Save → **ikon saja** (label teks disembunyikan, `aria-label` native tetap ada). Like tetap tampil angka. |
| `@container uw-meta (width < 900px)` | Nama channel `max-inline-size: 180px`; jumlah subscriber disembunyikan. (Hanya terjadi tepat di ambang 2300px.) |

### 2.4 Judul panjang
Clamp 2 baris + ellipsis. Judul lengkap tersedia lewat tooltip (`title` attribute; Engineer mengisi dari teks judul jika belum ada — opsional, 1 baris JS).

---

## 3. Kolom 2 — Conversation

Kolom = scroller vertikal: `overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; padding-inline-end: 4px;` (lihat §5 untuk scrollbar & fade).

### 3.1 Mode Komentar
- **Header sticky** (`position: sticky; top: 0`): baris "1.234 komentar" + tombol "Urutkan". Tinggi 48px, latar `--yt-spec-base-background`. Saat konten di bawahnya ter-scroll → muncul garis 1px `--yt-spec-10-percent-layer` di bawah header (pakai `@container scroll-state(stuck: top)`; tanpa dukungan → garis tidak muncul, tetap rapi). Hitungan komentar: 16px/22px, 700 (native 20px → dikompakkan).
- **Kotak "Tambahkan komentar…"** tidak sticky (ikut scroll hilang). Avatar 32px, margin bawah 12px.
- Kolom diberi `scroll-padding-top: 48px` agar fokus keyboard / anchor tidak tertutup header.

**Kepadatan komentar (tetap tipografi native, hanya spasi dipadatkan):**

| Elemen | Native | Cockpit |
|---|---|---|
| Avatar thread | 40px | **32px** |
| Jarak avatar → isi | 16px | **12px** |
| Nama @handle | 13px/18px, 500 | sama |
| Waktu | 12px/18px secondary | sama |
| Isi komentar | 14px/20px | sama; **`max-inline-size: 75ch`** |
| Baris aksi (like/reply) | 32px | sama (target klik dijaga) |
| Jarak antar thread | 16px | **12px** |
| Avatar balasan | 24px | sama |
| "Baca selengkapnya" (clamp 4 baris) | native | sama |

Estimasi: komentar 1 baris ≈ 88px, 3 baris ≈ 128px → 2560×950 menampilkan ±6–8 komentar (A1 ≥4 ✓).

### 3.2 Mode Live chat (live, premiere, chat replay)
- `ytd-live-chat-frame` mengisi **100% tinggi kolom** (`block-size: 100%`, override min/max-height native). Radius 12px, border 1px `--yt-spec-10-percent-layer`, `overflow: hidden`.
- Tidak ada header sticky/fade tambahan dari kita — iframe chat mengatur scroll & header-nya sendiri (Top chat / Live chat, pesan tersemat, poll: native).
- Tombol ✕ native di header chat menutup chat (lihat K11).
- A3: tinggi chat = viewport − masthead − 32px → 97% (3440×1300), 96% (2560×950) ✓.

### 3.3 Empty & loading state
| Kondisi | Tampilan |
|---|---|
| Komentar sedang dimuat | Spinner native di atas kolom (jarak atas 24px). Tidak ada skeleton buatan. |
| Komentar dinonaktifkan | Pesan native ("Komentar dinonaktifkan…") dalam kartu: latar `--yt-spec-badge-chip-background`, radius 12px, padding 16px, teks `--yt-spec-text-secondary` 14px, rata tengah. Sisa kolom kosong (latar dasar). |
| Chat disembunyikan user | Kartu native `#teaser-carousel` ('Live chat · Open panel') dipindah ke atas kolom 2; sisa kolom kosong. (`#show-hide-button` tidak lagi dirender YouTube.) |

---

## 4. Kolom 3 — Context

Scroller vertikal seperti kolom 2. Urutan dari atas, jarak antar blok **12px**:

1. **Slot iklan native** di `#secondary` (jika ada) — tidak disembunyikan (non-goal), `max-inline-size: 100%`.
2. **Kartu deskripsi — hanya mode chat** (mode komentar: di atas kolom 2, lihat K8) — pakai expander native (`ytd-text-inline-expander`): baris "views · tanggal" + ±2 baris teks + "…selengkapnya". Latar `--yt-spec-badge-chip-background`, radius 12px, padding 12px (native). Expand/collapse = **native** ("…selengkapnya" / "Lebih sedikit"); kartu memanjang ke bawah, hanya isi kolom 3 yang bergeser. Tinggi collapsed ±104–120px.
3. **Shelf tambahan dari `#below`** (merch/info panel), jika ada.
4. **Playlist panel** (jika di playlist) — kotak berbatas: `max-block-size: clamp(240px, 40%, 480px)`, scroll internal, header playlist native tetap di atas kotak, item aktif terlihat (native). Border 1px `--yt-spec-10-percent-layer`, radius 12px.
5. **Engagement panel** (chapters, transcript, "Ask", dll.) — kotak berbatas: `max-block-size: clamp(320px, 60%, 720px)`, header native + tombol ✕ tetap. **Saat panel dibuka**, kolom 3 di-scroll agar panel terlihat (`scrollIntoView({block: 'nearest'})`, `behavior: smooth` kecuali `prefers-reduced-motion`). Hanya satu panel terbuka (perilaku native).
6. **Komentar-di-Context** (hanya bila kolom 2 berisi chat) — kotak berbatas: `max-block-size: clamp(320px, 50%, 640px)`, scroll internal, header komentar sticky di dalam kotak, kepadatan sama dengan §3.1. Border + radius seperti panel. (K1)
7. **Chip filter** rekomendasi ("Semua / Dari … / Terkait") — native, satu baris scroll horizontal.
8. **Rekomendasi "Up next"** — daftar compact native, infinite-load di dalam kolom:
   - Thumbnail **168×94px** (native), radius 8px, jarak thumbnail→teks 8px.
   - Judul 14px/20px, 500, **clamp 2 baris**. Channel & meta 12px/18px secondary.
   - Jarak antar item 8px → tinggi item ≈ 102px → ±6 item terlihat di 2560×950 tanpa playlist (A1 ✓).

Persentase `max-block-size` di atas relatif ke tinggi kolom (kolom punya tinggi pasti).

---

## 5. Column chrome

- **Pemisah kolom:** hanya whitespace (`--uw-gap`), **tanpa** border/kartu besar — sama seperti YouTube asli. Kotak berbatas (chat, playlist, panel, komentar-di-Context) memakai bahasa native: border 1px `--yt-spec-10-percent-layer`, radius **12px**.
- **Warna:** hanya variabel YouTube: `--yt-spec-base-background`, `--yt-spec-text-primary`, `--yt-spec-text-secondary`, `--yt-spec-text-disabled`, `--yt-spec-10-percent-layer`, `--yt-spec-badge-chip-background`. Nol warna hardcode (F8).
- **Scrollbar** (kolom 2, kolom 3, kotak berbatas):
  ```css
  scrollbar-width: thin;
  scrollbar-color: var(--yt-spec-text-disabled) transparent;   /* thumb ≥3:1 di gelap & terang */
  scrollbar-gutter: stable;                                     /* tidak ada lompatan lebar */
  ```
  Chrome ≥121 mengabaikan `::-webkit-scrollbar` global YouTube bila properti standar ini di-set → tidak perlu fallback webkit (ekstensi khusus Chrome).
- **Fade petunjuk scroll** (mask, tidak bergantung tema; scroll-driven animation, Chrome ≥115):
  - Kolom 3: fade atas & bawah **24px**, hanya muncul bila memang ada konten ke arah itu (`animation-timeline: scroll(self block)`, `@property --fade-start/--fade-end` terdaftar sebagai `<length>`).
  - Kolom 2 (komentar): fade **bawah saja** (fade atas akan memudarkan header sticky; atas diganti garis "stuck" §3.1).
  - Kolom 2 (chat) dan kotak berbatas: tanpa fade.
  - Tanpa dukungan → tidak ada fade; scrollbar tetap jadi petunjuk utama.
- **Stacking:** kolom tidak boleh diberi `z-index` di atas masthead/popup YouTube. Mask membuat stacking context lokal — aman karena menu/dialog YouTube di-render di luar kolom.

---

## 6. Transisi (tenang, tanpa kedip)

| Peristiwa | Perilaku visual |
|---|---|
| Load langsung `/watch` di layar lebar | Gate atribut di `<html>` dipasang sedini mungkin (sebelum paint pertama bila bisa). Layout **tidak dianimasikan**. Hanya isi kolom 2 & 3 boleh fade-in opacity 0→1, **150ms ease-out**, sekali saat masuk pertama. |
| Resize melewati ambang (2300px / rasio 2) | Ganti layout **instan**, tanpa animasi (animasi saat resize = jank player). Gate via media query CSS (K10). Setelah layout berubah, player di-trigger resize **sekali**. |
| Resize di dalam mode Cockpit | Grid mengalir langsung dari rumus (tanpa transisi). |
| Masuk/keluar Theater / Fullscreen | Native YouTube. Cockpit mati/hidup instan mengikuti atribut `[theater]`/`[fullscreen]`; player resize sekali. |
| Navigasi SPA antar video | Kolom tetap terpasang (tidak ada fade ulang). Saat video ID berganti: **scroll kolom 2 & 3 kembali ke atas**, deskripsi kembali collapsed (native). Lebar kolom sama di semua mode; tidak ada geser grid saat komentar ↔ chat. |
| Keluar `/watch` (home, search) / Miniplayer | Native seketika; tidak ada sisa style (gate juga memeriksa `ytd-watch-flexy` tidak `[hidden]`). |
| Toggle OFF/ON dari popup | Instan, tanpa animasi, tanpa reload (A7). |
| `prefers-reduced-motion: reduce` | Semua fade/smooth-scroll dimatikan. |

---

## 7. Popup UI

- Lebar **300px**, padding 16px, font `Roboto, Arial, sans-serif` (seperti YouTube), `color-scheme: light dark`.
- Popup berada di luar halaman YouTube → tidak ada `--yt-spec-*`. Token sendiri yang **meniru palet YouTube** via `light-dark()` (satu-satunya tempat warna literal):
  `--bg: light-dark(#fff, #282828)` · `--text: light-dark(#0f0f0f, #f1f1f1)` · `--text-2: light-dark(#606060, #aaa)` · `--line: light-dark(rgb(0 0 0 / .1), rgb(255 255 255 / .1))` · `--accent: light-dark(#065fd4, #3ea6ff)`.

```
┌──────────────────────────────────────┐
│ ▣ UltraWatch                         │  16px/24px, 500 · ikon 20px
├──────────────────────────────────────┤  garis 1px --line
│ Tata letak layar lebar        ━━━●   │  14px/20px --text
│ Video, komentar, dan video           │  12px/16px --text-2
│ berikutnya berdampingan              │
│ Tampilkan kolom rekomendasi   ━━━●   │
│ Video berikutnya, playlist, dan bab  │
│ video di kolom kanan                 │
│ Aktif di tab ini                     │  status (S2) 12px/16px --text-2
├──────────────────────────────────────┤
│ Berlaku otomatis di halaman video    │  12px/16px --text-2
│ saat jendela browser selebar monitor │
│ ultrawide.                           │
└──────────────────────────────────────┘
```
- Status (S2): "Aktif di tab ini" · "Jendela kurang lebar — perbesar jendela" · "Mode bioskop/layar penuh: tampilan asli" · "Buka sebuah video YouTube" (juga bila tab bukan YouTube) · "Dimatikan". Tanpa izin baru.
- Tiap baris adalah `<label>` penuh (tinggi min 48px, seluruh baris bisa diklik).
- Switch: `<input type="checkbox" role="switch">` dengan `appearance: none` (atribut `switch` belum didukung Chrome; tidak perlu polyfill). Gaya YouTube: track 36×14px radius 7px; thumb lingkaran 20px dengan bayangan halus. OFF: track `light-dark(rgb(0 0 0 / .26), rgb(255 255 255 / .3))`, thumb `light-dark(#fff, #bdbdbd)`. ON: thumb `--accent`, track `color-mix(in srgb, var(--accent) 45%, transparent)`. Geser thumb 120ms (0ms jika reduced-motion). `:focus-visible` outline 2px `--accent`, offset 2px.
- Saat **Tata letak layar lebar = OFF**, baris "Tampilkan kolom rekomendasi" tampil `disabled` (opacity .5), nilainya tetap tersimpan.

---

## 8. Contoh dimensi terhitung

Masthead 56px, pad-y 16px, meta 116px. Tinggi kolom = viewport_h − 88. Angka dibulatkan.

| Viewport (CSS px) | Gap | Tinggi kolom | Video (W×H) | Komentar: Conv / Ctx | Sisa per sisi | Chat: Conv / Ctx | Sisa per sisi |
|---|---|---|---|---|---|---|---|
| **3440×1300** | 24 | 1212 | 1948×1096 | 720 / 560 | 58 | 720 / 560 | 58 |
| **2752×1040** (125%) | 19.3 | 952 | 1486×836 | 649 / 531 | 0 | 649 / 531 | 0 |
| **2560×950** | 17.9 | 862 | 1326×746 | 633 / 518 | 0 | 633 / 518 | 0 |
| **5120×1340** | 24 | 1252 | 2020×1136 | 720 / 560 | 862 | 720 / 560 | 862 |
| 2300×1150 (ambang) | 16.1 | 1062 | **1460×821** (mengecil) | 400 / 360 | 0 | 400 / 360 | 0 |

- "Sisa per sisi" = ruang ekstra di luar `--uw-pad-x` akibat `justify-content: center`.
- Baris ambang: video dibatasi lebar → ada ruang kosong 125px di bawah blok meta (diterima; hanya terjadi di jendela sempit).
- F7 (Context mati) di 3440×1300: video 1948×1096, komentar dan chat 800 (sisa 310/sisi).
- Kolom "Chat" = kolom "Komentar" sejak iterasi 2 (satu set lebar untuk semua mode). Rumus kolom 2 dibatasi `W_sisa − ctx-min` sehingga di ambang (2300–2450px) grid tetap di dalam padding 24px.
- Stage < 1200px tidak terjadi di 4 viewport utama; kompaksi ikon §2.3 hanya aktif di jendela sangat dekat ambang. Pada 2560 (1326px) label tetap tampil, kelebihan tombol masuk ⋯ secara native.

---

## 9. Wireframe

### 9.1 Video biasa — 3440×1300

```
┌─────────────────────────────────── masthead YouTube 56px (native) ───────────────────────────────────┐
│ 58+24 │◄──────────── STAGE 1948 ────────────►│24│◄─ CONVERSATION 720 ─►│24│◄── CONTEXT 560 ──►│ 58+24 │
│       │╭────────────────────────────────────╮│  │ 1.234 komentar  ⇅Urut│  │╭─────────────────╮│       │
│       ││                                    ││  │─────── sticky ───────│  ││1,2 jt · 2 hr lalu││       │
│       ││                                    ││  │ ◯ Tambahkan komentar…│  ││Teks deskripsi 2  ││       │
│       ││                                    ││  │                      │  ││baris…selengkapnya││       │
│       ││        PLAYER 16:9 · 1948×1096     ││  │ ◯ @raka · 3 jam      │  │╰─────────────────╯│       │
│       ││          (native, radius 12)       ││  │   Menit 12:30 itu …  │  │ Semua  Dari…  Terkait │   │
│       ││                                    ││  │   👍 24  👎  Balas    │  │ ▭▭▭▭ Judul video    │       │
│       ││                                    ││  │   ▾ 5 balasan        │  │ ▭▭▭▭ 2 baris maks…  │       │
│       ││                                    ││  │ ◯ @nadia · 1 jam     │  │ ▭▭▭▭ Judul video    │       │
│       ││                                    ││  │   …                  │  │ ▭▭▭▭ …              │       │
│       │╰────────────────────────────────────╯│  │ ◯ …                  │  │ ▭▭▭▭ …              │       │
│       │ Judul video (maks 2 baris, 20/28)    │  │ ◯ …          (scroll)│  │ ▭▭▭▭ …     (scroll) │       │
│       │ ◯ Channel · 1,2 jt  [Subscribe]   👍12K|👎 Share Download Save ⋯ │  ▭▭▭▭ …              │       │
│       │                                      │  │░░░░░ fade bawah ░░░░░│  │░░░░ fade bawah ░░░░│       │
└──────────────────────────────── 16px ─ tidak ada scroll halaman ────────────────────────────────────────┘
```

> Iterasi 2 (K8): pada video biasa kartu deskripsi kini berada **di atas kolom 2** (di atas "1.234 komentar"), bukan di kolom 3; kolom 3 diawali chip/rekomendasi.

### 9.2 Livestream / chat replay — 3440×1300

```
┌─────────────────────────────────── masthead YouTube 56px (native) ───────────────────────────────────┐
│ 58+24 │◄─────────── STAGE 1948 ───────────►│24│◄─ LIVE CHAT 720 ─►│24│◄── CONTEXT 560 ──►│ 58+24 │
│        │╭──────────────────────────────────╮│  │╭─────────────────╮│  │╭─ deskripsi ─────╮│        │
│        ││                                  ││  ││ Top chat ▾    ⋮ ││  ││Live · 12rb nonton││        │
│        ││                                  ││  ││ 📌 pesan pinned  ││  │╰─────────────────╯│        │
│        ││      PLAYER 16:9 · 1948×1096     ││  ││ nadia: wkwk     ││  │╭─ komentar (replay)╮       │
│        ││                                  ││  ││ budi: mantap    ││  ││ 820 komentar ⇅  ││        │
│        ││                                  ││  ││ …  (iframe chat ││  ││ ◯ …   kotak ≤50%││        │
│        ││                                  ││  ││  native, tinggi ││  ││ ◯ …  scroll sdr ││        │
│        │╰──────────────────────────────────╯│  ││  penuh kolom)   ││  │╰─────────────────╯│        │
│        │ Judul live (maks 2 baris)          │  ││ [Kirim pesan…]  ││  │ ▭▭▭▭ rekomendasi …│        │
│        │ ◯ Channel  [Subscribe]   👍|👎 Share Save ⋯ │ Sembunyikan chat ││  │ ▭▭▭▭ …   (scroll) │        │
│        │                                    │  │╰─────────────────╯│  │                    │        │
└──────────────────────────────────────── tinggi chat = 97% (viewport − masthead) ─────────────────────────┘
```
Untuk **live** (bukan replay) kotak komentar biasanya tidak ada → rekomendasi langsung di bawah deskripsi.

---

## 10. Edge case → hasil visual yang dimaksud

| Kasus | Hasil visual |
|---|---|
| **Iklan in-stream / overlay** | 100% native di dalam player. Ukuran stage tidak berubah. Iklan companion/slot di `#secondary` tampil paling atas kolom 3. |
| **Premiere (waiting room)** | Player menampilkan hitung mundur native; chat ada → kolom 2 = chat. Setelah selesai menjadi chat replay → aturan §3.2 + komentar-di-Context. |
| **Live terjadwal tanpa chat** | Kolom 2 = komentar (atau empty state bila nonaktif). |
| **Members-only (bukan member)** | Player menampilkan pesan "Join" native. Meta normal. Kolom 2 menampilkan apa pun yang dirender native, atau empty state. Rekomendasi normal. |
| **Chapters dibuka** | Engagement panel berbatas di kolom 3 di bawah kartu deskripsi; kolom 3 auto-scroll ke panel. Video & komentar tidak bergeser. |
| **Transcript dibuka** | Sama seperti chapters; auto-scroll segmen aktif = native di dalam panel. |
| **Playlist** | Kotak playlist berbatas di bawah deskripsi, item aktif terlihat; rekomendasi di bawahnya. |
| **Komentar dinonaktifkan** | Kolom 2 tetap ada dengan kartu empty state (§3.3). Grid tidak melompat (K2). |
| **Chat disembunyikan user** | Kartu native `#teaser-carousel` ('Live chat · Open panel') dipindah ke atas kolom 2; sisa kolom kosong. (`#show-hide-button` tidak lagi dirender YouTube.) |
| **Judul sangat panjang** | 2 baris + ellipsis; tooltip judul penuh. Tinggi stage tidak berubah. |
| **Judul 1 baris** | Sisa 28px kosong di bawah baris channel. Video tidak membesar. |
| **Nama channel panjang / banyak tombol** | Nama ellipsis; tombol berlebih ke ⋯ (native) / ikon saja (§2.3). Tidak pernah wrap. |
| **Merch / tiket / info panel / donasi di `#below`** | Dipindah ke kolom 3 di bawah deskripsi; jika gagal → disembunyikan. Stage tetap 116px meta. |
| **Video tanpa deskripsi** | Kartu hanya berisi "views · tanggal". |
| **Video vertikal / 4:3 / 21:9 di /watch** | Kotak player tetap 16:9; pillarbox/letterbox native (sama seperti YouTube; theater untuk yang ingin lain). |
| **Video tidak tersedia / error / umur terbatas** | Player menampilkan pesan native; blok meta tetap dicadangkan (boleh kosong); kolom lain apa adanya. |
| **Tidak ada rekomendasi** | Kolom 3 hanya berisi kartu deskripsi (+ panel). Tidak ada placeholder. |
| **Tema berganti saat menonton** | Semua mengikuti `--yt-spec-*` secara live; fade berbasis mask tidak terpengaruh. |
| **URL `/shorts/…`** | Tidak tersentuh sama sekali. Gate hanya `/watch` (+ `ytd-watch-flexy` tidak `[hidden]`). |
| **Theater / Fullscreen / Miniplayer** | Native; keluar dari mode → Cockpit kembali (A6). |
| **Jendela < 2300px atau rasio < 2 (mis. snap setengah layar, 1080p, 4K 16:9)** | Tidak ada perubahan apa pun (A8). |

---

## 11. Later / bukan MVP
- Auto-swap komentar ke kolom 2 saat user menyembunyikan chat.
- Opsi "video di tengah" (Context | Stage | Conversation) untuk ergonomi leher di 34"+ (K6).
- Grid rekomendasi 2 kolom pada layar 32:9 (manfaatkan ruang kosong K7).
- Baris status di popup: "Layar ini 3440×1300 — Cockpit aktif/tidak aktif" (membantu user non-teknis memahami kenapa tidak berubah).
- Styling kepadatan di dalam iframe live chat (butuh content script `all_frames`).
- Shortcut keyboard untuk toggle kolom Context.

## 12. Ringkasan perubahan PRD yang direkomendasikan
1. §3.1 — Komentar-di-Context = **kotak berbatas tinggi** (bukan aliran infinite) agar rekomendasi terjangkau.
2. §3.1 — Kolom 2 **tidak disembunyikan** saat komentar nonaktif; tampilkan empty state.
3. §3.2 — Kolom 2 maks **720px (komentar) / 560px (chat)**, bukan 760px; F7: 800 / 640.
4. §3.2 — Tinggi blok meta **tetap 116px** (hashtag super-title disembunyikan, shelf `#below` pindah ke Context).
5. §3.3 — Gate kondisi aktif diekspresikan sebagai media query CSS (JS memakai string `matchMedia` yang sama).
