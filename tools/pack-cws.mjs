#!/usr/bin/env node
// Clean Chrome Web Store packager (zero external dependencies, pure Node ZIP with POSIX '/' paths).
// Usage: node tools/pack-cws.mjs [--slug <custom-slug>] [--out <dir>]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const extDir = path.join(repoRoot, 'extension');

// CLI args
const argv = process.argv.slice(2);
let slugOverride = null;
let outDir = path.join(repoRoot, 'dist');
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--slug' && argv[i + 1]) { slugOverride = argv[++i]; }
  else if (argv[i] === '--out' && argv[i + 1]) { outDir = path.resolve(argv[++i]); }
  else if (argv[i] === '--help' || argv[i] === '-h') {
    console.log('Usage: node tools/pack-cws.mjs [--slug <slug>] [--out <dir>]');
    process.exit(0);
  }
}

// ---------- Exclusion rules (keep ONLY Chrome runtime files) ----------
const EXCLUDED_DIRS = new Set([
  '.git', '.github', '.vscode', 'node_modules', 'tests', '__tests__', 'test', 'spec', 'dist', 'store-assets',
]);

const EXCLUDED_EXACT_LOWER = new Set([
  'readme.md', 'changelog.md', 'chromewebstore.md', 'privacy.md', 'license', 'license.md', 'license.txt',
  '.ds_store', 'thumbs.db', 'desktop.ini',
  'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'tsconfig.json',
  '.gitignore', '.gitattributes', '.cws-ignore', '.env', '.npmrc',
]);

const EXCLUDED_PATTERNS = [
  /\.map$/i,
  /\.md$/i,
  /\.test\.[^.]+$/i,
  /\.spec\.[^.]+$/i,
  /\.env(\..+)?$/i,
  /^\.eslintrc/i,
  /^\.prettierrc/i,
  /^(webpack|vite|rollup)\.config\./i,
  /\.(sh|ps1|bat|cmd|zip|log|bak|tmp|psd|ai|fig|sketch)$/i,
];

function isExcludedFile(name) {
  const lower = name.toLowerCase();
  if (name.startsWith('.')) return true;
  if (EXCLUDED_EXACT_LOWER.has(lower)) return true;
  return EXCLUDED_PATTERNS.some((re) => re.test(name));
}

