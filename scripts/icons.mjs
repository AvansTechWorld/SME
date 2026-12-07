/* Icon generator — zero dependencies.
 *
 * Draws the brand mark once and rasterises it to every PNG the manifest and
 * iOS need. Run `npm run icons` after editing the geometry below.
 *
 * Mark: three ascending rounded bars (stock → sales → money) on an emerald
 * tile, the tallest in brand gold. It reads at 16px, is currency-neutral, and
 * collapses to a solid silhouette in the monochrome layer.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- brand geometry (512x512 reference) ---------- */
const CANVAS = 512;
const TILE_R = 116;
const BASELINE = 372;
const BAR_W = 72;
const BAR_R = 30;
const GAP = 44;
const BARS = [
  { x: 104, h: 120, color: [255, 255, 255], alpha: 0.55 },
  { x: 220, h: 204, color: [255, 255, 255], alpha: 0.86 },
  { x: 336, h: 288, color: [251, 191, 36], alpha: 1 }
];
const GRADIENT = [
  [0.0, [16, 185, 129]],
  [0.52, [5, 150, 105]],
  [1.0, [4, 78, 55]]
];

/* ---------- PNG encoding ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const o = y * (size * 4 + 1);
    raw[o] = 0; // filter: none
    rgba.copy(raw, o + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/* ---------- shape tests ---------- */
const insideRounded = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
};
const gradientAt = (t) => {
  for (let i = 1; i < GRADIENT.length; i++) {
    if (t <= GRADIENT[i][0]) {
      const [p0, c0] = GRADIENT[i - 1];
      const [p1, c1] = GRADIENT[i];
      const k = (t - p0) / (p1 - p0);
      return [0, 1, 2].map(j => c0[j] + (c1[j] - c0[j]) * k);
    }
  }
  return GRADIENT[GRADIENT.length - 1][1];
};

/* ---------- per-sample paint ---------- */
function drawSample(x, y, o) {
  const s = o.markScale;
  const mx = (x - CANVAS / 2) / s + CANVAS / 2;
  const my = (y - CANVAS / 2 - o.markOffsetY) / s + CANVAS / 2;
  let r = 0, g = 0, b = 0, a = 0;
  const over = (cr, cg, cb, ca) => {
    // premultiplied "over"
    const na = ca + a * (1 - ca);
    if (na <= 0) return;
    r = (cr * ca + r * a * (1 - ca)) / na;
    g = (cg * ca + g * a * (1 - ca)) / na;
    b = (cb * ca + b * a * (1 - ca)) / na;
    a = na;
  };

  if (o.tile) {
    const rad = o.rounded ? TILE_R : 0;
    if (insideRounded(x, y, 0, 0, CANVAS - 0.001, CANVAS - 0.001, rad)) {
      const [cr, cg, cb] = gradientAt(Math.min(Math.max(y / CANVAS, 0), 1));
      over(cr, cg, cb, 1);
      // soft light from the top-left for depth
      const gx = x - 130, gy = y - 90;
      const d = Math.sqrt(gx * gx + gy * gy) / 400;
      const ga = Math.max(0, 0.20 * (1 - d) * (1 - d));
      if (ga > 0) over(255, 255, 255, ga);
      if (o.rounded) {
        const inRim = insideRounded(x, y, 6, 6, CANVAS - 6, CANVAS - 6, TILE_R - 6);
        if (!inRim) {
          // thin top-edge highlight, fading down the tile
          const ra = 0.28 * Math.max(0, 1 - y / (CANVAS * 0.85));
          if (ra > 0) over(255, 255, 255, ra);
        }
      }
    }
  }

  for (const bar of BARS) {
    const y0 = BASELINE - bar.h;
    if (insideRounded(mx, my, bar.x, y0, bar.x + BAR_W, BASELINE, BAR_R)) {
      const alpha = o.mono ? 1 : bar.alpha;
      const col = o.mono ? [255, 255, 255] : bar.color;
      over(col[0], col[1], col[2], alpha);
    }
  }
  return [r, g, b, a];
}

/* ---------- rasteriser ---------- */
function render(size, opts = {}) {
  const o = {
    tile: true,
    rounded: true,
    mono: false,
    markScale: 1,
    markOffsetY: 0,
    ...opts
  };
  const SS = 4;
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let ar = 0, ag = 0, ab = 0, aa = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size) * CANVAS;
          const y = ((py + (sy + 0.5) / SS) / size) * CANVAS;
          const [r, g, b, a] = drawSample(x, y, o);
          ar += r * a; ag += g * a; ab += b * a; aa += a;
        }
      }
      const n = SS * SS;
      const a = aa / n;
      const i = (py * size + px) * 4;
      if (a > 0) {
        rgba[i] = Math.round(Math.min(255, ar / aa));
        rgba[i + 1] = Math.round(Math.min(255, ag / aa));
        rgba[i + 2] = Math.round(Math.min(255, ab / aa));
        rgba[i + 3] = Math.round(a * 255);
      }
    }
  }
  return encodePng(size, rgba);
}

/* ---------- SVG twin, for crisp favicons and print ---------- */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="Shop ledger">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0.25" y2="1">
  <stop offset="0" stop-color="#10B981"/><stop offset=".52" stop-color="#059669"/><stop offset="1" stop-color="#044E37"/>
</linearGradient>
<radialGradient id="glow" cx="0.25" cy="0.18" r="0.75">
  <stop offset="0" stop-color="#fff" stop-opacity=".20"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</radialGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#FCD34D"/><stop offset="1" stop-color="#F59E0B"/>
</linearGradient>
</defs>
<rect width="512" height="512" rx="116" fill="url(#bg)"/>
<rect width="512" height="512" rx="116" fill="url(#glow)"/>
<rect x="6" y="6" width="500" height="500" rx="110" fill="none" stroke="url(#rim)" stroke-width="12"/>
<g>
  <rect x="104" y="252" width="72" height="120" rx="30" fill="#fff" fill-opacity=".55"/>
  <rect x="220" y="168" width="72" height="204" rx="30" fill="#fff" fill-opacity=".86"/>
  <rect x="336" y="84" width="72" height="288" rx="30" fill="url(#gold)"/>
</g>
</svg>
`;

/* ---------- outputs ---------- */
mkdirSync(ROOT, { recursive: true });
const outputs = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-512.png', 512, { rounded: false, markScale: 0.92, markOffsetY: 26 }],
  ['icon-monochrome-512.png', 512, { tile: false, mono: true }],
  ['apple-touch-icon.png', 180, { rounded: false }]
];
for (const [name, size, opts] of outputs) {
  writeFileSync(join(ROOT, name), render(size, opts));
  console.log(`  ${name.padEnd(26)} ${size}x${size}`);
}
writeFileSync(join(ROOT, 'icon.svg'), svg);
console.log('  icon.svg                  vector');
console.log(`Icons rebuilt (5 PNG + 1 SVG).`);
