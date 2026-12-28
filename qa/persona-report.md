# Persona Report — UltraWatch v1.1.0 (Iterasi 2)

> Persona Panel · sumber: `qa/screenshots/` terbaru (v1.1.0) dibandingkan BEFORE (`baseline-native-vod-3440.png`) dan laporan v1.0, PRD v1.2, TEAM.md.
> Viewport acuan: 3440×1300 (jendela browser di monitor 34" 3440×1440), plus cek 2560×1080 dan 5120 (32:9).
> Catatan: tiga orang ini bicara jujur sebagai pengguna asli, bukan desainer. Perbaikan yang benar-benar terasa di screenshot dihargai, dan hal yang masih mengganggu tetap disebut apa adanya.

---

## Ringkasan skor (v1.0 → v1.1.0)

| Persona | First impression | Comfort (sesi panjang) | Clarity | Compactness | **Overall** | Tetap install? |
|---|---|---|---|---|---|---|
| Raka (28, editor video) | 9 → 9 (0) | 8 → 9 (+1) | 8 → 9 (+1) | 7 → 8 (+1) | **8 → 9 (+1)** | Ya, 100% pasti |
| Nadia (22, livestream) | 8 → 9 (+1) | 8 → 9 (+1) | 6 → 8 (+2) | 7 → 8 (+1) | **7 → 8 (+1)** | Ya, pasti buat live |
| Pak Budi (45, berita & podcast) | 6 → 7 (+1) | 7 → 7 (0) | 5 → 8 (+3) | 7 → 7 (0) | **6 → 7 (+1)** | Ya, boleh tetap terpasang |
| **Rata-rata** | **7.7 → 8.3 (+0.6)** | **7.7 → 8.3 (+0.6)** | **6.3 → 8.3 (+2.0)** | **7.0 → 7.7 (+0.7)** | **7.0 → 8.0 (+1.0)** | **3/3 tetap pakai** |

**Status gerbang PRD (target rata-rata Overall ≥ 8.0/10):** **LOLOS — 8.0/10** (tepat di ambang target; naik dari 7.0/10 di v1.0).

**Kesimpulan jujur:** Hampir semua keluhan terbesar dari v1.0 benar-benar terasa membaik di v1.1.0 — terutama **Clarity (+2.0)**: deskripsi VOD pindah ke sebelah video, popup jadi bahasa Indonesia yang gampang dipahami, dan chat live melebar tanpa pinggiran hitam. Raka sudah puas banget (9/10), Nadia puas di live (8/10), dan Pak Budi sekarang mau tetap pasang (7/10). Tapi skor baru pas di 8.0 karena beberapa hal masih kerasa nanggung: replay live masih scroll-dalam-scroll, nutup chat nyisain kolom hitam kosong raksasa, deskripsi live ikut hilang kalau rekomendasi dimatikan, dan Pak Budi tetap belum bisa nyembunyiin komentar pas dengar podcast.

---

## 1. Raka — "Sekarang kerasa mateng banget buat nonton tutorial"

**Sesi:** nonton tutorial panjang 40 menit–4 jam (`chapters-3440.png`), baca komentar timestamp, kadang matikan rekomendasi buat fokus (`vod-3440-nocontext.png`), dan buka playlist (`vod-3440-playlist.png`).

**Apa yang kerasa membaik dari v1.0.**
"Oke, ini baru bener! Keluhan utamaku kemarin soal deskripsi akhirnya beres. Di `chapters-3440.png` dan `vod-3440.png`, kotak deskripsi sekarang langsung nongkrong di paling atas kolom tengah, persis di sebelah kanan atas video. Nggak perlu lagi nyari-nyari sampai pojok kanan monitor cuma buat cari link file project atau daftar plugin. Langsung kelihatan begitu mata geser dikit dari video.

Terus kolom komentarnya sekarang **berasa jauh lebih padat dan rapi**. Pas aku scroll ke bawah (`vod-3440-scrolled.png`), header `2,464,350 Comments · Sort by` tetap nempel di atas dan dalam satu layar sekarang muat **10 komentar utuh sekaligus** (kemarin cuma sekitar 7). Bahkan pas belum di-scroll dan masih ada deskripsi + komentar meme GIF tinggi (`vod-3440.png`), masih muat 7–8 komentar. Buat video tutorial yang komentarnya panjang-panjang, ini kerasa banget bedanya — tangan nggak capek scroll terus.

Kolom rekomendasi di kanan (`vod-3440.png`, `vod-3440-playlist.png`) juga jauh lebih enak dilihat karena judulnya rapi maksimal 2 baris, nggak ada yang nabrak-nabrak atau tinggi kartunya belang-belang. Di `chapters-3440.png`, toko merch freeCodeCamp, panel `Chapters`, sama rekomendasi di bawahnya tersusun rapi banget di kolom kanan, sementara komentar timestamp `0:00 introduction / 1:45 installing...` tetap kelihatan di kolom tengah.

Satu bonus yang baru kusadari enak banget: pas toggle `Tampilkan kolom rekomendasi` dimatikan (`vod-3440-nocontext.png`), hasilnya jadi tampilan 2 kolom fokus — video gede di kiri, deskripsi + komentar lebar 800px di kanan. Buat belajar tutorial panjang, mode ini killer banget."

**Popup** (`popup-dark.png`).
"Jauh lebih manusiawi. Nggak ada lagi bahasa teknis `≥ 2300px` atau `Context`. Ada tulisan `Aktif di tab ini` juga, jadi langsung yakin ekstensinya lagi jalan."

**Yang masih agak ganggu.**
"Kecil-kecil aja sih sekarang. Di bawah video (`vod-3440.png`, `chapters-3440.png`), judulnya masih terasa agak kecil buat layar 34 inci, dan jarak antara tombol Subscribe sampai tombol Like di kanan masih kosong panjang banget. Terus kalau lagi scroll komentar jauh ke bawah (`vod-3440-scrolled.png`), mau lihat deskripsi lagi ya harus scroll balik ke paling atas kolom komentar. Tombol `more` di deskripsi juga masih kecil (bawaan YouTube sih). Dan baris `N replies ⌄` tetap makan satu baris sendiri, meski sekarang jaraknya udah jauh lebih hemat."

**Tetap install v1.1.0?** "**Ya, 100% pasti.** Ini udah jadi standar wajibku nonton YouTube di ultrawide, nggak bakal balik ke YouTube bawaan (`baseline-native-vod-3440.png`)."

| First | Comfort | Clarity | Compact | Overall |
|---|---|---|---|---|
| 9 → **9** | 8 → **9** | 8 → **9** | 7 → **8** | 8 → **9** |

---

## 2. Nadia — "Live-nya sekarang lega pol! Cuma replay sama tutup chat masih bikin nanggung"

**Sesi:** nonton live stream 3 jam (`live-3440.png`, `live-2560.png`), coba mode fokus tanpa rekomendasi (`live-3440-nocontext.png`), coba tutup-buka chat (`qc-hidechat-live-3440-hidden.png`), lalu besoknya nonton ulang VOD replay (`replay-3440.png`).

**Apa yang kerasa membaik dari v1.0.**
"YES!! Akhirnya pinggiran hitam kosong kiri-kanan yang kemarin bikin gemes di live (`live-3440.png`) **hilang total**! Sekarang layarnya penuh rapi dari kiri sampai kanan, dan live chat-nya melebar jadi 720px sama kayak kolom komentar. Bedanya kerasa banget buat nonton 3 jam: chat yang lumayan panjang sekarang banyak yang cukup 1 baris, nggak ketekuk-tekuk sempit lagi. Kalau kolom rekomendasi aku matiin (`live-3440-nocontext.png`), chat-nya malah makin lega lagi jadi 800px, bersih banget tanpa gangguan rekomendasi.

Terus di kolom kanan live (`live-3440.png`, `live-2560.png`), **rak merch/produk (`Lofi Girl tagged products below`) sekarang kelihatan rapi** persis di bawah deskripsi stream, lengkap sama harga dan panah gesernya. Asik sih, kalau VTuber/streamer lagi rilis merch bisa langsung intip tanpa nutupin stream.

Aku juga lega pas coba klik `X` buat nutup chat (`qc-hidechat-live-3440-hidden.png`): di atas kolom tengah tetap muncul kartu bawaan **`Live chat · Open panel`**. Jadi nggak takut chat-nya hilang selamanya atau bingung cara bukanya lagi, tinggal klik sekali langsung balik."

**Popup** (`popup-dark.png`).
"Sekarang langsung ngerti! Nggak ada lagi kata misterius `Context` — diganti jadi `Tampilkan kolom rekomendasi` dengan keterangan `Video berikutnya, playlist, dan bab video di kolom kanan`. Ada status `Aktif di tab ini` juga."

**Yang masih bikin kesel / nanggung.**
"Ada tiga hal yang masih nyangkut di aku:
1. **Replay (`replay-3440.png`) masih sama ribetnya di bagian komentar.** Oke, chat replay sekarang lebih lebar (720px) dan pas sudah jalan ada pesan + keterangan `Live chat replay is on...`, meski separuh atas kotaknya masih hitam kosong di awal video (dan sebelum video di-play tetap kosong hitam). Tapi komentar replay-nya **masih dikurung di kotak kecil berbatas di kolom kanan**, cuma muat 4 komentar, dan **masih scroll di dalam scroll** di atas daftar rekomendasi. Pakai trackpad masih sering salah nge-scroll rekomendasinya.
2. **Kalau chat ditutup (`qc-hidechat-live-3440-hidden.png`), bawahnya jadi bolong hitam gede banget.** Kartu `Live chat · Open panel`-nya tipis di atas, tapi sisa kolom tengah di bawahnya (±720px setinggi layar) kosong melompong doang. Kalau aku nutup chat buat istirahat sebentar dari spam, rasanya aneh lihat kotak hitam raksasa nganggur di tengah layar.
3. **Di mode live tanpa rekomendasi (`live-3440-nocontext.png`), deskripsi stream sama jumlah penonton (`6,908 watching now`) ikut hilang!** Beda sama video biasa (`vod-3440-nocontext.png`) yang deskripsinya tetap muncul di atas kolom tengah. Jadi kalau mau cek lagi link stream atau berapa orang yang nonton, aku harus nyalain kolom rekomendasi dulu. Plus huruf bawaan chat YouTube memang masih agak kecil buat 3 jam, walau sekarang jauh lebih nyaman karena lebar."

**Tetap install v1.1.0?** "**Ya, pasti tetap pakai.** Buat nonton live sekarang udah enak banget, jauh ninggalin YouTube asli. Cuma pas nonton replay masih agak geregetan sama kotak komentarnya."

| First | Comfort | Clarity | Compact | Overall |
|---|---|---|---|---|
| 8 → **9** | 8 → **9** | 6 → **8** | 7 → **8** | 7 → **8** |

---

## 3. Pak Budi — "Nah, sekarang saya paham dan deskripsinya langsung ketemu!"

**Sesi:** buka video berita dari grup WhatsApp di tema terang (`vod-3440-light.png`), cari keterangan berita, sesekali buka podcast 1 jam, lalu buka popup ekstensi (`popup-light.png`).

**Apa yang kerasa membaik dari v1.0.**
"Wah, ini jauh lebih baik dari yang kemarin. Pertama, **keterangan beritanya (deskripsi) sekarang langsung kelihatan** di bagian atas kolom tengah, persis di sebelah video (`vod-3440-light.png`, `vod-3440.png`). Memang tidak di bawah judul seperti YouTube biasa (`baseline-native-vod-3440.png`), tapi sekarang begitu saya lihat ke kanan sedikit langsung ketemu kotak abu-abunya. Tidak lagi ngumpet jauh di pojok kanan atas sampai harus tanya anak saya dulu.

Kedua, **menu pengaturannya (`popup-light.png`) sekarang gampang sekali dibaca!** Tidak ada lagi kata `Cockpit`, `Context`, atau angka `2300px` yang bikin pusing. Tulisannya jelas: `Tata letak layar lebar` dan `Tampilkan kolom rekomendasi`, lengkap dengan penjelasan singkatnya dan tulisan `Aktif di tab ini`. Jadi saya langsung tahu, oh, ekstensi ini yang mengubah tampilan YouTube saya, dan kalau sewaktu-waktu saya ingin kembali ke tampilan biasa tinggal geser tombol paling atas.

Daftar video di kanan (`vod-3440-light.png`) juga terlihat lebih rapi karena judulnya seragam maksimal dua baris, tidak semrawut seperti kemarin."

**Yang masih bikin kurang sreg.**
"Sebenarnya masih ada dua hal yang bikin saya belum bisa kasih nilai tinggi banget:
1. **Saya tetap belum bisa menyembunyikan komentar saat dengar podcast.** Sekarang memang saya tidak lagi tertipu tombol kedua karena tulisannya sudah jelas `Tampilkan kolom rekomendasi`. Tapi justru karena itu saya jadi sadar: kalau saya matikan (`vod-3440-nocontext.png`), yang hilang malah daftar video berikutnya, sedangkan kolom komentar yang ramai itu malah makin lebar di sebelah video. Padahal saat nonton berita atau podcast 1 jam, saya inginnya video + daftar video berikutnya saja, komentarnya disembunyikan.
2. **Gambar dan tulisan video berikutnya di kanan masih agak kecil** dibanding YouTube asli (`baseline-native-vod-3440.png`) dan letaknya paling jauh di ujung kanan. Untuk mata saya yang pakai kacamata plus, kalau mau milih berita berikutnya tetap harus agak menengok dan sedikit menyipit. Ditambah lagi kalau saya buka siaran berita live (`live-3440.png`), keterangan beritanya balik lagi ke pojok kanan atas. Lalu di popup (`popup-light.png`), tulisan `Aktif di tab ini` jaraknya mepet sekali ke keterangan tombol kedua, sekilas seperti bagian dari tombol itu."

**Tetap install v1.1.0?** "**Ya, boleh tetap terpasang.** Sekarang sudah tidak bikin bingung, keterangan berita gampang ketemu, dan kalau lagi malas lihat komentar saya tahu cara mematikannya sementara lewat tombol paling atas. Tapi saya masih berharap suatu saat ada tombol untuk menyembunyikan komentar."

| First | Comfort | Clarity | Compact | Overall |
|---|---|---|---|---|
| 6 → **7** | 7 → **7** | 5 → **8** | 7 → **7** | 6 → **7** |

---

## Top pain points yang masih tersisa (v1.1.0)

| # | Pain point tersisa | Siapa | Bukti screenshot |
|---|---|---|---|
| 1 | **Tidak ada cara menyembunyikan komentar sambil tetap melihat rekomendasi.** Toggle kedua memang sudah jelas namanya (`Tampilkan kolom rekomendasi`), tapi mematikan toggle itu (`vod-3440-nocontext.png`) justru menghapus rekomendasi dan melebarkan komentar jadi 800px — kebalikan dari kebutuhan penonton podcast/berita yang ingin tenang tanpa komentar. | Pak Budi | `popup-light.png`, `vod-3440-nocontext.png` |
| 2 | **Replay live masih canggung: scroll di dalam scroll + separuh atas chat kosong di awal.** Komentar replay tetap terjepit di kotak kecil (±4 komentar) di dalam kolom 3 yang juga bisa di-scroll, dan kolom `Top chat replay` menyisakan separuh atas hitam kosong di awal video (serta kosong penuh sebelum play). | Nadia | `replay-3440.png` |
| 3 | **Menutup live chat meninggalkan bidang hitam kosong raksasa.** Kartu `Live chat · Open panel` di atas kolom 2 memang menyelesaikan masalah buka-tutup chat, tapi seluruh area di bawahnya (±720px setinggi layar) dibiarkan kosong hitam tanpa video melebar atau konten pengganti. | Nadia | `qc-hidechat-live-3440-hidden.png` |
| 4 | **Mode live tanpa rekomendasi ikut menghilangkan deskripsi & jumlah penonton.** Berbeda dengan VOD no-context (`vod-3440-nocontext.png`) di mana deskripsi tetap tampil di atas kolom 2, pada live no-context (`live-3440-nocontext.png`) kartu deskripsi + jumlah `watching now` hilang total. | Nadia | `live-3440-nocontext.png` (bandingkan `vod-3440-nocontext.png` & `live-3440.png`) |
| 5 | **Thumbnail & teks rekomendasi di ujung kanan tetap kecil, plus bar meta di bawah video renggang.** Dibandingkan YouTube asli (`baseline-native-vod-3440.png`), rekomendasi di kolom 3 masih terasa kecil untuk mata kacamata plus dan jauh di ujung kanan; di bawah video juga masih ada pita kosong panjang antara tombol Subscribe dan tombol Like. | Pak Budi, Raka | `vod-3440-light.png` vs `baseline-native-vod-3440.png`, `vod-3440.png` |

*Catatan kecil lain:* di siaran live (`live-3440.png`), deskripsi kembali berada di pojok kanan atas kolom 3; di popup (`popup-light.png`, `popup-dark.png`), teks status `Aktif di tab ini` menempel terlalu dekat dengan subjudul toggle kedua sehingga sekilas mirip bagian dari toggle tersebut.

---

## Top delights (v1.1.0)

| # | Delight | Siapa | Bukti screenshot |
|---|---|---|---|
| 1 | **Video selalu diam di layar + komentar jauh lebih padat & deskripsi tepat di sebelah video.** Saat scroll komentar (`vod-3440-scrolled.png`), muat 10 komentar utuh dengan header `Comments · Sort by` sticky; saat di atas (`vod-3440.png`, `vod-3440-light.png`, `chapters-3440.png`), deskripsi langsung terlihat tepat di sebelah video tanpa perlu mencarinya ke pojok kanan. | Raka, Pak Budi | `vod-3440.png`, `vod-3440-scrolled.png`, `vod-3440-light.png`, `chapters-3440.png` vs `baseline-native-vod-3440.png` |
| 2 | **Live chat lebar 720px/800px tanpa pinggiran hitam + rak merch muncul rapi + chat mudah dibuka kembali.** Pengalaman live terasa penuh, lega, dan utuh; produk merch terlihat rapi di kolom 3; menutup chat tetap menyisakan tombol `Open panel` yang jelas. | Nadia | `live-3440.png`, `live-3440-nocontext.png`, `live-2560.png`, `qc-hidechat-live-3440-hidden.png` |
| 3 | **Popup berbahasa awam yang langsung dipahami siapa saja.** Tidak ada jargon teknis; semua persona langsung paham fungsi kedua toggle dan status `Aktif di tab ini`, baik di tema terang maupun gelap. | Pak Budi, Nadia, Raka | `popup-light.png`, `popup-dark.png` |
| 4 | **Chapters, playlist, dan rekomendasi 2 baris tampil sangat tertata.** Di tutorial panjang dan playlist musik, panel di kolom 3 terbatasi rapi dan judul rekomendasi yang dipotong konsisten 2 baris bikin kolom kanan jauh lebih tenang dipandang. | Raka, Pak Budi | `chapters-3440.png`, `vod-3440-playlist.png`, `vod-3440-light.png` |

---

## Catatan per resolusi (v1.1.0)

- **3440×1300 (21:9 standar)** (`vod-3440.png`, `live-3440.png`, `vod-3440-light.png`): sekarang paling konsisten — baik VOD maupun live mengisi lebar layar secara merata tanpa pinggiran hitam boros.
- **2560×1080** (`vod-2560.png`, `live-2560.png`): tetap terasa sangat proporsional dan nyaman dibaca; deskripsi di atas kolom 2 dan rak merch di live sama-sama pas tanpa sesak.
- **5120 (32:9)** (`vod-5120.png`): grid 3 kolom rapi di tengah dengan bidang hitam lebar di kiri-kanan sesuai PRD — tenang untuk mata, meski pemilik monitor 49" tetap melihat sisi kiri-kanan kosong cukup besar.
