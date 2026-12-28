# Panduan Roadmap Publikasi — WidePane (GitHub & Chrome Web Store)

Dokumen ini adalah panduan langkah demi langkah untuk membawa **WidePane** (`v1.2.0`) dari tahap siap-pakai di lokal hingga **live di GitHub (Open Source)** dan **Chrome Web Store**.

```mermaid
flowchart LR
    P1["Fase 1 ✅<br/>Branding, Ikon & i18n"] --> P2["Fase 2<br/>Push Repo GitHub"]
    P2 --> P3["Fase 3<br/>GitHub Pages Privacy"]
    P3 --> P4["Fase 4<br/>Submit ke CWS"]
    P4 --> P5["Fase 5<br/>Rilis & Maintenance"]
```

---

## Fase 1 — Finalisasi Brand, Ikon Crimson-Coral & Lokalisasi (`✅ SELESAI`)

Seluruh persiapan kode, branding, dan dokumentasi untuk **WidePane** sudah diselesaikan:

- [x] **Nama & Copy Listing Final:**
  - Brand: **WidePane**
  - CWS Title: `WidePane — Ultrawide Layout for YouTube` *(39/75 karakter, patuh trademark Google/YouTube)*
  - CWS Short Description: `Watch YouTube videos and Shorts side by side with comments, live chat, and descriptions in a calm ultrawide layout.` *(115/132 karakter)*
- [x] **Ikon Crimson-Coral Berstandar CWS:** `extension/icons/icon-{16,48,128}.png` dan `store-assets/icon-proposal-128.png` memakai aksen **Crimson-Coral** independen (squircle 96×96 dengan margin transparan 16px di kanvas 128×128, anti-aliased).
- [x] **Dual-Language Popup (`chrome.i18n`):** `default_locale: "en"` dengan `extension/_locales/en/messages.json` (English) dan `extension/_locales/id/messages.json` (Bahasa Indonesia), mencakup 3 sakelar (Ultrawide layout, Show recommendations column, Shorts wide layout) serta label antarmuka Shorts.
- [x] **Manifest & Packager:** `minimum_chrome_version: "123"`, resolusi `__MSG_*__`, serta verifikasi `_locales/**` sudah aktif di `extension/manifest.json`, `tools/pack-cws.mjs`, dan `.github/workflows/ci.yml`.
- [x] **Dokumentasi & Placeholder Final:** Seluruh file (`README.md`, `LICENSE`, `CONTRIBUTING.md`, `PRIVACY.md`, `docs/privacy.html`, `CHROMEWEBSTORE.md`, `.github/ISSUE_TEMPLATE/bug_report.md`) sudah diisi dengan metadata `Fahrurrozy27`, repo `https://github.com/Fahrurrozy27/widepane`, dan kontak `ilmifahrurrozynur@gmail.com`.

> **Langkah manual yang tersisa hanya Fase 2, 3, dan 4 di bawah ini.**

---

## Fase 2 — Push ke Public Repository GitHub (`Fahrurrozy27/widepane`)

1. **Buat repository baru di GitHub** (jika belum dibuat):
   - Buka https://github.com/new
   - Owner: **`Fahrurrozy27`** · Repository name: **`widepane`**
   - Visibility: **Public** (wajib agar GitHub Pages gratis & komunitas bisa ikut berkontribusi).
   - Jangan centang *"Add a README"* atau *"Add .gitignore"* (kita sudah memilikinya di lokal).
2. **Regenerasi aset & paket ZIP final sebelum push** (jika baru saja memperbarui kode/screenshot):
   ```powershell
   node tools/make-store-assets.mjs
   node tools/pack-cws.mjs
   ```
   Pastikan `dist/widepane-v1.2.0.zip` berhasil terbentuk dengan 0 error.
