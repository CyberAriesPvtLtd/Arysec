#!/usr/bin/env node
'use strict';

/**
 * Regenerate the static brand assets from build/lib/brand.js.
 *
 * The logo geometry lives in one module; this script writes it out as the files
 * the site and third parties consume, so the mark can never drift between the
 * inline header lockup and the downloadable assets.
 *
 *   node scripts/build-brand-assets.js
 *
 * The PNGs (logo-512.png for schema.org and the app manifest, icon-192.png,
 * apple-touch-icon.png, favicon.ico, and og-image.png for social cards) are
 * rasterised from the SVGs with headless Chromium when one is available. Set
 * CHROME to point at a binary, or skip them — the committed files stay in place.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const brand = require('../build/lib/brand');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'build', 'static', 'assets');
const ACADEMY_ASSETS = path.join(ROOT, 'build', 'static-academy', 'assets');

const SURFACE_DARK = '#12100e';

// ---------------------------------------------------------------------------
// SVG assets
// ---------------------------------------------------------------------------

const files = {
  'logo.svg': brand.horizontalLockup('dark'),
  'logo-on-light.svg': brand.horizontalLockup('light'),
  'logo-stacked.svg': brand.stackedLockup('dark'),
  'logo-stacked-on-light.svg': brand.stackedLockup('light'),
  'favicon.svg': brand.iconTile(64, 14, SURFACE_DARK),
  'og-image.svg': socialCard(),
};

/** Academy-specific overrides, copied over the shared assets for that site. */
const academyFiles = {
  'og-image.svg': socialCard('academy'),
};

/**
 * 1200x630 picture shown when someone shares a link: the logo and one plain headline on white,
 * and the logo mark on a panel with the site's cut corner.
 */
function socialCard(site) {
  const academy = site === 'academy';
  const copy = academy
    ? {
        aria: 'Arysec Academy: cybersecurity training for organisations',
        lines: ['Security training', 'that changes what', 'people actually do'],
        size: 71,
        top: 262,
        about: ['Awareness, phishing drills and', 'certification courses'],
        site: 'academy.arysec.in',
        panel: '#fb6a16',
        mark: '#0c2530',
      }
    : {
        aria: 'Arysec: cybersecurity, privacy and compliance consultancy',
        lines: ['Security and', 'compliance, ready', 'before the', 'auditor asks'],
        size: 66,
        top: 236,
        about: ['Security, privacy and', 'compliance consultancy, Mumbai'],
        site: 'www.arysec.in',
        panel: '#103845',
        mark: '#fb6a16',
      };
  const font = `font-family="'Anek Latin', 'Segoe UI', Arial, sans-serif"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" role="img" aria-label="${copy.aria}">
  <defs><style>.h{font-size:${copy.size}px;font-weight:750;font-stretch:112%;letter-spacing:-0.8px}</style></defs>
  <rect width="1200" height="630" fill="#ffffff"/>
  <svg x="64" y="60" width="78" height="69" viewBox="${brand.MARK.viewBox}">${brand.markSvg('ogMark')}</svg>
  <rect x="160" y="63" width="2" height="63" fill="#b9ccd2"/>
  <g transform="translate(182 65) scale(0.42)">${brand.wordmarkSvg({ fill: '#0c2530' })}</g>
  ${academy ? `<text x="${182 + brand.WORDMARK.width * 0.42 + 14}" y="105" ${font} font-size="36" font-weight="600" fill="#0c2530">Academy</text>` : ''}
  <text x="182" y="128" ${font} font-size="17" font-weight="500" letter-spacing="0.8" fill="#47606a">Assess. Assure. Advance.</text>
  <g ${font} fill="#0c2530">
    ${copy.lines.map((l, i) => `<text class="h" x="62" y="${copy.top + Math.round(i * copy.size * 1.08)}">${l}</text>`).join('\n    ')}
  </g>
  <g ${font} font-size="31" fill="#47606a">
    ${copy.about.map((l, i) => `<text x="64" y="${516 + i * 40}">${l}</text>`).join('\n    ')}
  </g>
  <path d="M790 0H1200V630H862L790 558Z" fill="${copy.panel}"/>
  <svg x="872" y="166" width="246" height="218" viewBox="${brand.MARK.viewBox}"><path d="${brand.MARK.ring}" fill="none" stroke="${copy.mark}" stroke-width="15" stroke-linejoin="round"/><path d="${brand.MARK.inner}" fill="${copy.mark}"/></svg>
  <text x="995" y="470" text-anchor="middle" ${font} font-size="31" font-weight="600" fill="${academy ? '#0c2530' : '#ffffff'}">${copy.site}</text>
</svg>
`;
}

for (const [name, contents] of Object.entries(files)) {
  fs.writeFileSync(path.join(ASSETS, name), contents, 'utf8');
  console.log(`wrote assets/${name}`);
}
fs.mkdirSync(ACADEMY_ASSETS, { recursive: true });
for (const [name, contents] of Object.entries(academyFiles)) {
  fs.writeFileSync(path.join(ACADEMY_ASSETS, name), contents, 'utf8');
  console.log(`wrote static-academy/assets/${name}`);
}

// ---------------------------------------------------------------------------
// PNG rasters
// ---------------------------------------------------------------------------