// ---------- CRC32 & Pure Node ZIP builder (POSIX '/' entry paths) ----------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date) {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  return { dosTime, dosDate };
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.zipPath, 'utf8');
    const raw = entry.data;
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const body = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(raw);
    const { dosTime, dosDate } = toDosTimeDate(entry.mtime);
    const flags = 0x0800; // UTF-8 filename

    // Local File Header (30 bytes + filename)
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);           // version needed: 2.0
    lfh.writeUInt16LE(flags, 6);
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(body.length, 18);
    lfh.writeUInt32LE(raw.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);           // extra field length

    localParts.push(lfh, nameBuf, body);

    // Central Directory Header (46 bytes + filename)
    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE((3 << 8) | 20, 4); // version made by: Unix + 2.0
    cdh.writeUInt16LE(20, 6);            // version needed: 2.0
    cdh.writeUInt16LE(flags, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(dosTime, 12);
    cdh.writeUInt16LE(dosDate, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(body.length, 20);
    cdh.writeUInt32LE(raw.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);            // extra len
    cdh.writeUInt16LE(0, 32);            // comment len
    cdh.writeUInt16LE(0, 34);            // disk start
    cdh.writeUInt16LE(0, 36);            // internal attrs
    cdh.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external attrs (-rw-r--r--)
    cdh.writeUInt32LE(offset, 42);

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + body.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

// ---------- PNG IHDR parser ----------
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error(`Not a valid PNG file: ${filePath}`);
  }
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  if (ihdrType !== 'IHDR') {
    throw new Error(`Missing PNG IHDR chunk: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

// ---------- Slug & i18n helpers ----------
const MSG_RE = /__MSG_([A-Za-z0-9_@]+)__/g;

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'extension';
}

function deriveSlugFromName(rawName) {
  // Extract the leading brand token before an em-dash, en-dash, or dash separator:
  // e.g. "WidePane — Ultrawide Layout for YouTube" -> "widepane"
  const brandToken = String(rawName).split(/\s*[—–]\s*|\s+-\s+/)[0].trim();
  return slugify(brandToken || rawName);
}

function loadLocaleMessages(locale, errors) {
  const rel = `_locales/${locale}/messages.json`;
  const full = path.join(extDir, '_locales', locale, 'messages.json');
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    errors.push(`locale "${locale}": missing "${rel}"`);
    return null;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      errors.push(`${rel}: must contain a JSON object`);
      return null;
    }
    return parsed;
  } catch (err) {
    errors.push(`${rel}: invalid JSON (${err.message})`);
    return null;
  }
}

function resolveI18nString(raw, messages, fieldName, locale, errors) {
  if (typeof raw !== 'string') return '';
  if (!raw.includes('__MSG_')) return raw;
  if (!messages) {
    errors.push(`${fieldName} uses __MSG_*__ placeholder ("${raw}"), but no valid _locales/${locale || '<default_locale>'}/messages.json was loaded`);
    return raw;
  }
  return raw.replace(MSG_RE, (full, key) => {
    const direct = messages[key];
    const entry = direct || Object.entries(messages).find(([k]) => k.toLowerCase() === key.toLowerCase())?.[1];
    if (!entry || typeof entry.message !== 'string' || !entry.message.trim()) {
      errors.push(`${fieldName}: unresolved i18n placeholder "${full}" in _locales/${locale}/messages.json`);
      return full;
    }
    return entry.message;
  });
}

function validateRelativePath(rel, fieldName, errors) {
  if (typeof rel !== 'string' || !rel.trim()) {
    errors.push(`${fieldName}: empty or non-string path`);
    return null;
  }
  if (path.isAbsolute(rel) || rel.startsWith('/') || rel.startsWith('\\') || /^[a-zA-Z]:/.test(rel)) {
    errors.push(`${fieldName}: absolute path not allowed ("${rel}")`);
    return null;
  }
  const norm = path.posix.normalize(rel.replace(/\\/g, '/'));
  if (norm === '..' || norm.startsWith('../')) {
    errors.push(`${fieldName}: parent traversal not allowed ("${rel}")`);
    return null;
  }
  const full = path.join(extDir, ...norm.split('/'));
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    errors.push(`${fieldName}: referenced file does not exist ("${rel}")`);
    return null;
  }
  return { rel: norm, full };
}

function validateManifest() {
  const manifestPath = path.join(extDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest.json not found at ${manifestPath}`);
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    throw new Error(`Failed to parse manifest.json: ${err.message}`);
  }

  const errors = [];
  const warnings = [];
  const iconChecks = [];
  const localeMap = new Map();
  const referencedFiles = new Set(['manifest.json']);

  // 1. manifest_version
  if (manifest.manifest_version !== 3) {
    errors.push(`manifest_version must be 3 (found ${JSON.stringify(manifest.manifest_version)})`);
  }

  // 1b. default_locale & _locales/ discovery + validation
  let defaultMessages = null;
  const localesRoot = path.join(extDir, '_locales');
  const hasLocalesDir = fs.existsSync(localesRoot) && fs.statSync(localesRoot).isDirectory();

  if (manifest.default_locale !== undefined) {
    if (typeof manifest.default_locale !== 'string' || !manifest.default_locale.trim() || /[\\/]|\.\./.test(manifest.default_locale)) {
      errors.push(`default_locale must be a valid locale folder name (found ${JSON.stringify(manifest.default_locale)})`);
    } else {
      defaultMessages = loadLocaleMessages(manifest.default_locale, errors);
      if (defaultMessages) {
        localeMap.set(manifest.default_locale, defaultMessages);
        referencedFiles.add(`_locales/${manifest.default_locale}/messages.json`);
      }
    }
  } else if (hasLocalesDir) {
    errors.push('_locales/ directory exists, so manifest.json must define "default_locale"');
  }

  if (hasLocalesDir) {
    const dirs = fs.readdirSync(localesRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const d of dirs) {
      if (localeMap.has(d.name)) continue;
      const msgs = loadLocaleMessages(d.name, errors);
      if (msgs) {
        localeMap.set(d.name, msgs);
        referencedFiles.add(`_locales/${d.name}/messages.json`);
      }
    }
  }

  // 2. name (with __MSG_*__ resolution)
  let resolvedName = '';
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) {
    errors.push('name must be a non-empty string');
  } else {
    resolvedName = resolveI18nString(manifest.name, defaultMessages, 'name', manifest.default_locale, errors);
    if (!resolvedName.trim()) {
      errors.push('resolved name must be non-empty');
    } else if (resolvedName.length > 75) {
      errors.push(`name exceeds CWS 75-character limit (${resolvedName.length} chars: "${resolvedName}")`);
    }
  }

  // 2b. optional short_name & action.default_title (__MSG_*__ resolution)
  let resolvedShortName = '';
  if (typeof manifest.short_name === 'string' && manifest.short_name.trim()) {
    resolvedShortName = resolveI18nString(manifest.short_name, defaultMessages, 'short_name', manifest.default_locale, errors);
  }
  if (typeof manifest.action?.default_title === 'string' && manifest.action.default_title.trim()) {
    resolveI18nString(manifest.action.default_title, defaultMessages, 'action.default_title', manifest.default_locale, errors);
  }

  // 3. version
  if (typeof manifest.version !== 'string' || !/^\d+(\.\d+){0,3}$/.test(manifest.version)) {
    errors.push(`version must be 1–4 dot-separated integers (found ${JSON.stringify(manifest.version)})`);
  }

  // 4. description <= 132 chars (with __MSG_*__ resolution)
  let resolvedDescription = '';
  if (typeof manifest.description !== 'string' || !manifest.description.trim()) {
    errors.push('description must be a non-empty string');
  } else {
    resolvedDescription = resolveI18nString(manifest.description, defaultMessages, 'description', manifest.default_locale, errors);
    if (!resolvedDescription.trim()) {
      errors.push('resolved description must be non-empty');
    } else if (resolvedDescription.length > 132) {
      errors.push(`description exceeds CWS 132-character limit (${resolvedDescription.length} chars)`);
    }
  }

  // 4b. Validate localized name/description across every non-default locale too
  for (const [locale, msgs] of localeMap.entries()) {
    if (locale === manifest.default_locale) continue;
    if (typeof manifest.name === 'string' && manifest.name.includes('__MSG_')) {
      const locName = resolveI18nString(manifest.name, msgs, `name[${locale}]`, locale, errors);
      if (locName.length > 75) {
        errors.push(`name[${locale}] exceeds CWS 75-character limit (${locName.length} chars: "${locName}")`);
      }
    }
    if (typeof manifest.description === 'string' && manifest.description.includes('__MSG_')) {
      const locDesc = resolveI18nString(manifest.description, msgs, `description[${locale}]`, locale, errors);
      if (locDesc.length > 132) {
        errors.push(`description[${locale}] exceeds CWS 132-character limit (${locDesc.length} chars)`);
      }
    }
  }

  // 5. icons & action.default_icon PNG IHDR verification
  const checkIconMap = (map, label) => {
    if (!map || typeof map !== 'object') return;
    for (const [sizeKey, relPath] of Object.entries(map)) {
      const expected = Number(sizeKey);
      if (!Number.isInteger(expected) || expected <= 0) {
        errors.push(`${label}: invalid icon size key "${sizeKey}"`);
        continue;
      }
      const resolved = validateRelativePath(relPath, `${label}.${sizeKey}`, errors);
      if (!resolved) continue;
      referencedFiles.add(resolved.rel);
      if (!resolved.rel.toLowerCase().endsWith('.png')) {
        warnings.push(`${label}.${sizeKey}: "${resolved.rel}" is not a PNG (CWS recommends PNG icons)`);
        continue;
      }
      try {
        const dims = readPngDimensions(resolved.full);
        if (dims.width !== expected || dims.height !== expected) {
          errors.push(
            `${label}.${sizeKey} ("${resolved.rel}"): PNG IHDR is ${dims.width}x${dims.height}, expected ${expected}x${expected}`,
          );
        } else {
          iconChecks.push({ label: `${label}.${sizeKey}`, rel: resolved.rel, width: dims.width, height: dims.height });
        }
      } catch (e) {
        errors.push(`${label}.${sizeKey}: ${e.message}`);
      }
    }
  };

  if (!manifest.icons || typeof manifest.icons !== 'object') {
    errors.push('icons object is required in manifest.json');
  } else {
    if (!manifest.icons['128']) {
      errors.push('icons["128"] is required by the Chrome Web Store');
    }
    checkIconMap(manifest.icons, 'icons');
  }

  if (manifest.action?.default_icon) {
    if (typeof manifest.action.default_icon === 'string') {
      const r = validateRelativePath(manifest.action.default_icon, 'action.default_icon', errors);
      if (r) referencedFiles.add(r.rel);
    } else {
      checkIconMap(manifest.action.default_icon, 'action.default_icon');
    }
  }

  // 6. action.default_popup, background, options, content_scripts
  if (manifest.action?.default_popup) {
    const r = validateRelativePath(manifest.action.default_popup, 'action.default_popup', errors);
    if (r) referencedFiles.add(r.rel);
  }
  if (manifest.background?.service_worker) {
    const r = validateRelativePath(manifest.background.service_worker, 'background.service_worker', errors);
    if (r) referencedFiles.add(r.rel);
  }
  if (manifest.options_page) {
    const r = validateRelativePath(manifest.options_page, 'options_page', errors);
    if (r) referencedFiles.add(r.rel);
  }
  if (manifest.options_ui?.page) {
    const r = validateRelativePath(manifest.options_ui.page, 'options_ui.page', errors);
    if (r) referencedFiles.add(r.rel);
  }
  if (Array.isArray(manifest.content_scripts)) {
    manifest.content_scripts.forEach((cs, idx) => {
      for (const js of cs.js ?? []) {
        const r = validateRelativePath(js, `content_scripts[${idx}].js`, errors);
        if (r) referencedFiles.add(r.rel);
      }
      for (const css of cs.css ?? []) {
        const r = validateRelativePath(css, `content_scripts[${idx}].css`, errors);
        if (r) referencedFiles.add(r.rel);
      }
    });
  }

  // 7. Soft compliance checks (warnings)
  const perms = manifest.permissions ?? [];
  const hostPerms = manifest.host_permissions ?? [];
  if (hostPerms.includes('<all_urls>') || perms.includes('<all_urls>')) {
    warnings.push('Manifest requests <all_urls>; narrow host patterns are strongly preferred by CWS.');
  }
  if (!manifest.default_locale && !hasLocalesDir) {
    warnings.push('No default_locale configured (_locales/ not present); verify popup UI language matches CWS primary language.');
  }

  return {
    manifest,
    resolvedName,
    resolvedShortName,
    resolvedDescription,
    locales: Array.from(localeMap.keys()).sort(),
    errors,
    warnings,
    iconChecks,
    referencedFiles,
  };
}