3. **Inisialisasi Git & Push dari folder proyek**:
   ```powershell
   git init -b main
   git status
   ```
   > **Cek `git status` sebelum commit:** pastikan `qa/harness/node_modules/`, `dist/`, dan file metrik QA (`qa/metrics.json`, `qa/shorts-metrics.json`, dll.) **tidak ikut**, sedangkan `store-assets/*.png` dan `docs/privacy.html` **ikut ter-commit** agar gambar preview tampil di `README.md` dan GitHub Pages bisa menayangkan kebijakan privasi.
   ```powershell
   git add .
   git commit -m "feat: WidePane v1.2.0 Watch + Shorts ultrawide release"
   git remote add origin https://github.com/Fahrurrozy27/widepane.git
   git push -u origin main
   ```
4. **Verifikasi GitHub Actions CI**:
   - Buka tab **Actions** di `https://github.com/Fahrurrozy27/widepane/actions`.
   - Pastikan workflow **`CI — Extension Validation`** berstatus hijau (validasi `manifest.json`, `_locales/{en,id}/messages.json` parity, sintaks JS, nol UTF-8 BOM/mojibake, dan smoke test packaging `dist/widepane-v1.2.0.zip`).
5. *(Opsional)* Buat **GitHub Release `v1.2.0`** dan lampirkan `dist/widepane-v1.2.0.zip` untuk pengguna yang ingin instalasi manual.

---

## Fase 3 — Aktifkan GitHub Pages untuk URL Privacy Policy Live

Chrome Web Store mewajibkan URL kebijakan privasi yang dapat diakses publik tanpa login dan sesuai dengan data yang dideklarasikan (termasuk `chrome.storage.sync`).