function findChrome() {
  const candidates = [
    process.env.CHROME,
    '/opt/pw-browsers/chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  return candidates.find((c) => fs.existsSync(c));
}

/**
 * Chromium's headless viewport can come up a few pixels short of --window-size,
 * which silently clips the bottom of a full-bleed render. Shoot tall and crop
 * back to the exact size instead.
 */
function shoot(chrome, html, out, width, height) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arysec-brand-'));
  const page = path.join(dir, 'page.html');
  const shotFile = path.join(dir, 'shot.png');
  fs.writeFileSync(page, html, 'utf8');
  execFileSync(chrome, [
    '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--allow-file-access-from-files', '--force-device-scale-factor=1',
    '--virtual-time-budget=8000',
    `--screenshot=${shotFile}`, `--window-size=${width},${height + 200}`, page,
  ], { stdio: 'ignore' });
  crop(shotFile, out, width, height);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`wrote ${path.relative(ROOT, out).replace(/\\/g, '/')}`);
}

/** Minimal PNG crop: decode, take the top-left w x h, re-encode as RGB. */
function crop(src, dest, w, h) {
  const zlib = require('zlib');
  const data = fs.readFileSync(src);
  let pos = 8;
  const idat = [];
  let sw, sh, colourType;
  while (pos < data.length) {
    const len = data.readUInt32BE(pos);
    const type = data.toString('ascii', pos + 4, pos + 8);
    if (type === 'IHDR') {
      sw = data.readUInt32BE(pos + 8);
      sh = data.readUInt32BE(pos + 12);
      colourType = data[pos + 17];
    }
    if (type === 'IDAT') idat.push(data.subarray(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colourType];
  const stride = sw * channels;
  const pixels = Buffer.alloc(sh * stride);
  let i = 0;
  for (let y = 0; y < sh; y++) {
    const filter = raw[i++];
    const line = raw.subarray(i, i + stride);
    i += stride;
    const cur = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y ? pixels.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
  }
  const outRaw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    const rowStart = y * (1 + w * 3);
    outRaw[rowStart] = 0;
    for (let x = 0; x < w; x++) {
      const from = y * stride + x * channels;
      const to = rowStart + 1 + x * 3;
      outRaw[to] = pixels[from];
      outRaw[to + 1] = pixels[from + 1];
      outRaw[to + 2] = pixels[from + 2];
    }
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(body.length);
    const typed = Buffer.concat([Buffer.from(type, 'ascii'), body]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32 ? zlib.crc32(typed) : crc32(typed));
    return Buffer.concat([head, typed, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(dest, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(outRaw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

/** CRC-32, for Node builds without zlib.crc32. */
let CRC_TABLE;
function crc32(buf) {
  if (!CRC_TABLE) {
    CRC_TABLE = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/** favicon.ico for clients and search engines that request it by name: one 32px PNG. */
function writeFavicon(chrome) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arysec-ico-'));
  const file = path.join(dir, 'icon.png');
  shoot(chrome, page(brand.iconTile(32, 0, SURFACE_DARK), SURFACE_DARK), file, 32, 32);
  const png = fs.readFileSync(file);
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // one image
  header[6] = 32; // width
  header[7] = 32; // height
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(24, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18); // image data offset
  fs.writeFileSync(path.join(ROOT, 'build', 'static', 'favicon.ico'), Buffer.concat([header, png]));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('wrote favicon.ico');
}

const chrome = findChrome();
if (!chrome) {
  console.log('\nNo Chromium found — skipped the PNG icons, favicon.ico and og-image.png.');
  console.log('Set CHROME=/path/to/chrome and re-run to regenerate them.');
  process.exit(0);
}

const fontUrl = 'file://' + path.join(__dirname, '..', 'build', 'brand-fonts', 'inter-latin.woff2');
const siteFontUrl = 'file://' + path.join(ASSETS, 'fonts', 'anek-latin.woff2');
const page = (body, background) => `<!doctype html><html><head><style>
@font-face{font-family:'Inter';font-style:normal;font-weight:400 800;font-display:block;src:url('${fontUrl}') format('woff2');}
@font-face{font-family:'Anek Latin';font-weight:100 800;font-stretch:75% 125%;font-display:block;src:url('${siteFontUrl}') format('woff2');}
html,body{margin:0;padding:0;background:${background}}svg{display:block}
</style></head><body>${body}</body></html>`;

shoot(chrome, page(brand.iconTile(512, 112, SURFACE_DARK), SURFACE_DARK),
  path.join(ASSETS, 'logo-512.png'), 512, 512);
shoot(chrome, page(brand.iconTile(192, 0, SURFACE_DARK), SURFACE_DARK),
  path.join(ASSETS, 'icon-192.png'), 192, 192);
// iOS rounds the corners itself, so this one is a plain square.
shoot(chrome, page(brand.iconTile(180, 0, SURFACE_DARK), SURFACE_DARK),
  path.join(ASSETS, 'apple-touch-icon.png'), 180, 180);
writeFavicon(chrome);
shoot(chrome, page(files['og-image.svg'], '#ffffff'),
  path.join(ASSETS, 'og-image.png'), 1200, 630);
shoot(chrome, page(academyFiles['og-image.svg'], '#ffffff'),
  path.join(ACADEMY_ASSETS, 'og-image.png'), 1200, 630);
