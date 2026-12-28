# PRD — UltraWatch: YouTube untuk Monitor Ultrawide

> Versi 1.2 · Pemilik: Orkestrator · Status: Disetujui untuk dibangun
>
> **Changelog 1.2:** chat & komentar satu lebar (720/800); deskripsi VOD di atas kolom 2; gate `/watch` + `/live/<id>`; fallback layout tak dikenal; popup bahasa awam.
>
> **Changelog 1.1 (dari kritik Designer, disetujui Orkestrator):** (1) komentar di kolom Context = kotak berbatas tinggi, bukan infinite; (2) kolom 2 tidak disembunyikan saat komentar nonaktif → empty state; (3) kolom 2 maks 720px (komentar) / 560px (chat), F7: 800/640; (4) tinggi blok meta tetap 116px; (5) gate aktif = media query CSS `(min-width: 2300px) and (min-aspect-ratio: 2/1)`. Detail angka: `docs/design-spec.md`.
> Prinsip: **compact, tenang, tidak overengineering.** Kalau ragu, pilih solusi yang lebih sederhana.

---

## 1. Masalah

Di monitor ultrawide 34" (3440×1440, viewport browser ±3440×1300), halaman nonton YouTube terasa **boros dan melelahkan**:

| # | Gejala | Dampak ke perasaan user |
|---|---|---|
| P1 | Komentar ada di bawah video. Untuk membaca harus scroll halaman. | Video hilang dari layar saat membaca komentar → "nonton jadi kepotong". |
| P2 | Layout dua kolom default menyisakan ruang kosong/tidak proporsional; video terlalu besar atau mengambang. | Mata harus bolak-balik jauh kiri-kanan; terasa "kosong" dan tidak premium. |
| P3 | Deskripsi, komentar, rekomendasi bertumpuk vertikal dalam satu aliran scroll. | Satu scroll menggeser semuanya; tidak bisa baca komentar sambil lirik rekomendasi. |
| P4 | Livestream: chat pendek/terjepit, video & chat tidak terasa satu kesatuan. | Ikut live chat terasa sempit padahal layar sangat lebar. |

Akar masalah: **YouTube mendesain untuk aliran vertikal (16:9), padahal ultrawide unggul di ruang horizontal.**

## 2. Tujuan & Non-Tujuan

### Tujuan (MVP)
- G1 — **Video tidak pernah keluar dari layar** di halaman nonton.
- G2 — **Komentar / live chat terbaca berdampingan dengan video**, tanpa scroll halaman.
- G3 — **Semua info penting terlihat dalam satu layar**: video, judul, channel+aksi, percakapan, rekomendasi.
- G4 — Berlaku untuk **video biasa, livestream, premiere, dan replay live (chat replay)**.
- G5 — Bisa dimatikan seketika; saat mati, YouTube kembali 100% asli.

### Non-Tujuan (sengaja TIDAK dikerjakan)
- Mengubah Home, Search, Subscriptions, Shorts, Studio.
- Mengubah player (kontrol, overlay, iklan), mode Theater, Fullscreen, dan Miniplayer → **tetap native**.
- Tema/warna kustom, fitur sosial baru, pemblokir iklan, analitik.
- Pengaturan rumit (slider ukuran, preset banyak). Maksimal 2 toggle.

## 3. Konsep Desain: "Cockpit Layout"

Halaman nonton dipecah menjadi **3 kolom yang masing-masing punya peran jelas**, semuanya setinggi layar:

```
┌──────────────────────────── masthead YouTube (tetap) ────────────────────────────┐
│ ┌─────────────── KOLOM 1: STAGE ───────────────┐ ┌─ KOLOM 2 ──┐ ┌─ KOLOM 3 ──┐ │
│ │                                               │ │CONVERSATION│ │  CONTEXT   │ │
│ │              VIDEO PLAYER (16:9)              │ │            │ │ deskripsi  │ │
│ │        ukuran ditentukan oleh TINGGI          │ │ komentar   │ │ (collapsed)│ │
│ │                                               │ │   ATAU     │ │ playlist / │ │
│ │                                               │ │ live chat  │ │ panel      │ │
│ ├───────────────────────────────────────────────┤ │            │ │ rekomendasi│ │
│ │ Judul (maks 2 baris)                          │ │ scroll     │ │ scroll     │ │
│ │ Channel · Subscribe        👍 Share Save ...  │ │ sendiri    │ │ sendiri    │ │
│ └───────────────────────────────────────────────┘ └────────────┘ └────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────┘
          tidak ada scroll halaman — tiap kolom samping scroll sendiri
```

