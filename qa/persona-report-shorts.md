# Persona Report — WidePane Shorts Studio (v1.2.0)

> **Panel Pengguna Asli (Iterasi 2 — Re-evaluasi Pasca-Perbaikan)** · Sumber evaluasi: perbandingan langsung screenshot BEFORE (`baseline-native-shorts-3440.png`) vs AFTER Iterasi 2 (`shorts-3440.png`, `shorts-3440-light.png`, `shorts-2560.png`, `shorts-5120.png`, `shorts-3440-nav-down5.png`, `shorts-3440-filmstrip-click-next.png`, `shorts-3440-close-comments-closed.png`, `shorts-3440-ratio34-closed.png`, `shorts-3440-comments-off.png`, `popup-dark.png`, `popup-light.png`) di `qa/screenshots/`.
> **Catatan objektivitas:** Ketiga persona tetap menilai secara jujur sebagai pengguna harian. Perbaikan yang benar-benar terbukti di screenshot diapresiasi apa adanya; celah kecil yang masih tersisa dicatat terus terang sebagai *wishlist* v1.3+.

---

## Ringkasan Skor Iterasi 2 & Delta (`Iter 1 → Iter 2`, Skala 1–10)

| Persona | First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall (Iter 1 → Iter 2)** | Tetap install? |
|---|---|---|---|---|---|---|
| **Raka (28, editor video)** — binge tips editing & tech Shorts | 9 → **9** (0) | 8 → **9** (+1) | 8 → **9** (+1) | 9 → **9** (0) | 8 → **9** (**+1**) | Ya, 100% wajib terpasang |
| **Nadia (22, heavy Shorts viewer)** — baca komen sambil ngakak | 9 → **9** (0) | 8 → **9** (+1) | 8 → **9** (+1) | 8 → **8** (0) | 8 → **9** (**+1**) | Ya, pasti pakai tiap hari |
| **Pak Budi (45, non-teknis)** — buka link Shorts dari grup keluarga | 7 → **8** (+1) | 7 → **8** (+1) | 6 → **8** (+2) | 7 → **8** (+1) | 7 → **8** (**+1**) | Ya, sangat nyaman tetap terpasang |
| **Rata-rata Panel** | 8.3 → **8.7** (+0.4) | 7.7 → **8.7** (+1.0) | 7.3 → **8.7** (+1.4) | 8.0 → **8.3** (+0.3) | 7.7 → **8.7** (**+1.0**) | **3/3 tetap pakai** |

**Status Gerbang PRD (target rata-rata Overall ≥ 8.0/10):** **✅ PASS — 8.7 / 10** *(melampaui target +0,7 poin; seluruh persona individu kini ≥ 8/10, dengan lonjakan terbesar di **Clarity +1,4** dan **Comfort +1,0**)*.

---

## Verifikasi 5 Pain Points Iterasi 1 + Kasus Bonus

| # | Pain Point / Kasus Uji | Status di Screenshot Iterasi 2 | Bukti Nyata & Catatan Jujur |
|---|---|---|---|
| **1** | **Shrink-wrap kartu deskripsi (pendek) + scroll fade (panjang di `2560×950`)** | **✅ Teratasi** *(fade `2560` masih agak halus)* | Kartu kiri kini menyusut pas mengikuti isi pada deskripsi kosong/pendek (`shorts-3440-filmstrip-click-next.png` `"No additional description"`, `shorts-3440-nav-down5.png` 1 baris hashtag, `shorts-3440.png` langsung rapat setelah hashtag) sehingga `"Up next & history"` naik mendekat ke garis pandang. Scroll fade tampak sangat jelas pada deskripsi panjang (`shorts-3440-comments-off.png`), dan hadir lebih halus di `shorts-2560.png` (baris terakhir `...not real brands or` berhenti tepat di atas area fade sehingga isyarat scroll-nya masih agak subtil). |
| **2** | **Bar buka kembali `"Comments hidden · Show comments"` yang tenang saat komentar ditutup** | **✅ Teratasi Penuh** | Di `shorts-3440-close-comments-closed.png` dan `shorts-3440-ratio34-closed.png`, sisi kanan atas kini menampilkan bar tipis rapi sejajar tepi atas player: ikon komentar + **`Comments hidden`** di kiri dan tombol pil **`Show comments`** di kanan. Tidak lagi terasa pincang/gagal muat, dan cara membuka kembali komentar langsung jelas 1 klik. |
| **3** | **Strip antrean: bebas spam `"Up next"`, gradasi tepi kanan mulus, bingkai gelap rapi** | **✅ Teratasi** *(frame hitam masih tanpa judul)* | Teks `"Up next"` yang berulang 5–6× **100% hilang** — kartu `+1` s.d. `+6` bersih hanya menampilkan thumbnail + badge nomor (`shorts-3440.png`, `shorts-3440-light.png`). Kartu ujung kanan (`+6`, `+2`, `+5`) kini memudar halus (*edge fade*) baik di mode gelap maupun terang. Frame hitam pekat (`+1` di `shorts-3440-filmstrip-click-next.png` & `shorts-3440-close-comments-closed.png`) kini diberi garis tepi halus agar tidak terlihat bolong — meski tetap tampil sebagai kotak gelap polos tanpa pratinjau judul sampai videonya dikunjungi. |
| **4** | **Bahasa polos (`"Up next & history"`, `"Shorts wide layout"`), panah `↑ ↓` lebih besar/jelas, garis pemisah popup** | **✅ Teratasi Penuh** | Jargon `"Reel Filmstrip #1"` dan `"Story"` hilang total, diganti **`Up next & history   Watched: N`** di layar serta **`Shorts wide layout`** (`Description, queue strip, and comments beside Shorts`) di popup (`popup-dark.png`, `popup-light.png`). Tombol bulat `↑ ↓` jauh lebih besar, tegas, dan jelas bedanya saat aktif vs nonaktif. Baris **`Active on this tab`** di popup kini diapit garis pemisah horizontal rapi di atas & bawahnya. |
| **5** | **URL biru bisa diklik di deskripsi + NOL sisa video Short berikutnya ngintip di bawah player** | **✅ Teratasi Penuh** | Seluruh 10 URL `https://...` di deskripsi `shorts-3440-comments-off.png` (`youtube.com`, `lnk.to`, `cocomelon.com`, `facebook.com`, `instagram.com`, `tiktok.com`, `shop.moonbug.com`) tampil **biru terang yang jelas bisa diklik** *(catatan: pada capture Iterasi 2, `shorts-3440-nav-down5.png` mendarat di Short `Garis Pustaka` dari feed live yang hanya berisi hashtag biru tanpa URL)*. Sementara itu, di **9 dari 9 screenshot Shorts** (`3440` gelap/terang, `2560`, `5120`, `nav-down5`, `filmstrip-click-next`, `close-comments-closed`, `ratio34-closed`, `comments-off`), **NOL sisa pinggiran video berikutnya yang ngintip** di bawah player tengah! |
| **6** | **Bonus: Shorts rasio `3:4` & Made-for-Kids komentar mati** | **✅ Teratasi Sangat Baik** | `shorts-3440-ratio34-closed.png`: video `3:4` (`InfoEkspress`) otomatis melebar mulus tanpa terpotong/gepeng, action rail menempel rapi, kartu kiri & bar `Comments hidden` tetap bebas tabrakan. `shorts-3440-comments-off.png`: Short Made-for-Kids (`CoComelon`) menampilkan panel tenang bertuliskan **`Comments are turned off for this Short.`** tanpa error atau spinner macet. |

