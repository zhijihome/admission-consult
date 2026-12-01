// Generate simple PNG icons without canvas: blue rounded square + two white chat bubbles.
import zlib from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function makeIcon(size, maskable) {
  const px = Buffer.alloc(size * size * 4);
  const r = maskable ? size * 0.16 : size * 0.22;
  const inset = maskable ? size * 0.08 : 0;
  const inside = (x, y) => {
    const x0 = inset, x1 = size - inset, y0 = inset, y1 = size - inset;
    if (x < x0 || x >= x1 || y < y0 || y >= y1) return false;
    const cx = Math.max(x0 + r, Math.min(x, x1 - r));
    const cy = Math.max(y0 + r, Math.min(y, y1 - r));
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r || (x >= x0 + r && x < x1 - r) || (y >= y0 + r && y < y1 - r);
  };
  // rounded-rect test for bubbles
  const inBubble = (x, y, bx, by, bw, bh, br) => {
    if (x < bx || x >= bx + bw || y < by || y >= by + bh) return false;
    const cx = Math.max(bx + br, Math.min(x, bx + bw - br));
    const cy = Math.max(by + br, Math.min(y, by + bh - br));
    return (x - cx) ** 2 + (y - cy) ** 2 <= br * br || (x >= bx + br && x < bx + bw - br) || (y >= by + br && y < by + bh - br);
  };
  const s = size;
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      if (!inside(x, y)) {
        px[i + 3] = 0;
        continue;
      }
      // blue background
      px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; px[i + 3] = 255;
      // bubble 1 (upper-left, white)
      if (inBubble(x, y, s * 0.16, s * 0.20, s * 0.46, s * 0.34, s * 0.08) ||
          (x >= s * 0.24 && x < s * 0.34 && y >= s * 0.50 && y < s * 0.62 && y - s * 0.5 < (x - s * 0.24) * 0.9)) {
        px[i] = 0xff; px[i + 1] = 0xff; px[i + 2] = 0xff;
      }
      // bubble 2 (lower-right, light)
      if (inBubble(x, y, s * 0.40, s * 0.48, s * 0.44, s * 0.32, s * 0.08)) {
        px[i] = 0xd6; px[i + 1] = 0xe4; px[i + 2] = 0xff;
      }
      // text lines inside bubble 1
      if (y > s * 0.30 && y < s * 0.34 && x > s * 0.22 && x < s * 0.54) { px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; }
      if (y > s * 0.40 && y < s * 0.44 && x > s * 0.22 && x < s * 0.46) { px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; }
      // dots inside bubble 2 (РУ)
      if (y > s * 0.58 && y < s * 0.66 && x > s * 0.48 && x < s * 0.52) { px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; }
      if (y > s * 0.58 && y < s * 0.66 && x > s * 0.57 && x < s * 0.61) { px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; }
      if (y > s * 0.58 && y < s * 0.66 && x > s * 0.66 && x < s * 0.70) { px[i] = 0x17; px[i + 1] = 0x5c; px[i + 2] = 0xd3; }
    }
  }
  return encodePng(s, s, px);
}

mkdirSync('public/icons', { recursive: true });
for (const [name, size, mask] of [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true], // iOS needs opaque bg
]) {
  writeFileSync(`public/icons/${name}`, makeIcon(size, mask));
  console.log('wrote', name);
}
