// Generates razor-sharp anti-aliased Crimson-Coral WidePane icons:
//   extension/icons/icon-128.png  (128x128 RGBA, 96x96 squircle centered with 16px transparent margin)
//   extension/icons/icon-48.png   (48x48 RGBA, 40x40 squircle centered with 4px transparent margin)
//   extension/icons/icon-16.png   (16x16 RGBA, 14x14 rounded container with 1px transparent margin, pixel-snapped)
// Uses Puppeteer from qa/harness/node_modules (no extra dependencies).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'extension', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const requireFromHarness = createRequire(path.join(root, 'qa', 'harness', 'package.json'));
const puppeteer = requireFromHarness('puppeteer');

function wrapHtml(size, svg) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html, body {
      width: ${size}px;
      height: ${size}px;
      margin: 0;
      padding: 0;
      background: transparent;
      overflow: hidden;
    }
    svg { display: block; width: ${size}px; height: ${size}px; }
  </style></head><body>${svg}</body></html>`;
}

// 128x128: exact match to store-assets/icon-proposal-128.png (96x96 squircle, 16px transparent margin)
function svg128() {
  return `
    <svg width="128" height="128" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="sq128-clip">
          <rect x="16" y="16" width="96" height="96" rx="22"/>
        </clipPath>
        <linearGradient id="sq128-bg" x1="16" y1="16" x2="112" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#252B3A"/>
          <stop offset="52%" stop-color="#171B25"/>
          <stop offset="100%" stop-color="#0E1118"/>
        </linearGradient>
        <linearGradient id="sq128-sheen" x1="64" y1="16" x2="64" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.13"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sq128-rim" x1="64" y1="16" x2="64" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
          <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.40"/>
        </linearGradient>
        <linearGradient id="sq128-stage" x1="26" y1="37" x2="66" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF4769"/>
          <stop offset="55%" stop-color="#F4214A"/>
          <stop offset="100%" stop-color="#CC1038"/>
        </linearGradient>
        <linearGradient id="sq128-gloss" x1="46" y1="37" x2="46" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sq128-conv" x1="71" y1="37" x2="85" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#DAE3F0"/>
        </linearGradient>
        <linearGradient id="sq128-ctx" x1="90" y1="37" x2="102" y2="91" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#A3B1C6"/>
          <stop offset="100%" stop-color="#6B7A90"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#sq128-clip)">
        <rect x="16" y="16" width="96" height="96" rx="22" fill="url(#sq128-bg)"/>
        <rect x="16" y="16" width="96" height="46" fill="url(#sq128-sheen)"/>
        <rect x="26" y="37" width="40" height="54" rx="7.5" fill="url(#sq128-stage)"/>
        <rect x="26" y="37" width="40" height="54" rx="7.5" fill="url(#sq128-gloss)"/>
        <rect x="71" y="37" width="14" height="54" rx="4.5" fill="url(#sq128-conv)"/>
        <rect x="90" y="37" width="12" height="54" rx="4" fill="url(#sq128-ctx)"/>
      </g>
      <rect x="16.75" y="16.75" width="94.5" height="94.5" rx="21.25" stroke="url(#sq128-rim)" stroke-width="1.5"/>
    </svg>`;
}

// 48x48: 40x40 squircle centered with exact 4px transparent margin, pixel-aligned bars
function svg48() {
  return `
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="sq48-clip">
          <rect x="4" y="4" width="40" height="40" rx="9.5"/>
        </clipPath>
        <linearGradient id="sq48-bg" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#252B3A"/>
          <stop offset="52%" stop-color="#171B25"/>
          <stop offset="100%" stop-color="#0E1118"/>
        </linearGradient>
        <linearGradient id="sq48-sheen" x1="24" y1="4" x2="24" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.13"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sq48-rim" x1="24" y1="4" x2="24" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
          <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.09"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.38"/>
        </linearGradient>
        <linearGradient id="sq48-stage" x1="8" y1="12" x2="25" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF4769"/>
          <stop offset="55%" stop-color="#F4214A"/>
          <stop offset="100%" stop-color="#CC1038"/>
        </linearGradient>
        <linearGradient id="sq48-gloss" x1="16.5" y1="12" x2="16.5" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="sq48-conv" x1="27" y1="12" x2="33" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#DAE3F0"/>
        </linearGradient>
        <linearGradient id="sq48-ctx" x1="35" y1="12" x2="40" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#A8B6CB"/>
          <stop offset="100%" stop-color="#708097"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#sq48-clip)">
        <rect x="4" y="4" width="40" height="40" rx="9.5" fill="url(#sq48-bg)"/>
        <rect x="4" y="4" width="40" height="19" fill="url(#sq48-sheen)"/>
        <rect x="8" y="12" width="17" height="24" rx="3.2" fill="url(#sq48-stage)"/>
        <rect x="8" y="12" width="17" height="24" rx="3.2" fill="url(#sq48-gloss)"/>
        <rect x="27" y="12" width="6" height="24" rx="2" fill="url(#sq48-conv)"/>
        <rect x="35" y="12" width="5" height="24" rx="1.8" fill="url(#sq48-ctx)"/>
      </g>
      <rect x="4.5" y="4.5" width="39" height="39" rx="9" stroke="url(#sq48-rim)" stroke-width="1"/>
    </svg>`;
}

// 16x16: tuned for toolbar legibility — 1px transparent margin, 14x14 dark container,
// integer pixel columns [6px stage] [1px gap] [2px col2] [1px gap] [2px col3] with 1px inner pad.
function svg16() {
  return `
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="sq16-clip">
          <rect x="1" y="1" width="14" height="14" rx="3.2"/>
        </clipPath>
        <linearGradient id="sq16-bg" x1="1" y1="1" x2="15" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#252B3A"/>
          <stop offset="100%" stop-color="#11141D"/>
        </linearGradient>
        <linearGradient id="sq16-stage" x1="2" y1="4" x2="8" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FF4C6E"/>
          <stop offset="100%" stop-color="#DC143C"/>
        </linearGradient>
        <linearGradient id="sq16-conv" x1="9" y1="4" x2="11" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="100%" stop-color="#E2E8F0"/>
        </linearGradient>
        <linearGradient id="sq16-ctx" x1="12" y1="4" x2="14" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#BAC7DA"/>
          <stop offset="100%" stop-color="#8B9AB2"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#sq16-clip)">
        <rect x="1" y="1" width="14" height="14" rx="3.2" fill="url(#sq16-bg)"/>
        <rect x="2" y="4" width="6" height="8" rx="1.2" fill="url(#sq16-stage)"/>
        <rect x="9" y="4" width="2" height="8" rx="0.6" fill="url(#sq16-conv)"/>
        <rect x="12" y="4" width="2" height="8" rx="0.6" fill="url(#sq16-ctx)"/>
        <rect x="1.35" y="1.35" width="13.3" height="13.3" rx="2.9" stroke="rgba(255,255,255,0.24)" stroke-width="0.7"/>
      </g>
    </svg>`;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function verifyPng(buf, expectedSize, expectedMargin) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(sig)) throw new Error('Invalid PNG signature');
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  const idats = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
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
  if (width !== expectedSize || height !== expectedSize) {
    throw new Error(`Expected ${expectedSize}x${expectedSize}, got ${width}x${height}`);
  }
  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Expected 32-bit RGBA (bitDepth=8, colorType=6), got bitDepth=${bitDepth}, colorType=${colorType}`);
  }
  // Decode pixels to verify exact transparent margin on all 4 sides.
  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const bpp = 4;
  const stride = width * bpp;
  let prev = new Uint8Array(stride);
  let curr = new Uint8Array(stride);
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    const filter = inflated[rowOff];
    for (let i = 0; i < stride; i++) {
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
    for (let x = 0; x < width; x++) {
      if (curr[x * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    const tmp = prev; prev = curr; curr = tmp;
  }
  const margin = {
    left: minX,
    top: minY,
    right: width - 1 - maxX,
    bottom: height - 1 - maxY,
  };
  if (margin.left < expectedMargin || margin.top < expectedMargin || margin.right < expectedMargin || margin.bottom < expectedMargin) {
    throw new Error(`Transparent margin smaller than ${expectedMargin}px: ${JSON.stringify(margin)}`);
  }
  return { width, height, colorType, margin, bytes: buf.length };
}

const jobs = [
  { size: 128, margin: 16, svg: svg128() },
  { size: 48, margin: 4, svg: svg48() },
  { size: 16, margin: 1, svg: svg16() },
];

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  const page = await browser.newPage();
  for (const job of jobs) {
    await page.setViewport({ width: job.size, height: job.size, deviceScaleFactor: 1 });
    await page.setContent(wrapHtml(job.size, job.svg), { waitUntil: 'load' });
    const buf = Buffer.from(
      await page.screenshot({
        type: 'png',
        omitBackground: true,
        clip: { x: 0, y: 0, width: job.size, height: job.size },
      })
    );
    const info = verifyPng(buf, job.size, job.margin);
    const file = `icon-${job.size}.png`;
    fs.writeFileSync(path.join(outDir, file), buf);
    console.log(`OK  ${file.padEnd(13)} ${info.width}x${info.height} RGBA  margin=${JSON.stringify(info.margin)}  ${info.bytes} B`);
  }
} finally {
  await browser.close();
}