---

## Suara Jujur Persona — Iterasi 2

### 1. Raka (28, Editor Video di Monitor 34" Ultrawide)
> "Nah!! Ini baru kerasa kayak produk matang yang dibikin orang yang beneran peduli detail! Pertama yang langsung bikin mataku lega: **garis sisa video Short berikutnya di bawah player tengah beneran 100% bersih** di semua layar — baik mode gelap, mode terang (`shorts-3440-light.png`), sampai `5120`! Garis bingkai bawah player sekarang *crisp* banget, nggak ada lagi garis hitam atau belang nyempil.
>
> Kedua, **link `https://` di deskripsi sekarang akhirnya biru jelas kayak link beneran** (`shorts-3440-comments-off.png` — dari link YouTube, `lnk.to`, sampai website dan sosmed semuanya langsung kelihatan bisa diklik!). Kartu deskripsi yang otomatis menyesuaikan tinggi isi juga jauh lebih enak dilihat, dan pas aku lihat **Shorts rasio `3:4`** (`shorts-3440-ratio34-closed.png`), panggung tengahnya otomatis ngasih ruang lebih lebar tanpa nge-crop videonya — sebagai editor, ini detail teknis yang jarang kepikiran tapi krusial!
>
> **Strip `Up next & history` juga makin rapi banget:** tulisan `Up next` berulang hilang, kartu paling kanan sekarang *fade* halus jadi langsung kebaca bisa digeser. **Sisa catatanku tinggal dua hal minor buat update nanti:** di layar pendek `2560×950` (`shorts-2560.png`), *scroll fade* bawah deskripsi masih agak terlalu halus — kalimat terakhir `...not real brands or` masih kelihatan terang penuh sebelum kepotong (bandingkan sama `shorts-3440-comments-off.png` yang gradasinya lebih kelihatan jelas). Terus kalau frame awal video `+1` memang hitam pekat (`shorts-3440-filmstrip-click-next.png`), walau garis tepinya bikin rapi, tetap aja jadi kotak hitam polos tanpa petunjuk isi."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **9** *(9)* | **9** *(+1)* | **9** *(+1)* | **9** *(9)* | **9** *(+1)* |

### 2. Nadia (22, Penonton Berat Shorts & Livestream)
> "YESSS akhirnya!! Keluhan terbesarku di tes pertama beneran diberesin semua!! Lihat deh pas nonton Short hiburan yang nggak ada deskripsinya (`shorts-3440-filmstrip-click-next.png`) atau cuma 1 baris hashtag (`shorts-3440-nav-down5.png`): **kotak kirinya sekarang langsung mungil pas sama isinya, nggak ada lagi ruang kosong item gede melompong!** Efek sampingnya yang enak banget, strip **`Up next & history`** langsung naik ke atas sejajar pandangan mata, jadi gampang banget lirik riwayat video `-1`, `-2`, `-3`, `-4` buat klik balik!
>
> Terus pas aku nutup komentar (`shorts-3440-close-comments-closed.png`), sekarang jauh lebih nyaman — di kanan atas ada bar kalem **`Comments hidden`** sama tombol **`Show comments`** yang jelas, jadi layarnya nggak berasa error sebelah lagi dan kalau mau ngintip komen lagi tinggal klik sekali. Strip antreannya juga jauh lebih *aesthetic* tanpa spam tulisan `Up next` dan kartu ujung kanannya memudar mulus. Popup-nya juga sekarang rapi ada garis pemisah sebelum `Active on this tab`.
>
> **Kalau boleh nitip buat versi berikutnya:** jujur aku masih pengen kartu `+1`, `+2`, `+3` yang belum ditonton bisa kelihatan potongan judulnya (atau minimal ikon kecil/placeholder lembut pas thumbnail-nya hitam pekat kayak `+1` di `shorts-3440-filmstrip-click-next.png`), soalnya kadang aku milih mau lompat ke video mana dari judulnya. Sama pas komentar dimatiin kreator (`shorts-3440-comments-off.png`), kotaknya masih tinggi penuh padahal isinya cuma satu kalimat — bakal lebih imut kalau setinggi bar `Comments hidden` aja."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **9** *(9)* | **9** *(+1)* | **9** *(+1)* | **8** *(8)* | **9** *(+1)* |

