# Tim Agent Launch — GitHub & Chrome Web Store

Orkestrator membagi persiapan publikasi menjadi 3 spesialis yang berjalan paralel (model: **Gemini Neon XHigh**), lalu menyatukan hasilnya untuk keputusan akhir pemilik proyek.

| Agent | Peran | Output | Standar Lulus |
|---|---|---|---|
| **Brand & Naming Strategist** | Riset tabrakan nama di Chrome Web Store & GitHub, cek aturan trademark YouTube/Google, susun 5 kandidat nama terbaik + arah visual | `docs/launch/branding-and-names.md` | Nama bebas tabrakan, patuh trademark CWS (`<Brand> for YouTube`), judul ≤ 75 karakter, deskripsi singkat ≤ 132 karakter |
| **CWS Publisher & Compliance** | Audit manifest/kode terhadap review checklist CWS, susun `CHROMEWEBSTORE.md`, kebijakan privasi (`PRIVACY.md` + `docs/privacy.html`), dan skrip build ZIP bersih | `CHROMEWEBSTORE.md`, `PRIVACY.md`, `docs/privacy.html`, `tools/pack-cws.mjs`, `docs/launch/cws-compliance-audit.md` | Nol jargon teknis di copy store, `chrome.storage.sync` diungkap jujur, ZIP hanya berisi file runtime ekstensi |
| **GitHub & Store Visual Designer** | Siapkan repo open-source kelas profesional (`README.md`, `LICENSE`, `CONTRIBUTING.md`, `.github/`, `.gitignore`) dan generator aset grafis CWS (screenshot `1280×800` & promo tile `440×280`) | `README.md`, `LICENSE`, `CONTRIBUTING.md`, `.github/*`, `tools/make-store-assets.mjs`, `store-assets/*.png` | Dimensi PNG presisi (1280×800 & 440×280, tanpa alpha rusak), visual rapi & akurat terhadap produk nyata |

## Alur Eksekusi
```
[Brand & Naming] + [CWS Compliance] + [GitHub & Visual Assets]
                         │
                         ▼
       User pilih Nama + buat Repo GitHub Public
                         │
                         ▼
   [Finalizer] rename brand → init git & push → build ZIP final → siap upload CWS
```
