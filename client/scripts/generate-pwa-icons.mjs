/**
 * One-shot raster icon generator. Run via:
 *   node scripts/generate-pwa-icons.mjs
 *
 * Produces:
 *   public/icons/icon-192.png
 *   public/icons/icon-512.png
 *   public/icons/icon-maskable-512.png
 *
 * No external dependencies — uses the built-in zlib + a hand-rolled PNG
 * encoder so this runs on a fresh checkout with zero install steps.
 *
 * Brand: sky gradient tile (#0ea5e9 -> #0369a1) with a white check.
 * This matches the SimTest primary palette and the inline-SVG check used
 * across the UI. Regenerating overwrites the PNGs in public/icons/.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '..', 'public', 'icons');
mkdirSync(OUT_DIR, { recursive: true });

// --- PNG encoder (no deps) ---
function crc32(buf) {
  let table = crc32._t;
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    crc32._t = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// --- Brand tile: sky diagonal gradient, optional rounded corners ---
const C0 = [14, 165, 233]; // sky-500
const C1 = [3, 105, 161]; // sky-700

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function fillTile(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const cornerR = maskable ? 0 : size * 0.1875;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let inside = true;
      if (cornerR > 0) {
        const dx = Math.abs(x + 0.5 - size / 2) - (size / 2 - cornerR);
        const dy = Math.abs(y + 0.5 - size / 2) - (size / 2 - cornerR);
        if (dx > 0 && dy > 0 && dx * dx + dy * dy > cornerR * cornerR) inside = false;
      }
      if (!inside) continue; // transparent corner
      const t = (x / (size - 1) + y / (size - 1)) / 2;
      buf[i] = Math.round(C0[0] + (C1[0] - C0[0]) * t);
      buf[i + 1] = Math.round(C0[1] + (C1[1] - C0[1]) * t);
      buf[i + 2] = Math.round(C0[2] + (C1[2] - C0[2]) * t);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function drawCheck(buf, size) {
  const w = size * 0.0625;
  const ax = size * 0.28, ay = size * 0.545;
  const bx = size * 0.45, by = size * 0.70;
  const cx = size * 0.74, cy = size * 0.30;
  const pad = w + 1;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad));
  const x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx) + pad));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad));
  const y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy) + pad));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.min(segDist(x, y, ax, ay, bx, by), segDist(x, y, bx, by, cx, cy));
      if (d <= w) {
        const i = (y * size + x) * 4;
        buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255; buf[i + 3] = 255;
      }
    }
  }
}

function generate(size, name, { maskable = false } = {}) {
  const buf = fillTile(size, maskable);
  drawCheck(buf, size);
  const png = encodePng(size, size, buf);
  const path = resolve(OUT_DIR, name);
  writeFileSync(path, png);
  console.log(`ok ${path} ${png.length.toLocaleString()} bytes`);
}

generate(192, 'icon-192.png');
generate(512, 'icon-512.png');
generate(512, 'icon-maskable-512.png', { maskable: true });