### 3. Pak Budi (45, Pekerja Kantoran — Non-Teknis)
> "Alhamdulillah, kali ini jauh lebih mudah dipahami dan tenang sekali dilihat! Begitu saya buka di mode terang (`shorts-3440-light.png`), **garis hitam pendek yang dulu mengganggu di bawah video sudah hilang sama sekali**, kotak penjelasan di kiri pas tidak menyisakan ruang putih kosong berlebih, dan judul kotak di bawahnya sekarang pakai bahasa wajar **`Up next & history`** dengan hitungan **`Watched: 1`** — langsung paham tanpa harus menebak-nebak istilah asing seperti 'Reel Filmstrip' atau '#1' lagi!
>
> Dua tombol panah **`↑` dan `↓`** sekarang juga jauh lebih besar dan terang, gampang diklik pakai mouse. Saat saya coba tutup komentar (`shorts-3440-close-comments-closed.png`), muncul kotak tenang **`Comments hidden`** lengkap dengan tombol **`Show comments`** — jadi saya tidak bingung lagi cara memunculkan komentar kalau berubah pikiran. Waktu buka video anak-anak (`shorts-3440-comments-off.png`), penjelasannya juga tegas: **`Comments are turned off for this Short.`**
>
> Di jendela pengaturan popup (`popup-light.png`), sekarang bahasanya jauh lebih bersahabat (**`Shorts wide layout`**) dan tulisan **`Active on this tab`** sudah dipisah garis tipis yang jelas — tidak mepet lagi. **Saran kecil saja buat nanti:** di popup, kata *'queue strip'* bisa diganti yang lebih sehari-hari seperti *'next videos'*; tulisan pintasan keyboard (`↑ ↓ Navigate Space Pause...`) di bawah kotak kiri masih agak terlalu kecil untuk kacamata baca saya; dan kalau tombol `↑ ↓` tetap di kiri tidak apa-apa karena sekarang sudah cukup besar, walau awalnya sempat tetap melirik ke sisi kanan dulu."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **8** *(+1)* | **8** *(+1)* | **8** *(+2)* | **8** *(+1)* | **8** *(+1)* |

---

## Wishlist Minor untuk v1.3+ (Later — Non-Blocker)

1. **Perkuat *scroll fade* bawah deskripsi pada viewport pendek (`2560×950`)** — di `shorts-2560.png` gradasi fade bawah masih cukup halus dibanding `shorts-3440-comments-off.png`; sedikit menaikkan tinggi gradasi atau menampilkan scrollbar tipis saat hover akan membuat overflow langsung kentara. *(Raka)*
2. **Fallback visual halus & judul pratinjau pada kartu `+1/+2` ber-frame hitam** — kartu upcoming dengan frame awal hitam pekat (`+1` di `shorts-3440-filmstrip-click-next.png`, `shorts-3440-close-comments-closed.png`) sudah berbingkai rapi, namun ikon play redup/gradien tipis atau judul pratinjau (bila tersedia di data feed YouTube) akan membuatnya lebih informatif. *(Nadia, Raka)*
3. **Kartu `"Comments are turned off"` lebih ringkas** — pada Short Made-for-Kids (`shorts-3440-comments-off.png`), panel kanan bisa dibuat sekompak bar `"Comments hidden"` alih-alih kotak kosong setinggi layar penuh. *(Nadia)*
4. **Keterbacaan mikro untuk mata kacamata plus & diksi awam popup** — perbesar sedikit font baris pintasan keyboard (`↑ ↓ Navigate...`) atau buat opsi sembunyikan, serta pertimbangkan mengganti frasa `"queue strip"` di popup menjadi `"up next strip"` / `"next Shorts"`. *(Pak Budi)*

---

## Arsip Evaluasi — Iterasi 1 (Baseline v1.2.0 Sebelum Perbaikan)

> **Panel Pengguna Asli (Iterasi 1 — Shorts Studio)** · Sumber evaluasi: perbandingan langsung screenshot BEFORE (`baseline-native-shorts-3440*.png`) vs AFTER (`shorts-*.png`, `popup-*.png`) di `qa/screenshots/`, mengacu pada `docs/PRD-shorts.md` dan `docs/agents/TEAM.md`.
> **Skenario simulasi:** Sesi nonton YouTube Shorts selama **20 menit** di monitor ultrawide 34" (`3440×1300`), plus pengecekan tema terang (`shorts-3440-light.png`), resolusi `2400`, `2560`, `5120`, toggle sidebar mini (`shorts-3440-guide-toggle-mini.png`), tutup komentar (`shorts-3440-close-comments-closed.png`), navigasi `↓×5` / `↑×3` / klik Filmstrip, dan popup 3-sakelar (`popup-dark.png`, `popup-light.png`).
> **Catatan objektivitas:** Ketiga persona berbicara jujur sebagai pengguna harian — bukan desainer. Nilai tidak dikatrol; temuan bagus dipuji apa adanya, kekurangan UX nyata disebut gamblang.

---

## Ringkasan Skor (Skala 1–10)

