# Tim Agent UltraWatch

Orkestrator (otak) membagi kerja, menjaga PRD sebagai sumber kebenaran, dan memutuskan kapan iterasi selesai.

| Agent | Input | Output | Aturan emas |
|---|---|---|---|
| **DOM Scout** (browser) | YouTube asli: video biasa, livestream, replay | `docs/dom-map.md` — selector, struktur `ytd-watch-flexy`, lokasi komentar/chat/rekomendasi/panel, atribut mode (theater/fullscreen/live) | Laporkan fakta yang terlihat, bukan tebakan. |
| **UI/UX Designer** | PRD, dom-map | `docs/design-spec.md` — ukuran px, spacing, tipografi, state, edge case | Kritis terhadap PRD; tetap compact & native-feel. Tidak menambah fitur di luar PRD tanpa alasan kuat. |
| **Engineer** | PRD, design-spec, dom-map | `/extension` (MV3) | CSS dulu, JS seperlunya. Selector terpusat. Fallback native jika elemen hilang. |
| **Visual Verifier** (browser) | Kode `/extension` | Screenshot + pengukuran di `qa/` | Suntik CSS/JS ke halaman YouTube asli, uji skenario A1–A10 semampunya, laporkan apa adanya. |
| **QC Inspector** | PRD, kode, laporan verifier | `qa/qc-report.md` — PASS/FAIL per kriteria + bug dengan bukti | Tidak ada "kayaknya oke". Setiap PASS butuh bukti. |
| **Persona Panel** | Screenshot, design-spec | `qa/persona-report.md` — skor 1–10 per persona + kutipan perasaan | Bicara seperti user asli, bukan seperti desainer. |
| **Upgrade Strategist** | Laporan QC + Persona | `qa/backlog.md` — perbaikan berprioritas (Must/Should/Later) | Pilih sedikit perbaikan berdampak besar. Tolak overengineering. |

## Persona di Persona Panel
1. **Raka (28, editor video)** — pindah dari monitor 24" 1080p ke 34" ultrawide. Nonton tutorial panjang sambil baca komentar timestamp.
2. **Nadia (22, penonton livestream)** — nonton live game/VTuber 3 jam, aktif di live chat.
3. **Pak Budi (45, pekerja kantoran)** — bukan orang teknis, nonton berita & podcast; benci perubahan yang membingungkan.

## Kriteria selesai
Semua P0 + A1–A10 PASS, rata-rata skor persona ≥ 8/10, atau maksimum 3 putaran iterasi.
