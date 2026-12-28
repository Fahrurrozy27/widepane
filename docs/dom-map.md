# DOM Map — YouTube Watch Page (diamati 2026-12-28)

> Sumber: DOM Scout (browser) pada YouTube asli. Semua halaman memakai **`ytd-watch-flexy`** (bukan `ytd-watch-grid`). Tema gelap: `html[dark]`.

## Struktur inti (mode default)
```
ytd-app > div#content > div#masthead-container > ytd-masthead#masthead   (tinggi 56px)
ytd-page-manager#page-manager > ytd-watch-flexy[role=main][video-id]
├─ div#full-bleed-container > div#player-full-bleed-container   ← dipakai saat THEATER (player pindah ke sini)
└─ div#columns
   ├─ div#primary > div#primary-inner
   │  ├─ div#player > #player-container-outer > #player-container-inner > #player-container
   │  │     > ytd-player#ytd-player > div#container > div#movie_player.html5-video-player
   │  └─ div#below
   │     ├─ div > ytd-watch-metadata.watch-active-metadata
   │     │     #title-row > #title ; #top-row > #owner + #actions ; #bottom-row > #description > #description-inner > ytd-text-inline-expander#description-inline-expander
   │     ├─ div > ytd-comments#comments
   │     └─ (#related kedua, kosong — slot untuk mode satu kolom)
   └─ div#secondary > div#secondary-inner.box
      ├─ div#panels            (engagement panels: chapters, transcript, dll; tersembunyi jika tidak aktif)
      ├─ div#playlist          (tersembunyi jika bukan playlist)
      ├─ div#chat-container > ytd-live-chat-frame#chat > iframe#chatframe   (hanya live / chat replay)
      └─ div#related > ytd-watch-next-secondary-results-renderer
```
Catatan: urutan anak `#secondary-inner` dalam diagram berdasarkan path, bukan urutan DOM pasti — jangan bergantung pada urutan.

## Atribut penting di `ytd-watch-flexy`
| Kondisi | Atribut |
|---|---|
| Default 2 kolom | `default-layout`, `default-two-column-layout`, `is-two-columns_`, `rounded-player` |
| Ukuran window | `flexy-small-window_` / `flexy-large-window_` |
| Ada komentar | `response-has-comments` |
| Live chat ada & terbuka | `live-chat-present-and-expanded`, `should-stamp-chat`, `panel-expanded` |
| Theater | `theater`, `full-bleed-player` (hilang: `default-layout`, `default-two-column-layout`, `rounded-player`) |
| Theater + live chat ("squeezeback") | + `fixed-panels`, `is-single-column`, `squeezeback`, `watch-while-panels-active`; `#chat-container` **dipindah YouTube** menjadi anak langsung `#columns`, chat dipin di kanan |
| Fullscreen | (belum diamati — cek `fullscreen` attr / `document.fullscreenElement`) |
| ID video | `video-id="..."` |

## CSS variables inline di `ytd-watch-flexy` (dihitung YouTube via JS)
`--ytd-watch-flexy-sidebar-width`, `--ytd-watch-flexy-max-player-width-wide-screen: 1840px`, `--ytd-watch-flexy-sidebar-min-width: 320px`, `--ytd-watch-flexy-chat-max-height`, `--ytd-watch-flexy-panel-max-height`, `--ytd-watch-flexy-comments-panel-max-height`, `--ytd-watch-flexy-horizontal-page-margin: 16px`, `--ytd-watch-flexy-top-padding: 12px`, `--ytd-watch-flexy-scrollbar-width: 15px`, `--ytd-watch-compact-thumbnail-width: 62.5%`.
→ YouTube menulis ulang nilai ini saat resize; override harus dengan selector CSS yang lebih spesifik/`!important`, bukan inline style.

## Masalah aktual di 3440×1300 (native)
- `#columns` hanya 2232px lebar, **±597px kosong di tiap sisi**.
- Player dibatasi 1840×1035 (cap `max-player-width-wide-screen`).
- Sidebar rekomendasi cuma 360px; komentar mulai di y > 1300 (di luar layar).
- Dengan chat replay: sidebar 700px, chat 1035px tinggi.

## Live chat
- Default: `#secondary-inner > #chat-container > ytd-live-chat-frame#chat[round-background][rounded-container] > iframe#chatframe` (tinggi chat dibatasi `--ytd-watch-flexy-chat-max-height`).
- Chat replay VOD: ada **chat dan komentar** sekaligus (`live-chat-present-and-expanded` + `response-has-comments`).

## URL uji
- Video biasa: https://www.youtube.com/watch?v=dQw4w9WgXcQ
- Live: https://www.youtube.com/watch?v=rFZHOHl-L8A (Lofi Girl 24/7)
- Replay + chat replay: https://www.youtube.com/watch?v=dBs1dwLKG5c

## Batasan alat verifikasi
Browser subagent bisa `setViewportSize(3440,1300)` tetapi **tidak bisa menjalankan JS di halaman** (`page.evaluate` nonaktif). Verifikasi visual ekstensi dilakukan dengan Chrome lokal + `--load-extension` (Puppeteer) bila tersedia.