| Persona | First Impression (Wow Factor) | Comfort | Clarity | Innovation / Usefulness | **Overall** | Tetap install? |
|---|---|---|---|---|---|---|
| **Raka (28, editor video)** — binge tips editing & tech Shorts | 9 | 8 | 8 | 9 | **8** | Ya, 100% pasti |
| **Nadia (22, heavy Shorts viewer)** — baca komen sambil ngakak | 9 | 8 | 8 | 8 | **8** | Ya, pasti pakai |
| **Pak Budi (45, non-teknis)** — buka link Shorts dari grup keluarga | 7 | 7 | 6 | 7 | **7** | Ya, boleh tetap terpasang |
| **Rata-rata Panel** | **8.3** | **7.7** | **7.3** | **8.0** | **7.7** | **3/3 tetap pakai** |

**Status Gerbang PRD (target rata-rata Overall ≥ 8.0/10):** **❌ FAIL — 7.7 / 10** *(selisih 0,3 poin di bawah target)*.

**Kesimpulan Jujur Panel:**
Konsep inti **WidePane Shorts Studio** kena banget dan terasa **jauh melampaui YouTube Shorts bawaan** — terutama *wow factor* awal (`8.3/10`) dan inovasi dasar 3 kolom berpusat (`8.0/10`). Membandingkan `baseline-native-shorts-3440.png` / `baseline-native-shorts-3440-comments.png` dengan `shorts-3440.png` terasa seperti siang dan malam: video 9:16 akhirnya 100% bersih tanpa ketimpa metadata, komentar langsung terbuka rapat di sebelah video tanpa jurang 936px, dan riwayat tontonan di Filmstrip bisa diklik balik.

Namun skor **belum tembus 8.0** karena 5 friksi nyata yang langsung terasa dalam sesi 20 menit:
1. Kartu kiri (**Story Card**) menyisakan **ruang kosong raksasa (45–55%+)** begitu deskripsi Short pendek (`shorts-3440-filmstrip-click-next.png`, `shorts-3440-nav-up3.png`), sementara di viewport pendek (`shorts-2560.png`) teks terpotong tanpa tanda bisa di-scroll.
2. Menutup komentar (`shorts-3440-close-comments-closed.png`) membuat layar terasa **berat sebelah / pincang** (kiri penuh kotak tinggi, kanan kosong hitam ±1.200px tanpa petunjuk buka komentar lagi).
3. Kartu Filmstrip yang belum ditonton mengulang tulisan **`"Up next"`** 5–6 kali berturut-turut, kartu paling kanan terpotong separuh tanpa gradasi/panah scroll, dan kadang muncul thumbnail hitam pekat (`shorts-5120.png`).
4. **Kejelasan untuk user awam (Pak Budi: Clarity 6/10)** turun lagi karena istilah jargon (`"Story"`, `"Reel Filmstrip"`, `"#1"`) di layar dan popup (`popup-light.png`), hilangnya tombol panah `↓` besar di kanan, serta teks status `"Active on this tab"` yang masih mepet ke keterangan toggle ke-3.
5. **URL di deskripsi (`shorts-3440-nav-down5.png`) tampil seperti teks putih biasa** (bukan link biru yang jelas bisa diklik seperti hashtag di bawahnya), plus sisa pinggiran video Short berikutnya masih ngintip di bawah player tengah (`shorts-3440-light.png`, `shorts-3440-close-comments-closed.png`).

---

## 1. Raka (28, Editor Video di Monitor 34" Ultrawide)
*Sesi 20 menit: binge-watch Shorts tips editing Premiere/After Effects, fakta teknis, & review gear — sering cek sumber/link di deskripsi, baca komen buat cari nama plugin, dan kadang mundur 2–3 video yang kelewat scroll.*

### Kesan Pertama & Perbandingan BEFORE vs AFTER
> "Wah gila, ini beda banget!! Asli, sebelumnya aku hampir nggak pernah mau buka YouTube Shorts di monitor 34 inci soalnya nyebelin pol. Di YouTube asli (`baseline-native-shorts-3440.png`), layarku item kosong gede banget, info channel terbuang ke pojok kiri bawah, terus pas klik komentar (`baseline-native-shorts-3440-comments.png`), **komennya malah mental jauh ke ujung kanan layar** sementara judul dan tombol Subscribe balik lagi nimpa bagian bawah video! Padahal di Shorts tutorial editing, bawah layar itu tempat subtitle sama timeline software kelihatan.
>
> Nah pas lihat `shorts-3440.png`, langsung kerasa *fresh* dan mikir 'oh ini baru kepikiran pakai layar lebar dengan bener!'. Video 9:16 tetap pas di tengah depan muka, **kanvas videonya 100% bersih** — subtitle `atau tahan?` sama animasi bawah nggak ketutup apa-apa. Di kiri langsung kebaca judul penuh + deskripsi lengkap, di kanan langsung terbuka 7 komentar sekaligus. Rasanya kayak lagi buka *workspace* review di software editing: kiri catatan/brief, tengah preview 9:16, kanan feedback/diskusi."

