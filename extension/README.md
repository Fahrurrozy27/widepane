# WidePane — Tata Letak Ultrawide untuk YouTube (v1.2)

Ekstensi Chrome (Manifest V3) yang mengubah halaman video YouTube (`/watch` dan tautan `/live/…`) serta **YouTube Shorts (`/shorts/…`)** menjadi **tata letak layar lebar 3 kolom** di monitor ultrawide. Mendukung **dwibahasa otomatis (English default & Bahasa Indonesia)** lewat `_locales/en` dan `_locales/id` sesuai bahasa browser Chrome Anda.

Repositori GitHub: [github.com/Fahrurrozy27/widepane](https://github.com/Fahrurrozy27/widepane)

### Halaman Tonton (`/watch` & `/live/…`)

| Kolom | Isi |
|---|---|
| 1 · Video | Video (16:9, ukurannya mengikuti tinggi layar), judul (maks 2 baris), baris channel + tombol aksi. Tidak pernah scroll. |
| 2 · Percakapan | **Live chat** bila ada (live, premiere, chat replay); kalau tidak ada → **kartu deskripsi + komentar** (urutan sama seperti YouTube asli: video → deskripsi → komentar). Scroll sendiri; header "N komentar · Urutkan" tetap terlihat. Kalau chat ditutup, kartu "Live chat · Open panel" muncul di atas kolom untuk membukanya lagi. |
| 3 · Rekomendasi | (mode chat: deskripsi) → produk/merch & panel info → playlist / panel bab & transkrip → komentar (khusus replay yang punya chat) → rekomendasi. Scroll sendiri. |

Halaman tidak lagi di-scroll; video selalu terlihat sambil membaca komentar atau chat. Lebar kolom sama untuk video biasa dan live (kolom 2 maks 720px, 800px bila kolom rekomendasi disembunyikan), jadi tata letak tidak bergeser saat pindah video.

### Halaman Shorts (`/shorts/…`) — Baru di v1.2

| Kolom | Isi |
|---|---|
| Kiri · Info & Antrean | Kartu info kreator + tombol Subscribe, judul & deskripsi lengkap (scroll sendiri, tautan & tagar dapat diklik), serta strip **"Riwayat & berikutnya"** (*Up next & history*) lengkap dengan petunjuk pintasan keyboard untuk melompat ke Shorts yang baru ditonton atau berikutnya. |
| Tengah · Video Shorts | Video potret berada di tengah secara bersih dengan dukungan otomatis rasio **9:16** dan **3:4**, tanpa overlay teks di atas video sehingga subtitle tetap terbaca utuh. |
| Kanan · Komentar | Panel komentar terbuka otomatis berdampingan dan ikut diperbarui saat berpindah Shorts. Bila ditutup manual (`✕`), pilihan diingat sepanjang sesi Shorts dengan tombol **"Tampilkan komentar"** untuk membuka kembali (serta pesan rapi bila komentar dimatikan). |

## Cara install (Load unpacked)

1. Buka `chrome://extensions` di Chrome (Chrome 123+).
2. Aktifkan **Developer mode** (pojok kanan atas).
3. Klik **Load unpacked** lalu pilih folder `extension/` ini (folder yang berisi `manifest.json`).
4. (Opsional) Pin ikon **WidePane** di toolbar agar popup mudah dibuka.
5. Muat ulang tab YouTube yang sudah terbuka sebelumnya.

Izin yang diminta hanya `storage` (untuk menyimpan 3 pengaturan: `enabled`, `showContext`, `enableShorts`). Ekstensi hanya berjalan di `https://www.youtube.com/*`, tidak mengirim data ke mana pun, dan tidak memuat kode dari luar. Metadata Shorts yang baru ditonton pada strip riwayat hanya tersimpan sementara di memori tab dan langsung hilang saat tab ditutup.

## Cara pakai

- Buka video YouTube (`/watch`, `/live/…`) atau Shorts (`/shorts/…`) di jendela browser yang **selebar monitor ultrawide** (lebar jendela ≥ 2300px dan rasio ≥ 2:1, mis. 3440×1440, 2560×1080, 5120×1440, atau 3440 dengan scaling Windows 125%). Tata letak aktif otomatis.
- Klik ikon **WidePane** untuk membuka popup (otomatis berbahasa Inggris atau Bahasa Indonesia mengikuti bahasa Chrome):
  - **Tata letak layar lebar** (*Ultrawide layout*) — menyalakan/mematikan tata letak layar lebar secara keseluruhan. Berlaku seketika tanpa reload.
  - **Tampilkan kolom rekomendasi** (*Show recommendations column*) — khusus halaman tonton; kalau dimatikan, kolom kanan hilang dan kolom percakapan melebar sampai 800px ("mode fokus").
  - **Tata letak Shorts lebar** (*Shorts wide layout*) — menyalakan/mematikan tata letak 3 kolom khusus halaman Shorts secara independen tanpa memengaruhi halaman tonton.
  - Baris status menjelaskan keadaan tab yang sedang dibuka: "Aktif di tab ini", "Jendela kurang lebar — perbesar jendela", "Mode bioskop/layar penuh: tampilan asli", "Buka video atau Shorts di YouTube", "Tata letak Shorts lebar dimatikan", atau "Dimatikan".
- Pengaturan disimpan di `chrome.storage.sync` (ikut akun Chrome).
- Mode **Theater** (`t`), **Fullscreen** (`f`) dan **Miniplayer** (`i`) tetap memakai tampilan asli YouTube. Keluar dari mode itu → tata letak layar lebar kembali otomatis.

## Kapan tata letak TIDAK aktif (disengaja)

- Bukan halaman video (`/watch`, `/live/<id>`) atau Shorts (`/shorts/*`). Home, Search, Subscriptions, dan Studio tidak disentuh.
- Jendela lebih sempit dari 2300px atau rasionya < 2:1 (monitor 16:9 termasuk 4K, jendela di-snap setengah layar).
- Theater / Fullscreen aktif, sakelar utama dimatikan, atau sakelar **Tata letak Shorts lebar** dimatikan saat berada di halaman Shorts.
- **YouTube menyajikan tata letak eksperimen yang belum didukung** (mis. varian "side-rail"), elemen kunci tidak ditemukan, atau setelah aktif ternyata ada kolom yang keluar layar → ekstensi kembali ke tampilan asli untuk video/Shorts itu dan konsol mencatat satu pesan `[WidePane] …`. Tidak ada kedip on/off.

Saat tidak aktif tidak ada style yang tersisa: semua aturan CSS terikat pada atribut `data-uw-active="true"` (Watch) atau `data-uw-shorts-active="true"` (Shorts) di `<html>`, semua node Watch yang dipindah dikembalikan ke posisi aslinya, dan panel sisipan Shorts dilepas bersih.

## Batasan yang diketahui

- **Tergantung struktur DOM YouTube.** YouTube sering bereksperimen (A/B test). Varian yang dikenali tetapi belum didukung → tampilan asli. Semua selector ada di satu tempat (`SEL` di `content.js`).
- **Warna tema:** YouTube versi sekarang memakai variabel `--yt-sys-color-baseline--*`; ekstensi memakai `--yt-spec-*` lebih dulu lalu variabel baru tersebut. Tidak ada warna yang di-hardcode di halaman YouTube.
- **Live chat** tidak dipindah di DOM (supaya iframe chat tidak reload); posisinya diletakkan di atas kolom 2 lewat CSS. Isi chat (di dalam iframe) tetap tampilan asli; chat replay kosong sampai video diputar (perilaku asli YouTube).
- **Chat ditutup:** kolom 2 hanya berisi kartu "Live chat · Open panel" (komentar tidak otomatis pindah ke sana). **Chat replay + kolom rekomendasi dimatikan:** komentar tidak ditampilkan.
- Komentar pada replay berada dalam kotak berbatas di kolom 3 (scroll sendiri) supaya rekomendasi di bawahnya tetap terjangkau.
- Hanya rak produk (merch) dan panel info yang dipindah dari bawah video ke kolom 3; rak lain di bawah video (tiket, donasi, dll.) disembunyikan agar tinggi area video tetap.
- Garis tipis di bawah header komentar saat "menempel" butuh dukungan `scroll-state` container query; fade di tepi kolom butuh scroll-driven animation (Chrome ≥ 115). Tanpa itu tetap rapi.
- Mendekati ambang 2300px label tombol sekunder di bawah video disembunyikan (ikon saja).

## Struktur file

```
extension/
├─ manifest.json        MV3 v1.2.0, default_locale "en", minimum_chrome_version "123", izin hanya "storage"
├─ _locales/
│  ├─ en/messages.json  Teks Bahasa Inggris (default)
│  └─ id/messages.json  Teks Bahasa Indonesia
├─ content.css          Mesin layout Watch (CSS grid) — semua aturan di-scope ke html[data-uw-active="true"]
├─ content.js           Gate Watch, pindah node seperlunya + kembalikan, sinkron pengaturan, status popup, cek geometri
├─ shorts.css           Mesin layout Shorts 3 kolom — semua aturan di-scope ke html[data-uw-shorts-active="true"]
├─ shorts.js            Gate Shorts, kartu cerita & strip riwayat/antrean, buka komentar otomatis, cek geometri
├─ icons/               icon-16/48/128.png (dibuat oleh tools/make-icons.mjs)
└─ popup/               popup.html · popup.css · popup.js (3 toggle + baris status dwibahasa)
```

## Verifikasi (pengembang)

```powershell
cd qa\harness
npm install               # sekali saja
node verify.mjs           # semua skenario Watch → qa/screenshots/*.png + qa/metrics.json (±15 menit)
node check.mjs            # ringkasan PASS/FAIL/SKIP Watch → qa/check-report.json
node verify-shorts.mjs    # semua skenario Shorts → qa/screenshots/shorts-*.png + qa/shorts-metrics.json
node check-shorts.mjs     # ringkasan PASS/FAIL/SKIP Shorts → qa/shorts-check-report.json
node popup-shot.mjs       # popup terang/gelap (EN & ID) + status → qa/popup-metrics.json
```