### 3.1 Aturan isi kolom (satu aturan, berlaku di semua jenis video)

| Kolom | Peran | Isi |
|---|---|---|
| 1 · Stage | Menonton | Player, judul, baris channel + tombol aksi. **Tidak scroll.** |
| 2 · Conversation | Ngobrol | **Live chat jika ada** (live, premiere, chat replay); jika tidak → komentar. Mode komentar: kartu deskripsi (collapsed) di paling atas, lalu komentar. Chat ditutup user → kartu native 'Live chat · Open panel' di atas kolom. Jika keduanya tidak ada → empty state. |
| 3 · Context | Menjelajah | Urutan dari atas: deskripsi (hanya mode chat) → shelf merch/info panel → playlist/engagement panel → komentar (hanya replay) → rekomendasi. |

### 3.2 Aturan ukuran (logika inti)

```
H_avail  = tinggi viewport − tinggi masthead − gap
H_video  = H_avail − tinggi blok meta (judul + baris channel)
W_video  = H_video × 16/9
W_sisa   = lebar viewport − W_video − gap
Kolom 2  = clamp(400px, ~55% W_sisa, 720px) di semua mode (F7: 800px); tidak lebih dari W_sisa − 360px
Kolom 3  = clamp(360px, sisa,         560px)
```
- Jika `W_sisa` tidak cukup untuk min kolom 2 + kolom 3 → **video mengecil** (lebar dikurangi) sampai cukup.
- Jika `W_sisa` berlebih (mis. 32:9, 5120px) → kolom samping berhenti di batas maksimum, **seluruh grid diletakkan di tengah**; video tidak melebihi batas tinggi.
- Gap konsisten (mengikuti ritme spacing YouTube, ±16–24px).

### 3.3 Kapan aktif

Mode Cockpit aktif **hanya jika semua terpenuhi**:
1. Halaman tonton: URL `/watch` atau `/live/<id>`, dan `ytd-watch-flexy` tampil. Layout YouTube yang tidak dikenali (atribut varian, atau kolom di luar layar setelah aktif) → native.
2. Lebar viewport **≥ 2300px** dan rasio viewport **≥ 2.0** (lebar ÷ tinggi).
3. Bukan Theater, bukan Fullscreen.
4. Toggle ekstensi = ON.

Selain itu → YouTube native, tanpa sisa style. Dievaluasi ulang saat resize, navigasi SPA, dan perubahan mode theater/fullscreen.

> Catatan: 3440px @100% dan 2752px @125% scaling Windows sama-sama lolos. 2560×1080 juga lolos. Monitor 16:9 (termasuk 4K) tidak berubah — itu disengaja.

## 4. Kebutuhan Fungsional

| ID | Kebutuhan | Prioritas |
|---|---|---|
| F1 | Layout Cockpit 3 kolom sesuai §3 di halaman `/watch`. | P0 |
| F2 | Kolom 2 & 3 scroll independen; halaman (document) tidak scroll. Infinite-load komentar/rekomendasi tetap jalan di dalam kolom. | P0 |
| F3 | Aturan isi kolom §3.1 (chat > komentar; context menampung sisanya). | P0 |
| F4 | Aturan ukuran §3.2; player YouTube ikut menyesuaikan ukuran (tanpa letterbox aneh / video terpotong). | P0 |
| F5 | Navigasi SPA YouTube (klik rekomendasi, back/forward, watch→home→watch) tetap benar: tidak ada elemen ganda, komentar video baru termuat, keluar dari `/watch` = native. | P0 |
| F6 | Popup: toggle **Tata letak layar lebar** dan **Tampilkan kolom rekomendasi** (bahasa awam, tanpa angka px/rasio). Perubahan berlaku seketika tanpa reload. Disimpan di `chrome.storage.sync`. | P0 |
| F7 | Saat kolom Context disembunyikan: rekomendasi tidak tampil, kolom 2 melebar sampai maks; deskripsi pindah ke atas kolom 2. | P1 |
| F8 | Tema gelap & terang YouTube sama-sama rapi (pakai CSS variable YouTube, tanpa warna hardcode). | P0 |
| F9 | Scrollbar kolom tipis & tenang, header sortir komentar tetap terlihat (sticky) di kolom 2. | P1 |