### Kenyamanan Mata & Leher (Sesi 20 Menit)
> "Enak banget buat sesi 20 menit non-stop. Karena video 9:16 tetap di poros tengah dan tiga kolomnya simetris (`720 | 737 | 720`), kepalaku hampir nggak perlu noleh sama sekali — cukup lirik bola mata dikit ke kiri buat baca deskripsi atau ke kanan buat baca komen. Pas aku coba kecilin sidebar kiri YouTube (`shorts-3440-guide-toggle-mini.png`), tiga kolomnya langsung geser rapi ke tengah lagi. Di `shorts-2560.png`, `shorts-2400.png`, sampai `shorts-5120.png` juga aman — apalagi di 5120 nggak dipaksa melar ke ujung-ujung monitor.
>
> Cuma secara visual sebagai editor yang mata-nya agak perfeksionis, aku langsung ngeh ada **garis sisa video Short berikutnya yang ngintip di paling bawah tengah** (`shorts-3440.png` ada kilatan merah, `shorts-3440-light.png` malah garis item tebal di atas background putih, `shorts-3440-nav-up3.png` belang putih). Panel kiri dan kanan bawahnya udah *crisp* rapi sejajar, jadi sisa video yang ngintip di tengah bawah itu agak ngerusak kerapian *frame*."

### Evaluasi Live Reel Filmstrip & Story Card
> "Fitur **riwayat di Reel Filmstrip** pas udah jalan beberapa video (`shorts-3440-nav-down5.png`, `shorts-3440-nav-up3.png`) itu **beneran kepake banget**, bukan gimmick! Sering banget aku lagi *binge* tips editing, jempol kebablasan scroll, terus mau balik ke video 3 slot sebelumnya. Biasanya harus nebak-nebak pencet panah atas berkali-kali. Di sini, kartu `-4`, `-3`, `-2`, `-1` langsung nampilin thumbnail plus judulnya (`This Couple Painted Their...`, `Cara Bikin Kost 1000 Pintu...`), tinggal klik sekali langsung lompat balik! Petunjuk shortcut `↑ ↓ Navigate · Space Pause · M Mute · C Captions` di bawahnya juga suka banget, cocok sama kebiasaan pakai keyboard.
>
> **Eh tapi kok ada tiga hal yang bikin ganjel:**
> 1. **URL di deskripsi kelihatan kayak teks putih mati!** Lihat deh di `shorts-3440-nav-down5.png`: tulisan `Artikel lengkap + sumber: https://howcome.id/episode/63-emas-batangan` warnanya putih polos sama kayak paragraf biasa, padahal hashtag `#edukasi #emas #tambang` di bawahnya warna biru! Buat aku yang nonton Shorts tech & tips editing, alasan utama baca deskripsi itu buat **klik link plugin, preset, atau sumber referensi**. Kalau URL-nya nggak biru/nggak bisa diklik langsung, ya setengah fungsinya jadi kurang nendang.
> 2. **Kartu `Up next` di Filmstrip agak tanggung.** Di `shorts-3440.png`, dari `+1` sampai `+6` semuanya cuma nulis `Up next`, `Up next`, `Up next` berulang-ulang tanpa judul — padahal udah ada badge `+1`, `+2` di atasnya. Terus kartu paling kanan (`+6` di `3440`, `+5` di `2560`/`2400`) **kepotong separuh mentah** tanpa gradasi *fade* atau tanda bisa digeser. Apalagi kalau thumbnail awal videonya item polos kayak `+5` di `shorts-5120.png`, jadinya cuma kotak item misterius bertuliskan `Up next`.
> 3. **Kotak Story Card kepanjangan kosong kalau deskripsinya pendek, tapi pas panjang di 2560 malah kepotong diam-diam.** Di `shorts-3440-filmstrip-click-next.png`, lebih dari separuh kotak kiri kosong item melompong. Sebaliknya, di `shorts-2560.png`, teks deskripsinya tiba-tiba berhenti di tengah kalimat (`...vehicles and roads are not real brands or`) tanpa kelihatan *scrollbar* atau *fade* bawah, jadi sekilas dikira teksnya terpotong error."

### Tutup Komentar & Popup
> "Pas komentar ditutup (`shorts-3440-close-comments-closed.png`), oke bagus videonya nggak lompat-lompat, tapi jujur sisi kanan layar jadi kosong item gede banget sementara kiri penuh kotak tinggi — berasa berat sebelah. Kalau popup (`popup-dark.png`), buat aku sih gampang banget pahamnya dan suka karena sakelar Shorts dipisah dari Watch."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **9** | **8** | **8** | **9** | **8** |

---

## 2. Nadia (22, Penonton Berat Shorts & Livestream)
*Sesi 20 menit: scroll Shorts hiburan, klip K-pop/drakor, dan cerita viral sambil terus membaca komentar netizen yang lucu.*

### Kesan Pertama & Perbandingan BEFORE vs AFTER
> "OMG!! Wah gila ini beda banget sih, akhirnya aku betah nonton Shorts di PC!! Selama ini kalau buka Shorts di ultrawide tuh males banget: pas buka komen di YouTube asli (`baseline-native-shorts-3440-comments.png`), komennya jauh banget di pojok kanan sampai pegel leher bolak-balik lirik, udah gitu judul channel-nya balik nutupin tulisan di bawah video! Jadinya aku ujung-ujungnya malah buka HP.
>
> Pas nyoba ini (`shorts-3440.png`, `shorts-3440-filmstrip-click-next.png`), **langsung jatuh cinta sama kolom komentarnya!** Begitu masuk Shorts, komentar udah otomatis kebuka rapi persis di sebelah tombol Like/Comment — jaraknya rapet banget! Pas lagi nonton klip idol K-pop (`shorts-3440-filmstrip-click-next.png`), aku bisa langsung lihat videonya yang jernih tanpa ketutup teks sambil baca **8 komentar sekaligus** di sebelahnya (`Minta foto ✅ Nawarin bantu foto ✅ Jujur ak ngabrut 😭`). Pindah 5 video ke bawah (`shorts-3440-nav-down5.png`) terus balik lagi ke atas (`shorts-3440-nav-up3.png`), komentarnya ikut ganti sendiri mulus tanpa harus klik buka lagi!"