// ---------- Walk extension/ and stage runtime files ----------
function collectFiles(dir, prefix = '', staged = [], excluded = []) {
  const dirents = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const d of dirents) {
    const rel = prefix ? `${prefix}/${d.name}` : d.name;
    const full = path.join(dir, d.name);
    if (d.isDirectory()) {
      if (d.name.startsWith('.') || EXCLUDED_DIRS.has(d.name.toLowerCase())) {
        excluded.push(`${rel}/`);
        continue;
      }
      collectFiles(full, rel, staged, excluded);
    } else if (d.isFile()) {
      if (isExcludedFile(d.name)) {
        excluded.push(rel);
        continue;
      }
      const stat = fs.statSync(full);
      const data = fs.readFileSync(full);
      staged.push({ zipPath: rel, fullPath: full, data, size: data.length, mtime: stat.mtime });
    }
  }
  return { staged, excluded };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(2)} KB (${bytes.toLocaleString('en-US')} bytes)`;
  return `${(kb / 1024).toFixed(2)} MB (${bytes.toLocaleString('en-US')} bytes)`;
}

// ---------- Main ----------
function main() {
  if (!fs.existsSync(extDir)) {
    console.error(`ERROR: extension directory not found at ${extDir}`);
    process.exit(1);
  }

  const {
    manifest,
    resolvedName,
    resolvedShortName,
    resolvedDescription,
    locales,
    errors,
    warnings,
    iconChecks,
    referencedFiles,
  } = validateManifest();
  const { staged, excluded } = collectFiles(extDir);

  // Verify every manifest-referenced file (including _locales/*/messages.json) made it into the staged list
  const stagedSet = new Set(staged.map((f) => f.zipPath));
  for (const ref of referencedFiles) {
    if (!stagedSet.has(ref)) {
      errors.push(`Manifest/locale requires "${ref}", but it was excluded or missing from staged files`);
    }
  }

  // Verify no UTF-8 BOM on text files
  for (const f of staged) {
    if (/\.(json|js|css|html)$/i.test(f.zipPath)) {
      if (f.data.length >= 3 && f.data[0] === 0xef && f.data[1] === 0xbb && f.data[2] === 0xbf) {
        warnings.push(`UTF-8 BOM detected in "${f.zipPath}" (prefer UTF-8 without BOM)`);
      }
    }
  }

  if (errors.length > 0) {
    console.error('CWS Packaging FAILED — validation errors:');
    for (const err of errors) console.error(`  [ERROR] ${err}`);
    process.exit(1);
  }

  const slug = slugOverride
    ? slugify(slugOverride)
    : deriveSlugFromName(resolvedShortName || resolvedName);
  const zipFilename = `${slug}-v${manifest.version}.zip`;
  fs.mkdirSync(outDir, { recursive: true });
  const zipPath = path.join(outDir, zipFilename);

  const zipBuf = createZip(staged);
  fs.writeFileSync(zipPath, zipBuf);

  const MAX_CWS_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
  if (zipBuf.length > MAX_CWS_BYTES) {
    console.error(`ERROR: ZIP exceeds Chrome Web Store 2 GB limit (${formatBytes(zipBuf.length)})`);
    process.exit(1);
  }

  const rawTotal = staged.reduce((sum, f) => sum + f.size, 0);

  console.log('=== Chrome Web Store Package Built ===');
  console.log(`Name:        ${resolvedName} (${resolvedName.length}/75 chars)${manifest.name !== resolvedName ? ` [via ${manifest.name}]` : ''}`);
  console.log(`Version:     ${manifest.version} (MV${manifest.manifest_version})`);
  if (locales.length > 0) {
    console.log(`Locales:     ${locales.join(', ')} (default: ${manifest.default_locale})`);
  }
  console.log(`Description: ${resolvedDescription.length}/132 chars${manifest.description !== resolvedDescription ? ` [via ${manifest.description}]` : ''}`);
  console.log(`Output ZIP:  ${path.relative(repoRoot, zipPath).replace(/\\/g, '/')}`);
  console.log(`ZIP Size:    ${formatBytes(zipBuf.length)} (uncompressed: ${formatBytes(rawTotal)})`);

  console.log('\nValidated Icons (PNG IHDR):');
  const seenIcons = new Set();
  for (const ic of iconChecks) {
    const key = `${ic.rel}@${ic.width}x${ic.height}`;
    if (seenIcons.has(key)) continue;
    seenIcons.add(key);
    console.log(`  [OK] ${ic.rel} -> ${ic.width}x${ic.height} px`);
  }

  console.log(`\nIncluded Runtime Files (${staged.length}):`);
  for (const f of staged) {
    console.log(`  ${String(f.size).padStart(7, ' ')} B  ${f.zipPath}`);
  }

  if (excluded.length > 0) {
    console.log(`\nExcluded Non-Runtime Files (${excluded.length}):`);
    for (const ex of excluded) console.log(`  [SKIP] ${ex}`);
  }

  if (warnings.length > 0) {
    console.log(`\nPre-Submit Advisories (${warnings.length}):`);
    for (const w of warnings) console.log(`  [WARN] ${w}`);
  }
}

main();