1. Di repository `https://github.com/Fahrurrozy27/widepane`, buka **Settings → Pages**.
2. Pada bagian **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` · **Folder:** `/docs`
   - Klik **Save**.
3. Tunggu 1–2 menit hingga GitHub selesai build, lalu uji alamat kebijakan privasi Anda di jendela **Incognito**:
   ```text
   https://fahrurrozy27.github.io/widepane/privacy.html
   ```
4. Pastikan halaman terbuka normal (**HTTP 200**), tampil rapi di mode terang/gelap, dan menampilkan brand **WidePane**, publisher **Fahrurrozy27**, serta email kontak `ilmifahrurrozynur@gmail.com`.

---

## Fase 4 — Daftar Akun Developer & Submit ke Chrome Web Store

### 4.1 Registrasi Chrome Web Store Developer (Sekali Bayar)
1. Buka **Chrome Web Store Developer Dashboard**: https://chrome.google.com/webstore/devconsole
2. Login dengan akun Google Anda (pastikan **2-Step Verification / 2FA** aktif).
3. Bayar biaya pendaftaran developer sekali bayar sebesar **\$5 USD** (kartu debit/kredit berlogo Visa/Mastercard/JCB yang mendukung transaksi online internasional).
4. Masuk ke tab **Account** → isi **Contact email** `ilmifahrurrozynur@gmail.com` → klik link verifikasi di inbox Anda, dan pilih deklarasi **Non-trader** (DSA Uni Eropa) karena WidePane adalah ekstensi gratis open-source tanpa monetisasi.

### 4.2 Bangun Paket ZIP Bersih
Jalankan skrip packager dari root proyek:
```powershell
node tools/pack-cws.mjs
```
Pastikan file **`dist/widepane-v1.2.0.zip`** hanya berisi file runtime dari `extension/` (`manifest.json`, `content.js`, `content.css`, `shorts.js`, `shorts.css`, `_locales/en/messages.json`, `_locales/id/messages.json`, `icons/*`, `popup/*`) — tanpa `README.md`, tanpa `node_modules/`, tanpa `qa/`, dan tanpa `.git/`.

### 4.3 Upload & Isi Listing di Dashboard
1. Klik **New Item** → unggah **`dist/widepane-v1.2.0.zip`**.
2. **Store Listing**:
   - Copy-paste **Extension Name**, **Short Description**, **Detailed Description**, **Category** (`Productivity`), dan **Primary Language** (`English`) dari `CHROMEWEBSTORE.md`.
   - **Store Icon:** unggah `store-assets/icon-proposal-128.png` (128×128 PNG dengan margin transparan 16px, cocok 1:1 dengan ikon di dalam ZIP).
   - **Screenshots** (1280×800, 24-bit RGB PNG tanpa alpha): unggah kelima gambar berurutan:
     1. `store-assets/screenshot-1-cockpit-3440.png`
     2. `store-assets/screenshot-2-before-after.png`
     3. `store-assets/screenshot-3-livestream.png`
     4. `store-assets/screenshot-4-light-and-controls.png`
     5. `store-assets/screenshot-5-shorts.png`
   - **Small Promo Tile** (440×280, 24-bit RGB PNG tanpa alpha): unggah `store-assets/promo-small-440x280.png`.
   - **Homepage URL:** `https://github.com/Fahrurrozy27/widepane`
   - **Support URL:** `https://github.com/Fahrurrozy27/widepane/issues`
3. **Privacy Practices**:
   - Copy-paste **Single Purpose Statement** dari `CHROMEWEBSTORE.md`.
   - Copy-paste **Permission Justifications** (`storage` dan akses host `https://www.youtube.com/*`) dari `CHROMEWEBSTORE.md`.
   - Jawab **No** pada seluruh 9 kategori pengumpulan data pribadi/sensitif dan centang 3 sertifikasi Data Use sesuai `CHROMEWEBSTORE.md`.
   - Tempel **Privacy Policy URL**: `https://fahrurrozy27.github.io/widepane/privacy.html`.
   - Tempel **Testing Instructions for Chrome Web Store Reviewers** (`3440 × 1300` di Chrome DevTools Responsive Mode) dari `CHROMEWEBSTORE.md` agar reviewer tidak keliru mengira ekstensi tidak aktif di layar 16:9!
4. **Distribution**:
   - Visibility: **Public** · Regions: **All regions**.
   - *(Tips)* Pilih **Publish automatically after review** atau **Deferred publishing** jika ingin menekan tombol rilis manual setelah disetujui.
5. Klik **Submit for Review**.
   - Estimasi review submission pertama: **1–3 hari kerja** (update versi berikutnya biasanya < 24 jam).

---

## Fase 5 — Bagikan & Maintenance Pasca-Rilis

1. **Update `README.md` setelah disetujui CWS**:
   - Ganti badge *"Chrome Web Store — Coming Soon"* menjadi link langsung ke halaman Chrome Web Store WidePane.
2. **Bagikan ke komunitas pengguna Ultrawide**:
   - Bagikan gambar Before/After (`store-assets/screenshot-2-before-after.png`) — visual ini langsung menjelaskan manfaat dalam 1 detik!
   - Kanal yang relevan: `r/ultrawidemasterrace`, `r/chrome`, komunitas desk setup / monitor ultrawide Indonesia, X/Twitter, dan Product Hunt (opsional).
3. **Rutinitas maintenance saat YouTube mengubah DOM**:
   - Pantau tab **GitHub Issues** (`https://github.com/Fahrurrozy27/widepane/issues`) — pengguna dipandu oleh `.github/ISSUE_TEMPLATE/bug_report.md` untuk menyertakan resolusi, scaling OS, dan log konsol `[WidePane]`.
   - Perbarui selector terpusat `SEL` di `extension/content.js` atau `extension/shorts.js`.
   - Jalankan pengujian otomatis:
     ```powershell
     cd qa\harness
     node verify.mjs
     node check.mjs
     node verify-shorts.mjs
     node check-shorts.mjs
     ```
   - Naikkan `version` di `extension/manifest.json` (contoh: `1.2.0` → `1.2.1`), catat riwayat perubahan di `CHROMEWEBSTORE.md`, jalankan `node tools/pack-cws.mjs`, lalu unggah ZIP baru (`dist/widepane-v1.2.1.zip`) ke tab **Package** di Chrome Web Store Developer Dashboard.