### Kenyamanan Mata & Leher (Sesi 20 Menit)
> "Buat maraton 20 menit sambil ketawa-ketiwi baca komen, **nyaman banget buat mata sama leher!** Nggak ada lagi gerakan tengok kanan-kiri ekstrem. Tombol Like, Comment, Save, Share juga nempel pas di sebelah video, gampang dijangkau mouse. Di mode terang (`shorts-3440-light.png`) juga enak dilihat, nggak bikin mata silau kayak lautan putih kosong di `baseline-native-shorts-3440-light.png`."

### Evaluasi Live Reel Filmstrip & Story Card
> "Aku suka banget konsep **klik balik di Filmstrip** (`shorts-3440-nav-down5.png`, `shorts-3440-nav-up3.png`)! Aku kan tipe yang tangannya cepet banget scroll, kadang udah lewat 2 klip baru kepikiran 'eh tadi klip apa ya yang lucu?'. Sekarang tinggal klik aja kartu `-1` atau `-2` yang udah ada judulnya, langsung balik! Dan pas klik kartu `+1` buat langsung lompat ke klip K-pop yang kelihatan menarik di thumbnail (`shorts-3440-filmstrip-click-next.png`), rasanya seru kayak lagi milih antrean klip.
>
> **Eh tapi kok ada beberapa hal yang bikin aku ngerasa masih agak nanggung:**
> 1. **Kotak kiri (Story Card) melompong gede banget pas nonton Shorts hiburan!** Lihat deh di `shorts-3440-filmstrip-click-next.png` (klip `Drakor Dose`) — deskripsinya kan cuma 2 baris + list credit pendek, alhasil **lebih dari separuh kotak kiri cuma ruang item kosong nggak ada isinya!** Padahal jujur aja, 70% Shorts yang aku tonton (meme, klip lucu, dance, K-pop) deskripsinya malah sering cuma 1 baris hashtag `#shorts #fyp` doang. Kalau kotaknya setinggi layar begitu terus, jadinya boros banget satu kolom kiri buat ruang kosong.
> 2. **Pas komentar aku tutup (`shorts-3440-close-comments-closed.png`), tampilannya jadi aneh banget berat sebelah!** Kadang kalau lagi nonton klip yang komennya *toxic* atau *spoiler*, aku klik `✕` buat nutup komen. Eh ternyata sisi kanan layar langsung jadi lobang item raksasa ±1.200px, sementara kiri tetap penuh kotak tinggi. Rasanya kayak sebelah kanan halaman belum selesai *loading* gitu.
> 3. **Di Filmstrip, tulisan `Up next` berulang-ulang di semua kartu berikutnya (`shorts-3440.png`) terasa agak berantakan dan kurang informatif**, apalagi kartu ujung kanan (`+6` di `shorts-3440.png`, `+2` di `shorts-3440-nav-down5.png`) kepotong setengah kayak salah ukuran. Kalau pas thumbnail-nya agak gelap atau nge-blur (`+1` di `shorts-3440-filmstrip-click-next.png`), aku jadi cuma nebak-nebak itu video apa."

### Popup
> "Popup-nya (`popup-dark.png`, `popup-light.png`) simpel dan rapi. Suka banget Shorts ada tombolnya sendiri, jadi nggak nyampur sama pengaturan video biasa. Cuma tulisan `Active on this tab` agak terlalu nempel sama keterangan tombol ketiga."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **9** | **8** | **8** | **8** | **8** |

---

## 3. Pak Budi (45, Pekerja Kantoran — Non-Teknis)
*Sesi 20 menit: membuka tautan Shorts edukasi/berita/tips yang dikirim istri & grup WhatsApp keluarga di mode terang (`shorts-3440-light.png`), membaca penjelasan sumbernya, kadang menutup komentar agar tenang, lalu mengecek popup (`popup-light.png`).*

### Kesan Pertama & Perbandingan BEFORE vs AFTER
> "Wah, kalau dibandingkan tampilan YouTube biasa di mode terang (`baseline-native-shorts-3440-light.png`), ini jauh lebih rapi dan tidak menyilaukan mata! Dulu tiap kali saya buka tautan video pendek dari grup WA keluarga, layar monitor lebar saya isinya putih kosong semua di kiri-kanan, sementara judul videonya kepotong titik-titik di pojok kiri bawah. Saya bahkan tidak tahu cara membaca keterangan lengkapnya.
>
> Nah di tampilan baru ini (`shorts-3440-light.png`), saya **senang sekali judul lengkap dan penjelasan videonya langsung terpampang jelas di sebelah kiri** — lengkap dengan sumber pasalnya (`Law No. 22 of 2009...`). Hurufnya juga cukup besar dan jelas untuk mata kacamata plus saya, sementara videonya di tengah bersih, teks di dalam video tidak ketutup apa-apa."