## 5. Kebutuhan Non-Fungsional

- **Tidak merusak**: fitur YouTube apa pun yang tidak disebut di PRD harus bekerja seperti asli.
- **Ringan**: tanpa polling interval; observer DOM dibatasi cakupannya; tidak ada layout jank yang terlihat saat navigasi.
- **Aman & minimal**: Manifest V3, izin hanya `storage` + content script di `https://www.youtube.com/*`. Tanpa remote code, tanpa network request.
- **Tahan perubahan YouTube**: selector terpusat di satu tempat; jika elemen kunci tidak ditemukan → ekstensi diam (fallback native), bukan rusak. Setelah aktif, cek geometri sekali; gagal → native + 1 log.
- **Sederhana**: CSS sebagai mesin utama, JS hanya untuk: deteksi kondisi aktif, memindahkan node seperlunya, sinkron toggle, trigger resize player.

## 6. Kriteria Lulus (Acceptance)

Diuji di viewport **3440×1300** (dan sekunder **2560×950**), tema gelap & terang.

| ID | Skenario | Lulus jika |
|---|---|---|
| A1 | Buka video biasa | Tanpa scroll halaman terlihat: video utuh, judul, baris channel+aksi, ≥ 4 komentar, ≥ 4 rekomendasi. |
| A2 | Scroll komentar 50+ item | Video tetap terlihat & diputar; komentar tambahan termuat di kolom 2. |
| A3 | Buka livestream | Live chat mengisi kolom 2 setinggi ≥ 90% (viewport − masthead); video + chat + rekomendasi terlihat bersamaan. |
| A4 | Buka replay live dengan chat replay | Chat di kolom 2, komentar di kolom 3 (di atas rekomendasi). |
| A5 | Klik 10 rekomendasi berturut-turut + back/forward | Layout tetap benar, tidak ada duplikasi node, komentar sesuai video. |
| A6 | Theater / Fullscreen / Miniplayer | Perilaku native YouTube, keluar dari mode itu → Cockpit kembali benar. |
| A7 | Toggle OFF dari popup | Kembali ke layout asli YouTube seketika tanpa reload; ON lagi → Cockpit seketika. |
| A8 | Viewport 1920×1080 atau window di-snap setengah layar | Tidak ada perubahan apa pun dari ekstensi. |
| A9 | Konsol browser | Tidak ada error dari ekstensi. |
| A10 | Video dengan komentar dimatikan / video playlist / chapters dibuka | Tidak ada area kosong rusak; playlist & panel muncul di kolom 3. |

## 7. Struktur Proyek

```
/docs/PRD.md               ← dokumen ini (sumber kebenaran)
/docs/design-spec.md       ← spesifikasi visual detail (Designer Agent)
/docs/dom-map.md           ← peta DOM YouTube terkini (DOM Scout)
/docs/agents/              ← definisi peran tiap agent
/extension/                ← kode ekstensi (load unpacked dari sini)
/qa/                       ← laporan QC, persona, backlog, screenshot
```

## 8. Alur Kerja Tim Agent

```
PRD ─► [DOM Scout] + [UI/UX Designer] ─► [Engineer] ─► [Visual Verifier]
                                              ▲               │
                                              │               ▼
                           [Upgrade Strategist] ◄── [QC] + [Persona Panel]
```
Iterasi berhenti jika semua kriteria P0 + A1–A10 lulus dan Persona Panel memberi skor rata-rata ≥ 8/10, atau setelah 3 putaran (sisa temuan masuk backlog).
