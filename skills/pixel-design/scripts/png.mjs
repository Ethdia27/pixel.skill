// Minimal PNG writer (RGBA, or palette when the image has 256 colours or fewer).
import { deflateSync, crc32 } from 'node:zlib';

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
  return out;
}

export function png(grid, scale = 1) {
  const w = grid.w * scale, h = grid.h * scale;
  const index = new Map();
  for (const c of grid.data) if (!index.has(c)) index.set(c, index.size);
  const indexed = index.size <= 256, bpp = indexed ? 1 : 4;
  const raw = Buffer.alloc((w * bpp + 1) * h);
  for (let y = 0; y < h; y++) {
    const at = y * (w * bpp + 1) + 1;
    for (let x = 0; x < w; x++) {
      const c = grid.data[Math.floor(y / scale) * grid.w + Math.floor(x / scale)];
      if (indexed) raw[at + x] = index.get(c);
      else raw.writeUInt32LE(c, at + x * 4);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4);
  head[8] = 8; head[9] = indexed ? 3 : 6;
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)];
  if (indexed) {
    const colors = [...index.keys()];
    parts.push(chunk('PLTE', Buffer.from(colors.flatMap((c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255]))));
    parts.push(chunk('tRNS', Buffer.from(colors.map((c) => c >>> 24))));
  }
  parts.push(chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