### Yang Bikin Pak Budi Bingung & Kurang Sreg
> "Tapi jujur saja, setelah saya pakai sekitar 15–20 menit buat klik beberapa video lanjutannya, **saya agak bingung di beberapa bagian**:
> 1. **Saya sempat bingung cari tombol panah bawah (`↓`) buat pindah ke video berikutnya!** Saya kan jarang pakai tombol panah di keyboard, biasanya selalu pakai mouse. Di YouTube biasa (`baseline-native-shorts-3440-light.png`), ada tombol bulat `↓` yang cukup besar di kanan. Di sini tombol itu hilang! Ternyata dipindah jadi dua bulatan kecil abu-abu (`↑` `↓`) di pojok atas kotak bawah kiri (`shorts-3440-light.png`). Kecil sekali dan agak samar warnanya, saya sempat cari-cari dulu.
> 2. **Kotak bawah kiri bertuliskan `Reel Filmstrip #1` itu istilahnya membingungkan buat orang awam seperti saya.** 'Reel Filmstrip' itu apa ya? Kedengaran seperti istilah roll film kamera zaman dulu atau Instagram. Terus angka `#1` di sebelahnya maksudnya apa, episode 1? Gambar-gambar kecil di dalamnya juga terlalu kecil untuk mata saya, di bawahnya semua tertulis `Up next` terus-terusan, yang paling kanan (`+6`) terpotong separuh, dan tulisan tombol `↑ ↓ Navigate Space Pause M Mute C Captions` di paling bawah terlalu mungil untuk dibaca tanpa menyipit.
> 3. **Begitu saya klik `✕` untuk menutup komentar (`shorts-3440-close-comments-closed.png`), layar jadi miring sebelah!** Saya kan kadang malas baca komentar netizen yang ribut saat nonton tips dari keluarga. Untungnya di sini ada tombol `✕` (ini bagus, lebih enak daripada halaman video biasa). Tapi begitu ditutup, sisi kanan monitor langsung kosong melompong lebar sekali sementara sisi kiri tetap ada kotak besar. Kelihatan agak janggal, seperti ada yang error. Lalu kalau saya mau buka komentarnya lagi, tidak ada tulisan 'Buka komentar' di ruang kosong kanan — saya harus ingat untuk klik ikon balon kecil bertuliskan `127` di samping video.
> 4. **Di mode terang (`shorts-3440-light.png`), di paling bawah tengah video ada garis hitam tebal nongol** sedikit dari video berikutnya. Di layar serba putih, garis hitam pendek di bawah itu agak mengganggu mata, plus bagian bawah kotak keterangan kiri cukup banyak putih kosongnya kalau keterangannya pendek."

### Evaluasi Popup 3-Sakelar (`popup-light.png`)
> "Untuk ukuran jendelanya tetap ringkas dan enak dilihat, dan saya **sangat menghargai tombol Shorts dipisah sendiri** — jadi kalau suatu hari saya merasa bingung di Shorts, saya bisa mematikan tampilan Shorts-nya saja tanpa mengubah tampilan video YouTube biasa.
>
> **Cuma bahasanya di tombol ketiga agak balik bikin garuk kepala lagi.** Waktu pembaruan sebelumnya saya senang sekali karena istilah aneh sudah diganti bahasa sehari-hari. Tapi sekarang di tombol ketiga (`popup-light.png`) muncul lagi kata **`Shorts Studio layout`** dengan keterangan **`Story, Reel Filmstrip, and comments beside Shorts`**. Buat saya, kata 'Story' itu kan biasanya status WhatsApp/Instagram, dan 'Reel Filmstrip' saya tidak paham maksudnya apa. Kenapa tidak pakai bahasa polos saja seperti *'Description, next Shorts, and comments'*? Selain itu, tulisan **`Active on this tab`** jaraknya masih mepet sekali ke keterangan tombol ketiga dengan warna abu-abu yang sama persis — sepintas saya kira itu masih sambungan penjelasan tombol ketiga, bukan status ekstensi."

| First Impression | Comfort | Clarity | Innovation / Usefulness | **Overall** |
|---|---|---|---|---|
| **7** | **7** | **6** | **7** | **7** |

---

## Top 5 Pain Points / Polish Opportunities

| # | Masalah UX / Peluang Polish | Dampak ke Persona | Bukti Screenshot |
|---|---|---|---|
| **1** | **Ruang kosong besar di Story Card saat deskripsi pendek/sedang + hilangnya petunjuk scroll saat deskripsi panjang di layar pendek.** Karena Story Card selalu dipaksa meregang mengisi sisa tinggi kolom kiri, pada Short berdeskripsi singkat/menengah **45–55%+ area kotak kiri kosong melompong** (akan makin ekstrem 70–80% pada Shorts meme/hiburan tanpa deskripsi). Sebaliknya di viewport pendek (`2560×950`), teks panjang terpotong mentah di tengah kalimat (`...not real brands or`) tanpa scrollbar/fade yang jelas terlihat. | Nadia, Raka, Pak Budi | `shorts-3440-filmstrip-click-next.png`, `shorts-3440-nav-up3.png`, `shorts-3440.png`, `shorts-3440-light.png`, `shorts-2560.png` |
| **2** | **Tampilan sangat berat sebelah (lopsided) saat panel komentar ditutup (`✕`), tanpa tombol "Buka komentar" yang jelas.** Menutup komentar meninggalkan jurang kosong ±1.200px di sisi kanan sementara kolom kiri tetap penuh kotak tinggi, sehingga halaman terasa pincang/seperti gagal muat. Pengguna awam juga tidak melihat petunjuk jelas di ruang kanan untuk membuka kembali komentar (harus menemukan ikon `127` di action rail). | Pak Budi, Nadia, Raka | `shorts-3440-close-comments-closed.png` |
| **3** | **Kartu `Up next` di Live Reel Filmstrip repetitif, kartu ujung kanan terpotong mentah, dan rentan thumbnail hitam.** Semua kartu yang belum ditonton mengulang label `"Up next"` 5–6 kali berturut-turut (padahal sudah ada badge `+1`, `+2`, dst.), kartu paling kanan (`+6`/`+5`/`+2`/`+4`) terpotong separuh tanpa gradasi fade atau panah geser horizontal, dan Short dengan frame awal hitam tampil sebagai kotak hitam polos tanpa info. | Raka, Nadia, Pak Budi | `shorts-3440.png`, `shorts-3440-light.png`, `shorts-3440-nav-down5.png`, `shorts-2560.png`, `shorts-2400.png`, `shorts-5120.png` (`+5` hitam pekat) |
| **4** | **Friksi kejelasan untuk pengguna awam: jargon `"Story"` / `"Reel Filmstrip"` / `"#1"`, tombol `↑ ↓` mengecil & pindah ke kiri, dan status popup terlalu mepet.** Istilah non-awam muncul kembali di UI Filmstrip dan deskripsi sakelar ke-3 popup; tombol panah `↓` besar native di kanan hilang dan menyusut jadi ikon kecil samar di header kiri (menyulitkan pengguna mouse); baris `"Active on this tab"` di popup terlalu rapat dan sewarna dengan hint toggle ke-3; teks pintasan keyboard di bawah Filmstrip terlalu kecil untuk mata kacamata plus. | Pak Budi (utama), Nadia | `popup-light.png`, `popup-dark.png`, `shorts-3440-light.png`, `shorts-3440.png` vs `baseline-native-shorts-3440-light.png` |
| **5** | **URL di deskripsi tampil sebagai teks putih polos (tidak terlihat bisa diklik) + sisa pinggiran video Short berikutnya ngintip di bawah player tengah.** URL seperti `https://howcome.id/episode/63-emas-batangan` tidak berwarna biru/terlihat sebagai tautan (berbeda dengan hashtag biru di bawahnya), mengurangi nilai bagi penonton tutorial/tech; di bawah player tengah juga masih tampak potongan tipis Short berikutnya (paling mencolok garis hitam tebal di mode terang & putih terang saat komentar ditutup) yang merusak garis bawah simetris 3 kolom. | Raka (utama), Pak Budi | `shorts-3440-nav-down5.png`, `shorts-3440.png`, `shorts-3440-light.png`, `shorts-3440-close-comments-closed.png`, `shorts-3440-nav-up3.png`, `shorts-5120.png` |

