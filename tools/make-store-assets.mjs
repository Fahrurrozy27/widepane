// Generates Chrome Web Store visual assets in store-assets/*.png using Puppeteer.
// Usage:
//   node tools/make-store-assets.mjs
//   UW_BRAND="NewBrand" node tools/make-store-assets.mjs
//
// Outputs:
//   store-assets/screenshot-1-cockpit-3440.png        1280x800  (24-bit RGB PNG, opaque)
//   store-assets/screenshot-2-before-after.png        1280x800  (24-bit RGB PNG, opaque)
//   store-assets/screenshot-3-livestream.png          1280x800  (24-bit RGB PNG, opaque)
//   store-assets/screenshot-4-light-and-controls.png  1280x800  (24-bit RGB PNG, opaque)
//   store-assets/screenshot-5-shorts.png              1280x800  (24-bit RGB PNG, opaque)
//   store-assets/promo-small-440x280.png               440x280  (24-bit RGB PNG, opaque)
//   store-assets/icon-proposal-128.png                 128x128  (32-bit RGBA PNG, 16px transparent margin)

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const BRAND = process.env.UW_BRAND || 'WidePane';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shotsDir = path.join(root, 'qa', 'screenshots');
const outDir = path.join(root, 'store-assets');
fs.mkdirSync(outDir, { recursive: true });

// Load Puppeteer from qa/harness/node_modules without duplicating dependencies.
const requireFromHarness = createRequire(path.join(root, 'qa', 'harness', 'package.json'));
const puppeteer = requireFromHarness('puppeteer');

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function loadDataUrl(filename) {
  const full = path.join(shotsDir, filename);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing source screenshot: ${full}`);
  }
  return `data:image/png;base64,${fs.readFileSync(full).toString('base64')}`;
}

// ---------- Pure-Node RGBA -> 24-bit RGB PNG converter (CWS requires no alpha on screenshots/promo) ----------
const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function toOpaqueRgbPng(pngBuf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!pngBuf.subarray(0, 8).equals(sig)) throw new Error('Invalid PNG signature');

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idats = [];

  let off = 8;
  while (off < pngBuf.length) {
    const len = pngBuf.readUInt32BE(off);
    const type = pngBuf.toString('ascii', off + 4, off + 8);
    const data = pngBuf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idats.push(data);
    } else if (type === 'IEND') {
      break;
    }
    off += 12 + len;
  }

  if (bitDepth !== 8) throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);
  if (colorType === 2) return pngBuf; // already 24-bit RGB
  if (colorType !== 6) throw new Error(`Unsupported PNG color type: ${colorType}`);

  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const bpp = 4;
  const srcStride = width * bpp;
  const dstStride = width * 3;
  const rgbRaw = Buffer.alloc((dstStride + 1) * height);

  let prev = new Uint8Array(srcStride);
  let curr = new Uint8Array(srcStride);

  for (let y = 0; y < height; y++) {
    const rowOff = y * (srcStride + 1);
    const filter = inflated[rowOff];
    for (let i = 0; i < srcStride; i++) {
      const raw = inflated[rowOff + 1 + i];
      const a = i >= bpp ? curr[i - bpp] : 0;
      const b = y > 0 ? prev[i] : 0;
      const c = i >= bpp && y > 0 ? prev[i - bpp] : 0;
      let val;
      if (filter === 0) val = raw;
      else if (filter === 1) val = (raw + a) & 0xff;
      else if (filter === 2) val = (raw + b) & 0xff;
      else if (filter === 3) val = (raw + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (raw + paeth(a, b, c)) & 0xff;
      else throw new Error(`Unknown PNG filter: ${filter}`);
      curr[i] = val;
    }

    // Encode row as RGB using Sub filter (type 1) for compact file size.
    const dstOff = y * (dstStride + 1);
    rgbRaw[dstOff] = 1;
    for (let x = 0; x < width; x++) {
      const si = x * 4;
      const di = dstOff + 1 + x * 3;
      const pr = x > 0 ? curr[(x - 1) * 4] : 0;
      const pg = x > 0 ? curr[(x - 1) * 4 + 1] : 0;
      const pb = x > 0 ? curr[(x - 1) * 4 + 2] : 0;
      rgbRaw[di] = (curr[si] - pr) & 0xff;
      rgbRaw[di + 1] = (curr[si + 1] - pg) & 0xff;
      rgbRaw[di + 2] = (curr[si + 2] - pb) & 0xff;
    }

    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // Truecolor RGB (24-bit, no alpha)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(rgbRaw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inspectPng(buf) {
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  const mode = colorType === 2 ? '24-bit RGB (no alpha)' : colorType === 6 ? '32-bit RGBA' : `type-${colorType}`;
  return { width, height, bitDepth, colorType, mode, kb: (buf.length / 1024).toFixed(1) };
}

// ---------- Shared SVG Icon & CSS Design System ----------
function iconGlyphSvg(size = 20, idSuffix = 'a') {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg-${idSuffix}" x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#262C3B"/>
          <stop offset="100%" stop-color="#11141C"/>
        </linearGradient>
        <linearGradient id="stage-${idSuffix}" x1="10" y1="21" x2="50" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF4164"/>
          <stop offset="100%" stop-color="#DC143C"/>
        </linearGradient>
        <linearGradient id="col2-${idSuffix}" x1="55" y1="21" x2="69" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#DCE4F0"/>
        </linearGradient>
        <linearGradient id="col3-${idSuffix}" x1="74" y1="21" x2="86" y2="75" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#9BA8BC"/>
          <stop offset="100%" stop-color="#6B7990"/>
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="94.5" height="94.5" rx="21.5" fill="url(#bg-${idSuffix})" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
      <rect x="10" y="21" width="40" height="54" rx="7" fill="url(#stage-${idSuffix})"/>
      <rect x="55" y="21" width="14" height="54" rx="4.5" fill="url(#col2-${idSuffix})"/>
      <rect x="74" y="21" width="12" height="54" rx="4" fill="url(#col3-${idSuffix})"/>
    </svg>`;
}

const BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: 'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  img {
    display: block;
    image-rendering: -webkit-optimize-contrast;
  }
`;

const DARK_STUDIO_BG = `
  background:
    radial-gradient(640px 420px at 14% 4%, rgba(255, 36, 76, 0.18), transparent 68%),
    radial-gradient(640px 420px at 88% 8%, rgba(56, 189, 248, 0.11), transparent 68%),
    radial-gradient(800px 400px at 50% 108%, rgba(255, 36, 76, 0.09), transparent 70%),
    linear-gradient(180deg, #090C12 0%, #0D111A 52%, #080A0F 100%);
  color: #F8FAFC;
`;

const DARK_GRID_OVERLAY = `
  .bg-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px);
    background-size: 40px 40px;
    mask-image: radial-gradient(ellipse 85% 60% at 50% 25%, #000 30%, transparent 100%);
    pointer-events: none;
  }
`;

function browserBezelCss(theme = 'dark') {
  if (theme === 'light') {
    return `
      .browser {
        position: relative;
        border-radius: 14px;
        background: #FFFFFF;
        border: 1px solid rgba(15, 23, 42, 0.14);
        box-shadow:
          0 28px 64px -18px rgba(15, 23, 42, 0.24),
          0 8px 20px -6px rgba(15, 23, 42, 0.10),
          0 0 0 1px rgba(255, 255, 255, 0.7) inset;
        overflow: visible;
      }
      .browser-clip {
        border-radius: 13px;
        overflow: hidden;
      }
      .browser-bar {
        height: 30px;
        padding: 0 14px;
        background: linear-gradient(180deg, #F8FAFC 0%, #EEF2F7 100%);
        border-bottom: 1px solid rgba(15, 23, 42, 0.08);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .dots { display: flex; gap: 6px; width: 64px; }
      .dot { width: 9px; height: 9px; border-radius: 50%; background: rgba(15, 23, 42, 0.16); }
      .url-pill {
        height: 19px;
        padding: 0 14px;
        border-radius: 999px;
        background: #FFFFFF;
        border: 1px solid rgba(15, 23, 42, 0.09);
        color: #64748B;
        font-size: 10.5px;
        font-weight: 500;
        display: flex;
        align-items: center;
        gap: 6px;
        letter-spacing: 0.01em;
      }
      .toolbar-right {
        width: 64px;
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 6px;
      }
      .ext-btn {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: rgba(255, 36, 76, 0.10);
        border: 1px solid rgba(255, 36, 76, 0.30);
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `;
  }
  return `
    .browser {
      position: relative;
      border-radius: 14px;
      background: #10141D;
      border: 1px solid rgba(255, 255, 255, 0.13);
      box-shadow:
        0 34px 72px -16px rgba(0, 0, 0, 0.78),
        0 0 0 1px rgba(255, 255, 255, 0.05) inset,
        0 0 42px -12px rgba(255, 36, 76, 0.16);
      overflow: hidden;
    }
    .browser-bar {
      height: 30px;
      padding: 0 14px;
      background: linear-gradient(180deg, #1B202C 0%, #141822 100%);
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .dots { display: flex; gap: 6px; width: 64px; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: rgba(255, 255, 255, 0.18); }
    .url-pill {
      height: 19px;
      padding: 0 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.08);
      color: #94A3B8;
      font-size: 10.5px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 6px;
      letter-spacing: 0.01em;
    }
    .toolbar-right {
      width: 64px;
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }
    .ext-btn {
      width: 21px;
      height: 21px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.10);
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `;
}

// ---------- Asset Builders ----------

function htmlScreenshot1(vodImg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      ${DARK_STUDIO_BG}
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 36px 46px 32px;
    }
    ${DARK_GRID_OVERLAY}
    ${browserBezelCss('dark')}
    .header {
      position: relative;
      z-index: 1;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 13px 5px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.055);
      border: 1px solid rgba(255, 255, 255, 0.11);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #E2E8F0;
    }
    .eyebrow .sep { color: rgba(255,255,255,0.28); }
    .eyebrow .tag { color: #FF5C7A; letter-spacing: 0.08em; font-size: 11px; }
    h1 {
      font-size: 46px;
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.032em;
      color: #FFFFFF;
    }
    h1 .accent {
      background: linear-gradient(95deg, #FF4D6D 0%, #FF8599 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .sub {
      font-size: 16.5px;
      font-weight: 450;
      color: #94A3B8;
      letter-spacing: -0.005em;
    }
    .stage-wrap {
      position: relative;
      z-index: 1;
      width: 1188px;
    }
    .browser img.shot {
      width: 100%;
      height: auto;
    }
    .pills {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 9px 18px 9px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.055);
      border: 1px solid rgba(255, 255, 255, 0.11);
      color: #F1F5F9;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .num {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 800;
    }
    .n1 { background: rgba(255, 45, 85, 0.22); color: #FF6B86; border: 1px solid rgba(255, 45, 85, 0.42); }
    .n2 { background: rgba(248, 250, 252, 0.14); color: #F8FAFC; border: 1px solid rgba(248, 250, 252, 0.26); }
    .n3 { background: rgba(148, 163, 184, 0.16); color: #CBD5E1; border: 1px solid rgba(148, 163, 184, 0.30); }
  </style></head><body>
    <div class="bg-grid"></div>
    <div class="header">
      <div class="eyebrow">
        ${iconGlyphSvg(18, 's1a')}
        <span>${esc(BRAND)}</span>
        <span class="sep">·</span>
        <span class="tag">3440×1440 ULTRAWIDE</span>
      </div>
      <h1>YouTube, redesigned for <span class="accent">Ultrawide</span></h1>
      <div class="sub">Video, comments, and recommendations side by side — with zero page scrolling.</div>
    </div>

    <div class="stage-wrap">
      <div class="browser">
        <div class="browser-bar">
          <div class="dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
          <div class="url-pill">youtube.com/watch</div>
          <div class="toolbar-right"><div class="ext-btn">${iconGlyphSvg(15, 's1b')}</div></div>
        </div>
        <img class="shot" src="${vodImg}" alt="${esc(BRAND)} 3-column ultrawide layout on 3440x1440" />
      </div>
    </div>

    <div class="pills">
      <div class="pill"><span class="num n1">1</span>Video stays in view</div>
      <div class="pill"><span class="num n2">2</span>Side-by-side comments</div>
      <div class="pill"><span class="num n3">3</span>Independent scroll</div>
    </div>
  </body></html>`;
}

function htmlScreenshot2(beforeImg, afterImg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      ${DARK_STUDIO_BG}
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 24px 44px 24px;
      gap: 14px;
    }
    ${DARK_GRID_OVERLAY}
    .topbar {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 12px 5px 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 13px;
      font-weight: 700;
      color: #F8FAFC;
    }
    h1 {
      font-size: 31px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #FFFFFF;
    }
    .res-chip {
      padding: 6px 13px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.045);
      border: 1px solid rgba(255, 255, 255, 0.10);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.05em;
      color: #94A3B8;
    }
    .rows {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
      flex: 1;
      justify-content: center;
    }
    .row {
      display: grid;
      grid-template-columns: 322px 1fr;
      gap: 18px;
      align-items: stretch;
    }
    .card {
      border-radius: 16px;
      padding: 24px 22px 22px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 18px;
      position: relative;
      overflow: hidden;
    }
    .card-before {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.045) 0%, rgba(15, 18, 28, 0.82) 100%);
      border: 1px solid rgba(248, 113, 113, 0.25);
    }
    .card-before::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, #F87171, rgba(248, 113, 113, 0.15));
    }
    .card-after {
      background: linear-gradient(155deg, rgba(255, 36, 76, 0.12) 0%, rgba(16, 22, 34, 0.90) 65%);
      border: 1px solid rgba(52, 211, 153, 0.36);
      box-shadow: 0 18px 40px -14px rgba(0, 0, 0, 0.65);
    }
    .card-after::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, #34D399, #FF4D6D);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .badge-before {
      background: rgba(248, 113, 113, 0.14);
      color: #FCA5A5;
      border: 1px solid rgba(248, 113, 113, 0.30);
    }
    .badge-after {
      background: rgba(52, 211, 153, 0.15);
      color: #6EE7B7;
      border: 1px solid rgba(52, 211, 153, 0.34);
    }
    .card h2 {
      font-size: 24px;
      font-weight: 800;
      line-height: 1.18;
      letter-spacing: -0.025em;
      color: #FFFFFF;
      margin-top: 12px;
    }
    .points {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.09);
    }
    .points li {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      font-size: 13.5px;
      line-height: 1.35;
      color: #CBD5E1;
      font-weight: 500;
    }
    .mark {
      flex-shrink: 0;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 800;
      margin-top: 1px;
    }
    .mark-x { background: rgba(248, 113, 113, 0.18); color: #FCA5A5; }
    .mark-ok { background: rgba(52, 211, 153, 0.20); color: #6EE7B7; }
    .shot-frame {
      position: relative;
      border-radius: 14px;
      overflow: hidden;
      display: flex;
      align-items: center;
      background: #0F131B;
    }
    .frame-before {
      border: 1.5px solid rgba(248, 113, 113, 0.32);
      box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.72);
    }
    .frame-after {
      border: 1.5px solid rgba(52, 211, 153, 0.44);
      box-shadow:
        0 22px 48px -14px rgba(0, 0, 0, 0.78),
        0 0 36px -10px rgba(52, 211, 153, 0.16);
    }
    .shot-frame img {
      width: 100%;
      height: auto;
    }
    .corner-tag {
      position: absolute;
      bottom: 10px;
      right: 12px;
      padding: 4px 10px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      backdrop-filter: blur(8px);
    }
    .ct-before {
      background: rgba(15, 23, 42, 0.84);
      color: #FCA5A5;
      border: 1px solid rgba(248, 113, 113, 0.35);
    }
    .ct-after {
      background: rgba(9, 13, 20, 0.86);
      color: #6EE7B7;
      border: 1px solid rgba(52, 211, 153, 0.40);
    }
  </style></head><body>
    <div class="bg-grid"></div>
    <div class="topbar">
      <div class="topbar-left">
        <div class="brand-chip">${iconGlyphSvg(18, 's2')}<span>${esc(BRAND)}</span></div>
        <h1>Before &amp; After on 34″ Ultrawide</h1>
      </div>
      <div class="res-chip">3440 × 1440 · 21:9</div>
    </div>

    <div class="rows">
      <div class="row">
        <div class="card card-before">
          <div>
            <div class="badge badge-before">Before · Native YouTube</div>
            <h2>Wasted margins &amp; endless scrolling</h2>
          </div>
          <ul class="points">
            <li><span class="mark mark-x">✕</span><span>Wide blank margins left empty on both sides of the page</span></li>
            <li><span class="mark mark-x">✕</span><span>Comments hidden below the fold — reading pushes the video away</span></li>
          </ul>
        </div>
        <div class="shot-frame frame-before">
          <img src="${beforeImg}" alt="Before: Native YouTube on 3440x1440" />
          <div class="corner-tag ct-before">0 comments visible without scrolling</div>
        </div>
      </div>

      <div class="row">
        <div class="card card-after">
          <div>
            <div class="badge badge-after">After · ${esc(BRAND)}</div>
            <h2>Compact 3-column layout, zero page scroll</h2>
          </div>
          <ul class="points">
            <li><span class="mark mark-ok">✓</span><span>Video, description, comments &amp; recommendations in one view</span></li>
            <li><span class="mark mark-ok">✓</span><span>Every column scrolls independently while the video stays locked</span></li>
          </ul>
        </div>
        <div class="shot-frame frame-after">
          <img src="${afterImg}" alt="After: ${esc(BRAND)} 3-column layout on 3440x1440" />
          <div class="corner-tag ct-after">3 columns · 0 page scroll</div>
        </div>
      </div>
    </div>
  </body></html>`;
}

function htmlScreenshot3(liveImg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      background:
        radial-gradient(660px 400px at 20% 2%, rgba(255, 36, 76, 0.21), transparent 68%),
        radial-gradient(640px 420px at 84% 6%, rgba(139, 92, 246, 0.14), transparent 68%),
        linear-gradient(180deg, #090B12 0%, #0E101B 52%, #08090F 100%);
      color: #F8FAFC;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 36px 46px 32px;
    }
    ${DARK_GRID_OVERLAY}
    ${browserBezelCss('dark')}
    .header {
      position: relative;
      z-index: 1;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px 5px 8px;
      border-radius: 999px;
      background: rgba(255, 36, 76, 0.14);
      border: 1px solid rgba(255, 59, 92, 0.38);
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #FF758F;
    }
    .live-pill .brand-label {
      color: #F8FAFC;
      letter-spacing: 0.03em;
      font-size: 12px;
    }
    .live-pill .sep { color: rgba(255, 255, 255, 0.28); }
    .live-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #FF244C;
      box-shadow: 0 0 10px #FF244C;
    }
    h1 {
      font-size: 46px;
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.032em;
      color: #FFFFFF;
    }
    h1 .accent {
      background: linear-gradient(95deg, #FF4D6D 0%, #FDA4AF 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .sub {
      font-size: 16.5px;
      font-weight: 450;
      color: #94A3B8;
    }
    .stage-wrap {
      position: relative;
      z-index: 1;
      width: 1188px;
    }
    .browser img.shot { width: 100%; height: auto; }
    .pills {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 9px 18px 9px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.055);
      border: 1px solid rgba(255, 255, 255, 0.11);
      color: #F1F5F9;
      font-size: 14px;
      font-weight: 600;
    }
    .pdot { width: 8px; height: 8px; border-radius: 50%; }
    .p1 { background: #FF3B5C; }
    .p2 { background: #A78BFA; }
    .p3 { background: #38BDF8; }
  </style></head><body>
    <div class="bg-grid"></div>
    <div class="header">
      <div class="live-pill">${iconGlyphSvg(18, 's3a')}<span class="brand-label">${esc(BRAND)}</span><span class="sep">·</span><span class="live-dot"></span><span>LIVE · PREMIERES · CHAT REPLAY</span></div>
      <h1>Full-height <span class="accent">Live Chat</span> beside the stream</h1>
      <div class="sub">Built for Livestreams, Premieres, and Chat Replay — chat fills Column 2 while the stream &amp; picks stay in sight.</div>
    </div>

    <div class="stage-wrap">
      <div class="browser">
        <div class="browser-bar">
          <div class="dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
          <div class="url-pill">youtube.com/live</div>
          <div class="toolbar-right"><div class="ext-btn">${iconGlyphSvg(15, 's3')}</div></div>
        </div>
        <img class="shot" src="${liveImg}" alt="${esc(BRAND)} livestream 3-column layout with full-height live chat" />
      </div>
    </div>

    <div class="pills">
      <div class="pill"><span class="pdot p1"></span>Full-height Live Chat column</div>
      <div class="pill"><span class="pdot p2"></span>Chat Replay + comments in Column 3</div>
      <div class="pill"><span class="pdot p3"></span>Close &amp; reopen chat natively anytime</div>
    </div>
  </body></html>`;
}

