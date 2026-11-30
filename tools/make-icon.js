'use strict';

/* Генератор иконки Morse Lab: тёмный скруглённый квадрат,
   знак «точка — тире — точка» с мягким свечением.
   Запуск: node tools/make-icon.js */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIZE = 512;
const SS = 4;
const S = SIZE * SS;
const OUT = path.join(__dirname, '..', 'build', 'icon.png');

const px = new Float32Array(S * S * 4); // premultiplied r,g,b,a

function blend(x, y, r, g, b, a) {
  if (a <= 0) return;
  const i = (y * S + x) * 4;
  const ia = 1 - a;
  px[i] = r * a + px[i] * ia;
  px[i + 1] = g * a + px[i + 1] * ia;
  px[i + 2] = b * a + px[i + 2] * ia;
  px[i + 3] = a + px[i + 3] * ia;
}

function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }

function sdRoundRect(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - (hw - r);
  const qy = Math.abs(y - cy) - (hh - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) - r;
}

/* Фон */
const bg = { cx: 1024, cy: 1024, hw: 984, hh: 984, r: 228 };
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const d = sdRoundRect(x, y, bg.cx, bg.cy, bg.hw, bg.hh, bg.r);
    const edge = clamp(0.5 - d, 0, 1);
    if (edge <= 0) continue;
    const t = y / S;
    let r = 0.043 + 0.016 * (1 - t);
    let g = 0.070 + 0.028 * (1 - t);
    let b = 0.118 + 0.043 * (1 - t);
    const gx = (x - S * 0.36) / (S * 0.62);
    const gy = (y - S * 0.28) / (S * 0.62);
    const glow = Math.exp(-(gx * gx + gy * gy) * 2.1) * 0.28;
    r += 0.08 * glow;
    g += 0.18 * glow;
    b += 0.32 * glow;
    blend(x, y, r, g, b, edge);
  }
}

/* Внутренняя рамка */
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const d = sdRoundRect(x, y, bg.cx, bg.cy, bg.hw - 10, bg.hh - 10, bg.r - 10);
    if (d > -4 && d < 2) {
      blend(x, y, 0.35, 0.62, 0.92, 0.16);
    }
  }
}

/* Элементы: точка — тире — точка */
const elements = [
  { type: 'dot', cx: 629, cy: 1024, r: 95, color: [0.35, 0.71, 1.0] },
  { type: 'dash', cx: 1024, cy: 1024, hw: 230, hh: 52, r: 52, color: [0.42, 0.78, 1.0] },
  { type: 'dot', cx: 1419, cy: 1024, r: 95, color: [0.61, 0.53, 1.0] }
];

function sdElement(e, x, y) {
  if (e.type === 'dot') return sdCircle(x, y, e.cx, e.cy, e.r);
  return sdRoundRect(x, y, e.cx, e.cy, e.hw, e.hh, e.r);
}

elements.forEach(function (e) {
  const reach = (e.type === 'dot' ? e.r : Math.max(e.hw, e.hh)) + 260;
  const minX = Math.max(0, Math.floor(e.cx - reach));
  const maxX = Math.min(S - 1, Math.ceil(e.cx + reach));
  const minY = Math.max(0, Math.floor(e.cy - reach));
  const maxY = Math.min(S - 1, Math.ceil(e.cy + reach));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d = sdElement(e, x, y);
      const aa = clamp(0.5 - d, 0, 1);
      if (aa > 0) {
        blend(x, y, e.color[0], e.color[1], e.color[2], aa);
      }
      if (d > -2) {
        const halo = Math.exp(-Math.pow(Math.max(0, d) / 135, 2)) * 0.36;
        if (halo > 0.004) {
          blend(x, y, e.color[0], e.color[1], e.color[2], halo * (1 - aa));
        }
      }
    }
  }
});

/* Даунсемплинг с учётом альфы */
const out = Buffer.alloc(SIZE * SIZE * 4);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) {
      for (let sx = 0; sx < SS; sx++) {
        const i = ((y * SS + sy) * S + (x * SS + sx)) * 4;
        r += px[i]; g += px[i + 1]; b += px[i + 2]; a += px[i + 3];
      }
    }
    const n = SS * SS;
    const o = (y * SIZE + x) * 4;
    if (a > 0) {
      out[o] = Math.round(clamp(r / a, 0, 1) * 255);
      out[o + 1] = Math.round(clamp(g / a, 0, 1) * 255);
      out[o + 2] = Math.round(clamp(b / a, 0, 1) * 255);
    }
    out[o + 3] = Math.round(clamp(a / n, 0, 1) * 255);
  }
}

/* PNG */
let crcTable = null;
function crc32(buf) {
  if (!crcTable) {
    crcTable = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0;
  out.copy(raw, y * (SIZE * 4 + 1) + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
]);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, png);
console.log('icon written:', OUT, png.length, 'bytes');