---

## Top 3 Delights

| # | Hal yang Paling Disukai Pengguna | Siapa | Bukti Screenshot |
|---|---|---|---|
| **1** | **Panggung 9:16 100% bersih di poros mata + komentar selalu terbuka tepat di sampingnya (0 jurang 936px, 0 timpa subtitle).** Lompatan kualitas paling terasa dibanding YouTube asli: 7–8 komentar langsung terbaca berdampingan sambil menonton video tanpa menoleh jauh dan tanpa metadata menutupi subtitle, serta sinkron mulus tiap pindah Short. | Nadia, Raka, Pak Budi | `shorts-3440.png`, `shorts-3440-light.png`, `shorts-3440-filmstrip-click-next.png`, `shorts-3440-nav-down5.png` vs `baseline-native-shorts-3440.png` & `baseline-native-shorts-3440-comments.png` |
| **2** | **Judul penuh & deskripsi lengkap selalu siap dibaca di kiri + riwayat tontonan (*watched history*) di Filmstrip yang bisa diklik balik 1×.** Tidak perlu lagi membuka menu `...` (yang dulu menutup komentar) untuk membaca referensi/sumber; saat tidak sengaja kelewat scroll, kartu `-1` s.d. `-4` menampilkan thumbnail sekaligus judul asli Short yang sudah ditonton sehingga langsung bisa diklik balik. | Raka, Nadia, Pak Budi | `shorts-3440.png`, `shorts-3440-nav-down5.png`, `shorts-3440-nav-up3.png`, `shorts-3440-filmstrip-click-next.png` |
| **3** | **Adaptif di semua lebar ultrawide (`2400`–`5120`), mode terang/gelap native, toggle sidebar mini, dan sakelar popup terpisah khusus Shorts.** Tidak ada tabrakan kolom atau overflow horizontal bahkan di ambang `2400px`; di monitor 49" (`5120px`) studio tetap tenang terpusat di depan mata; mode terang mengikuti token YouTube bersih; dan pengguna bisa menyalakan/mematikan Shorts Studio secara independen dari Watch. | Raka, Pak Budi, Nadia | `shorts-2400.png`, `shorts-2560.png`, `shorts-5120.png`, `shorts-3440-light.png`, `shorts-3440-guide-toggle-mini.png`, `popup-dark.png`, `popup-light.png` |

---

## Catatan Ringkas per Resolusi & Kondisi Uji

- **`3440×1300` Dark & Light** (`shorts-3440.png`, `shorts-3440-light.png`): Proporsi 3 kolom sangat seimbang dan tenang; warna tema gelap/terang sangat menyatu dengan YouTube. PR utama di tinggi 1300px adalah ruang kosong Story Card saat deskripsi pendek dan sisa intipan video berikutnya di tepi bawah tengah.
- **`2560×950` & `2400`** (`shorts-2560.png`, `shorts-2400.png`): Paling padat dan nyaris tanpa margin terbuang — justru di `2560×950` Story Card terlihat paling pas terisi penuh (namun butuh indikator scroll/fade saat teks terpotong di bawah). Tidak ada overflow di ambang `2400px`.
- **`5120×1340` (32:9 Super Ultrawide)** (`shorts-5120.png`): Studio terpusat dengan sangat nyaman di zona pandang utama (tepat secara ergonomi leher), dengan margin hitam tenang di kedua sisi.
- **Toggle Left Guide Mini** (`shorts-3440-guide-toggle-mini.png`): Transisi ke rail 72px sangat bersih; studio 3 kolom otomatis kembali seimbang di tengah tanpa loncatan atau tumpang-tindih.