function htmlScreenshot4(lightImg, popupLightImg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      background:
        radial-gradient(640px 420px at 14% 4%, rgba(255, 36, 76, 0.09), transparent 68%),
        radial-gradient(640px 420px at 88% 6%, rgba(59, 130, 246, 0.12), transparent 68%),
        linear-gradient(180deg, #F6F8FC 0%, #ECEFF6 56%, #E6ECF5 100%);
      color: #0F172A;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 36px 46px 32px;
    }
    .bg-grid-light {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(15, 23, 42, 0.04) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(15, 23, 42, 0.04) 1px, transparent 1px);
      background-size: 40px 40px;
      mask-image: radial-gradient(ellipse 85% 60% at 50% 25%, #000 30%, transparent 100%);
      pointer-events: none;
    }
    ${browserBezelCss('light')}
    .header {
      position: relative;
      z-index: 1;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 13px 5px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid rgba(15, 23, 42, 0.10);
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: #1E293B;
    }
    .eyebrow .sep { color: rgba(15, 23, 42, 0.25); }
    .eyebrow .tag { color: #E11D48; letter-spacing: 0.07em; font-size: 11px; }
    h1 {
      font-size: 43px;
      font-weight: 800;
      line-height: 1.09;
      letter-spacing: -0.032em;
      color: #0F172A;
    }
    h1 .accent { color: #E11D48; }
    .sub {
      font-size: 16.5px;
      font-weight: 500;
      color: #475569;
    }
    .stage-wrap {
      position: relative;
      z-index: 1;
      width: 1188px;
    }
    .browser img.shot { width: 100%; height: auto; }
    .popup-float {
      position: absolute;
      top: 37px;
      right: 12px;
      width: 266px;
      border-radius: 14px;
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.14);
      box-shadow:
        0 26px 56px -12px rgba(15, 23, 42, 0.34),
        0 8px 18px -6px rgba(15, 23, 42, 0.15);
      overflow: hidden;
      z-index: 5;
    }
    .popup-caret {
      position: absolute;
      top: 31px;
      right: 19px;
      width: 12px;
      height: 12px;
      background: #FFFFFF;
      border-left: 1px solid rgba(15, 23, 42, 0.14);
      border-top: 1px solid rgba(15, 23, 42, 0.14);
      transform: rotate(45deg);
      z-index: 6;
    }
    .popup-float img { width: 100%; height: auto; }
    .pills {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 9px 18px 9px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.88);
      border: 1px solid rgba(15, 23, 42, 0.10);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
      color: #0F172A;
      font-size: 14px;
      font-weight: 600;
    }
    .pdot { width: 8px; height: 8px; border-radius: 50%; }
    .p1 { background: #E11D48; }
    .p2 { background: #2563EB; }
    .p3 { background: #10B981; }
  </style></head><body>
    <div class="bg-grid-light"></div>
    <div class="header">
      <div class="eyebrow">
        ${iconGlyphSvg(18, 's4a')}
        <span>${esc(BRAND)}</span>
        <span class="sep">·</span>
        <span class="tag">DARK &amp; LIGHT NATIVE</span>
      </div>
      <h1>Matches Dark &amp; Light themes. <span class="accent">Three simple toggles.</span></h1>
      <div class="sub">Follows YouTube’s native theme automatically. Toggle Watch, Focus Mode, or Shorts instantly — no page reload.</div>
    </div>

    <div class="stage-wrap">
      <div class="browser">
        <div class="browser-clip">
          <div class="browser-bar">
            <div class="dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
            <div class="url-pill">youtube.com/watch</div>
            <div class="toolbar-right"><div class="ext-btn">${iconGlyphSvg(15, 's4b')}</div></div>
          </div>
          <img class="shot" src="${lightImg}" alt="${esc(BRAND)} YouTube Light theme in 3-column layout" />
        </div>
        <div class="popup-caret"></div>
        <div class="popup-float">
          <img src="${popupLightImg}" alt="${esc(BRAND)} extension popup with three toggles" />
        </div>
      </div>
    </div>

    <div class="pills">
      <div class="pill"><span class="pdot p1"></span>Native Dark &amp; Light colors</div>
      <div class="pill"><span class="pdot p2"></span>Focus Mode &amp; Shorts toggle</div>
      <div class="pill"><span class="pdot p3"></span>Instant On / Off, zero reload</div>
    </div>
  </body></html>`;
}

function htmlScreenshot5(shortsImg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      ${DARK_STUDIO_BG}
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 36px 46px 32px;
    }
    ${DARK_GRID_OVERLAY}
    ${browserBezelCss('dark')}
    .header {
      position: relative;
      z-index: 1;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 13px 5px 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.055);
      border: 1px solid rgba(255, 255, 255, 0.11);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #E2E8F0;
    }
    .eyebrow .sep { color: rgba(255,255,255,0.28); }
    .eyebrow .tag { color: #FF5C7A; letter-spacing: 0.08em; font-size: 11px; }
    h1 {
      font-size: 46px;
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.032em;
      color: #FFFFFF;
    }
    h1 .accent {
      background: linear-gradient(95deg, #FF4D6D 0%, #FF8599 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .sub {
      font-size: 16.5px;
      font-weight: 450;
      color: #94A3B8;
      letter-spacing: -0.005em;
    }
    .stage-wrap {
      position: relative;
      z-index: 1;
      width: 1188px;
    }
    .browser img.shot {
      width: 100%;
      height: auto;
    }
    .pills {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 9px 18px 9px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.055);
      border: 1px solid rgba(255, 255, 255, 0.11);
      color: #F1F5F9;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .num {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 800;
    }
    .n1 { background: rgba(255, 45, 85, 0.22); color: #FF6B86; border: 1px solid rgba(255, 45, 85, 0.42); }
    .n2 { background: rgba(248, 250, 252, 0.14); color: #F8FAFC; border: 1px solid rgba(248, 250, 252, 0.26); }
    .n3 { background: rgba(148, 163, 184, 0.16); color: #CBD5E1; border: 1px solid rgba(148, 163, 184, 0.30); }
  </style></head><body>
    <div class="bg-grid"></div>
    <div class="header">
      <div class="eyebrow">
        ${iconGlyphSvg(18, 's5a')}
        <span>${esc(BRAND)}</span>
        <span class="sep">·</span>
        <span class="tag">SHORTS · 3440×1440 ULTRAWIDE</span>
      </div>
      <h1>YouTube <span class="accent">Shorts</span>, built for Ultrawide</h1>
      <div class="sub">Clean centered video, full description &amp; history strip on the left, live comments on the right.</div>
    </div>

    <div class="stage-wrap">
      <div class="browser">
        <div class="browser-bar">
          <div class="dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>
          <div class="url-pill">youtube.com/shorts</div>
          <div class="toolbar-right"><div class="ext-btn">${iconGlyphSvg(15, 's5b')}</div></div>
        </div>
        <img class="shot" src="${shortsImg}" alt="${esc(BRAND)} 3-column ultrawide Shorts layout on 3440x1440" />
      </div>
    </div>

    <div class="pills">
      <div class="pill"><span class="num n1">1</span>Zero subtitle overlap</div>
      <div class="pill"><span class="num n2">2</span>Up next &amp; history strip</div>
      <div class="pill"><span class="num n3">3</span>Always-open comments</div>
    </div>
  </body></html>`;
}

function htmlPromoSmall() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    ${BASE_CSS}
    body {
      background:
        radial-gradient(240px 160px at 50% 24%, rgba(255, 36, 76, 0.30), transparent 72%),
        radial-gradient(200px 140px at 14% 92%, rgba(56, 189, 248, 0.14), transparent 70%),
        linear-gradient(165deg, #0D111A 0%, #090C12 58%, #131826 100%);
      color: #FFFFFF;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px 28px;
      text-align: center;
    }
    .grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px);
      background-size: 28px 28px;
      mask-image: radial-gradient(circle at 50% 42%, #000 35%, transparent 92%);
    }
    .inner {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .emblem {
      filter: drop-shadow(0 14px 26px rgba(0, 0, 0, 0.62)) drop-shadow(0 0 22px rgba(255, 36, 76, 0.24));
    }
    .title {
      font-size: 40px;
      font-weight: 800;
      line-height: 1.02;
      letter-spacing: -0.035em;
      color: #FFFFFF;
      margin-top: 2px;
    }
    .subtitle {
      font-size: 16.5px;
      font-weight: 600;
      line-height: 1.28;
      letter-spacing: -0.01em;
      color: #CBD5E1;
      max-width: 360px;
    }
    .subtitle strong {
      color: #FF6B86;
      font-weight: 700;
    }
  </style></head><body>
    <div class="grid"></div>
    <div class="inner">
      <svg class="emblem" width="168" height="82" viewBox="0 0 168 82" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="p-clip">
            <rect x="1" y="1" width="166" height="80" rx="18"/>
          </clipPath>
          <linearGradient id="p-frame" x1="0" y1="0" x2="0" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#272E3F"/>
            <stop offset="100%" stop-color="#111520"/>
          </linearGradient>
          <linearGradient id="p-sheen" x1="84" y1="1" x2="84" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.12"/>
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="p-stage" x1="12" y1="12" x2="96" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FF4769"/>
            <stop offset="55%" stop-color="#F4214A"/>
            <stop offset="100%" stop-color="#CC1038"/>
          </linearGradient>
          <linearGradient id="p-stage-gloss" x1="54" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="p-col2" x1="104" y1="12" x2="132" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#DCE4F0"/>
          </linearGradient>
          <linearGradient id="p-col3" x1="138" y1="12" x2="156" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#A3B1C6"/>
            <stop offset="100%" stop-color="#64748B"/>
          </linearGradient>
        </defs>
        <g clip-path="url(#p-clip)">
          <rect x="1" y="1" width="166" height="80" rx="18" fill="url(#p-frame)"/>
          <rect x="1" y="1" width="166" height="41" fill="url(#p-sheen)"/>
          <rect x="12" y="12" width="84" height="58" rx="9" fill="url(#p-stage)"/>
          <rect x="12" y="12" width="84" height="58" rx="9" fill="url(#p-stage-gloss)"/>
          <rect x="103" y="12" width="28" height="58" rx="6" fill="url(#p-col2)"/>
          <rect x="137" y="12" width="19" height="58" rx="5.5" fill="url(#p-col3)"/>
        </g>
        <rect x="1" y="1" width="166" height="80" rx="18" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
      </svg>
      <div class="title">${esc(BRAND)}</div>
      <div class="subtitle"><strong>3-Column Ultrawide</strong> Layout for YouTube</div>
    </div>
  </body></html>`;
}

function htmlIconProposal128() {
  // Exact 128x128 canvas with strict 16px transparent margin on all sides -> 96x96 squircle (x=16..112, y=16..112).
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body {
      width: 128px;
      height: 128px;
      margin: 0;
      padding: 0;
      background: transparent;
      overflow: hidden;
    }
    svg { display: block; width: 128px; height: 128px; }
  </style></head><body>
    <svg width="128" height="128" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="squircle-clip">
          <rect x="16" y="16" width="96" height="96" rx="22"/>
        </clipPath>
        <linearGradient id="sq-bg" x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#252B3A"/>
          <stop offset="52%" stop-color="#171B25"/>
          <stop offset="100%" stop-color="#0E1118"/>
        </linearGradient>
        <linearGradient id="sq-sheen" x1="64" y1="16" x2="64" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.13"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sq-rim" x1="64" y1="16" x2="64" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
          <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.40"/>
        </linearGradient>
        <linearGradient id="bar-stage" x1="26" y1="37" x2="66" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF4769"/>
          <stop offset="55%" stop-color="#F4214A"/>
          <stop offset="100%" stop-color="#CC1038"/>
        </linearGradient>
        <linearGradient id="bar-stage-gloss" x1="46" y1="37" x2="46" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="bar-conv" x1="71" y1="37" x2="85" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#DAE3F0"/>
        </linearGradient>
        <linearGradient id="bar-ctx" x1="90" y1="37" x2="102" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#A3B1C6"/>
          <stop offset="100%" stop-color="#6B7A90"/>
        </linearGradient>
      </defs>

      <!-- 96x96 rounded squircle strictly within 16..112 -->
      <g clip-path="url(#squircle-clip)">
        <rect x="16" y="16" width="96" height="96" rx="22" fill="url(#sq-bg)"/>
        <rect x="16" y="16" width="96" height="46" fill="url(#sq-sheen)"/>

        <!-- Unmistakable 3-column ultrawide glyph: [ Stage ] [ | ] [ | ] -->
        <rect x="26" y="37" width="40" height="54" rx="7.5" fill="url(#bar-stage)"/>
        <rect x="26" y="37" width="40" height="54" rx="7.5" fill="url(#bar-stage-gloss)"/>
        <rect x="71" y="37" width="14" height="54" rx="4.5" fill="url(#bar-conv)"/>
        <rect x="90" y="37" width="12" height="54" rx="4" fill="url(#bar-ctx)"/>
      </g>

      <!-- Crisp inset hairline rim (stays strictly within 16..112) -->
      <rect x="16.75" y="16.75" width="94.5" height="94.5" rx="21.25" stroke="url(#sq-rim)" stroke-width="1.5"/>
    </svg>
  </body></html>`;
}

// ---------- Main Execution ----------
async function main() {
  console.log(`Generating Chrome Web Store assets for brand: "${BRAND}"`);

  const vodImg = loadDataUrl('vod-3440.png');
  const baselineImg = loadDataUrl('baseline-native-vod-3440.png');
  const liveImg = loadDataUrl('live-3440.png');
  const lightImg = loadDataUrl('vod-3440-light.png');
  const popupLightImg = loadDataUrl('popup-light.png');
  const shortsImg = loadDataUrl('shorts-3440.png');

  const jobs = [
    {
      file: 'screenshot-1-cockpit-3440.png',
      width: 1280,
      height: 800,
      opaque: true,
      html: htmlScreenshot1(vodImg),
    },
    {
      file: 'screenshot-2-before-after.png',
      width: 1280,
      height: 800,
      opaque: true,
      html: htmlScreenshot2(baselineImg, vodImg),
    },
    {
      file: 'screenshot-3-livestream.png',
      width: 1280,
      height: 800,
      opaque: true,
      html: htmlScreenshot3(liveImg),
    },
    {
      file: 'screenshot-4-light-and-controls.png',
      width: 1280,
      height: 800,
      opaque: true,
      html: htmlScreenshot4(lightImg, popupLightImg),
    },
    {
      file: 'screenshot-5-shorts.png',
      width: 1280,
      height: 800,
      opaque: true,
      html: htmlScreenshot5(shortsImg),
    },
    {
      file: 'promo-small-440x280.png',
      width: 440,
      height: 280,
      opaque: true,
      html: htmlPromoSmall(),
    },
    {
      file: 'icon-proposal-128.png',
      width: 128,
      height: 128,
      opaque: false,
      html: htmlIconProposal128(),
    },
  ];

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
  });

  try {
    const page = await browser.newPage();

    for (const job of jobs) {
      await page.setViewport({ width: job.width, height: job.height, deviceScaleFactor: 1 });
      await page.setContent(job.html, { waitUntil: 'load' });
      await page.evaluate(async () => {
        if (document.fonts?.ready) await document.fonts.ready;
        await Promise.all(
          Array.from(document.images).map((img) =>
            img.complete ? Promise.resolve() : new Promise((res) => { img.onload = res; img.onerror = res; })
          )
        );
      });

      const rawBuf = Buffer.from(
        await page.screenshot({
          type: 'png',
          omitBackground: !job.opaque,
          clip: { x: 0, y: 0, width: job.width, height: job.height },
        })
      );

      const finalBuf = job.opaque ? toOpaqueRgbPng(rawBuf) : rawBuf;
      const outPath = path.join(outDir, job.file);
      fs.writeFileSync(outPath, finalBuf);

      const info = inspectPng(finalBuf);
      if (info.width !== job.width || info.height !== job.height) {
        throw new Error(`Dimension mismatch on ${job.file}: got ${info.width}x${info.height}, expected ${job.width}x${job.height}`);
      }
      if (job.opaque && info.colorType !== 2) {
        throw new Error(`Expected 24-bit RGB (colorType=2) for ${job.file}, got colorType=${info.colorType}`);
      }
      console.log(`OK  ${job.file.padEnd(36)} ${info.width}x${info.height}  ${info.mode.padEnd(22)} ${info.kb} KB`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
