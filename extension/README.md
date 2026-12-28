# WidePane — Tata Letak Ultrawide untuk YouTube (v1.1)

Ekstensi Chrome (Manifest V3) yang mengubah halaman video YouTube (`/watch` dan tautan `/live/…`) menjadi **tata letak layar lebar 3 kolom** di monitor ultrawide. Mendukung **dwibahasa otomatis (English default & Bahasa Indonesia)** lewat `_locales/en` dan `_locales/id` sesuai bahasa browser Chrome Anda.

Repositori GitHub: [github.com/Fahrurrozy27/widepane](https://github.com/Fahrurrozy27/widepane)

| Kolom | Isi |
|---|---|
| 1 · Video | Video (16:9, ukurannya mengikuti tinggi layar), judul (maks 2 baris), baris channel + tombol aksi. Tidak pernah scroll. |
| 2 · Percakapan | **Live chat** bila ada (live, premiere, chat replay); kalau tidak ada → **kartu deskripsi + komentar** (urutan sama seperti YouTube asli: video → deskripsi → komentar). Scroll sendiri; header "N komentar · Urutkan" tetap terlihat. Kalau chat ditutup, kartu "Live chat · Open panel" muncul di atas kolom untuk membukanya lagi. |
| 3 · Rekomendasi | (mode chat: deskripsi) → produk/merch & panel info → playlist / panel bab & transkrip → komentar (khusus replay yang punya chat) → rekomendasi. Scroll sendiri. |

Halaman tidak lagi di-scroll; video selalu terlihat sambil membaca komentar atau chat. Lebar kolom sama untuk video biasa dan live (kolom 2 maks 720px, 800px bila kolom rekomendasi disembunyikan), jadi tata letak tidak bergeser saat pindah video.

## Cara install (Load unpacked)

1. Buka `chrome://extensions` di Chrome (Chrome 123+).
2. Aktifkan **Developer mode** (pojok kanan atas).
3. Klik **Load unpacked** lalu pilih folder `extension/` ini (folder yang berisi `manifest.json`).
4. (Opsional) Pin ikon **WidePane** di toolbar agar popup mudah dibuka.
5. Muat ulang tab YouTube yang sudah terbuka sebelumnya.

Izin yang diminta hanya `storage` (untuk menyimpan 2 pengaturan). Ekstensi hanya berjalan di `https://www.youtube.com/*`, tidak mengirim data ke mana pun, dan tidak memuat kode dari luar.

## Cara pakai

- Buka video YouTube di jendela browser yang **selebar monitor ultrawide** (lebar jendela ≥ 2300px dan rasio ≥ 2:1, mis. 3440×1440, 2560×1080, 5120×1440, atau 3440 dengan scaling Windows 125%). Tata letak aktif otomatis.
- Klik ikon **WidePane** untuk membuka popup (otomatis berbahasa Inggris atau Bahasa Indonesia mengikuti bahasa Chrome):
  - **Tata letak layar lebar** (*Ultrawide 3-column layout*) — menyalakan/mematikan tata letak. Berlaku seketika tanpa reload.
  - **Tampilkan kolom rekomendasi** (*Show recommendations column*) — kalau dimatikan, kolom kanan hilang dan kolom percakapan melebar sampai 800px ("mode fokus").
  - Baris status menjelaskan keadaan tab yang sedang dibuka: "Aktif di tab ini", "Jendela kurang lebar — perbesar jendela", "Mode bioskop/layar penuh: tampilan asli", "Buka sebuah video YouTube", atau "Dimatikan".
- Pengaturan disimpan di `chrome.storage.sync` (ikut akun Chrome).
- Mode **Theater** (`t`), **Fullscreen** (`f`) dan **Miniplayer** (`i`) tetap memakai tampilan asli YouTube. Keluar dari mode itu → tata letak layar lebar kembali otomatis.

## Kapan tata letak TIDAK aktif (disengaja)

- Bukan halaman video (`/watch` atau `/live/<id>`). Home, Search, Shorts, Subscriptions, Studio tidak disentuh.
- Jendela lebih sempit dari 2300px atau rasionya < 2:1 (monitor 16:9 termasuk 4K, jendela di-snap setengah layar).
- Theater / Fullscreen aktif, atau toggle dimatikan.
- **YouTube menyajikan tata letak eksperimen yang belum didukung** (mis. varian "side-rail"), elemen kunci tidak ditemukan, atau setelah aktif ternyata ada kolom yang keluar layar → ekstensi kembali ke tampilan asli untuk video itu dan konsol mencatat satu pesan `[WidePane] …`. Tidak ada kedip on/off.

Saat tidak aktif tidak ada style yang tersisa: semua aturan CSS terikat pada atribut `data-uw-active="true"` di `<html>` (kunci scroll halaman bahkan hanya berlaku bila halaman video benar-benar tampil), dan semua elemen yang dipindah dikembalikan ke posisi aslinya.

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
├─ manifest.json        MV3 v1.1.0, default_locale "en", minimum_chrome_version "123", izin hanya "storage"
├─ _locales/
│  ├─ en/messages.json  Teks Bahasa Inggris (default)
│  └─ id/messages.json  Teks Bahasa Indonesia
├─ content.css          Mesin layout (CSS grid) — semua aturan di-scope ke html[data-uw-active="true"]
├─ content.js           Gate aktif/nonaktif, pindah node seperlunya + kembalikan, sinkron pengaturan,
│                       status untuk popup, cek geometri, resize player
├─ icons/               icon-16/48/128.png (dibuat oleh tools/make-icons.mjs)
└─ popup/               popup.html · popup.css · popup.js (2 toggle + baris status dwibahasa)
```

## Verifikasi (pengembang)

```powershell
cd qa\harness
npm install            # sekali saja
node verify.mjs        # semua skenario → qa/screenshots/*.png + qa/metrics.json (±15 menit)
node popup-shot.mjs    # popup terang/gelap (EN & ID) + status → qa/popup-metrics.json
node check.mjs         # ringkasan PASS/FAIL/SKIP per kriteria → qa/check-report.json
```
