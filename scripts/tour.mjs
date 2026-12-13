// Builds the animated README tour (docs/images/tour.png, an animated PNG) and the uniform
// README gallery (docs/images/gallery/*.png) from the screenshots.
//   node scripts/tour.mjs        (run scripts/screenshots.mjs first)
// No dependencies: decodes the 8-bit RGB screenshots, crops them to 1440x900 and writes APNG frames.
import fs from 'node:fs';
import zlib from 'node:zlib';

const DIR = new URL('../docs/images/', import.meta.url);
const W = 1440, H = 900, DELAY_MS = 2200;
const FRAMES = ['dashboard', 'planung', 'radar-jump', 'steuern', 'depot', 'automatik', 'design-picker', 'dashboard-dark', 'theme-cyberpunk', 'theme-glas'];

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])));
  return Buffer.concat([head, data, crc]);
};
const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };

// decode an 8-bit RGB, non-interlaced PNG into raw rows (3 bytes per pixel)
function decode(file) {
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  if (buf[24] !== 8 || buf[25] !== 2 || buf[28] !== 0) throw new Error(file + ': only 8-bit RGB, non-interlaced');
  const idat = [];
  for (let p = 8; p < buf.length;) { const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8); if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len)); p += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpr = w * 3, out = Buffer.alloc(bpr * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (bpr + 1)], src = raw.subarray(y * (bpr + 1) + 1, (y + 1) * (bpr + 1)), row = out.subarray(y * bpr, (y + 1) * bpr), up = y ? out.subarray((y - 1) * bpr, y * bpr) : null;
    for (let x = 0; x < bpr; x++) {
      const a = x >= 3 ? row[x - 3] : 0, b = up ? up[x] : 0, c = up && x >= 3 ? up[x - 3] : 0;
      row[x] = (src[x] + [0, a, b, (a + b) >> 1, paeth(a, b, c)][f]) & 255;
    }
  }
  return { w, h, data: out };
}

// filter every row with the cheapest of None/Sub/Up/Paeth and deflate
function encode(img) {
  const bpr = W * 3, out = Buffer.alloc((bpr + 1) * H), cand = [0, 1, 2, 4].map(() => Buffer.alloc(bpr));
  for (let y = 0; y < H; y++) {
    const row = img.data.subarray(y * img.w * 3, y * img.w * 3 + bpr), up = y ? img.data.subarray((y - 1) * img.w * 3, (y - 1) * img.w * 3 + bpr) : null;
    let best = 0, bestSum = Infinity;
    [0, 1, 2, 4].forEach((f, i) => {
      let sum = 0;
      for (let x = 0; x < bpr; x++) {
        const a = x >= 3 ? row[x - 3] : 0, b = up ? up[x] : 0, c = up && x >= 3 ? up[x - 3] : 0;
        const v = (row[x] - [0, a, b, 0, paeth(a, b, c)][f]) & 255;
        cand[i][x] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) { bestSum = sum; best = i; }
    });
    out[y * (bpr + 1)] = [0, 1, 2, 4][best]; cand[best].copy(out, y * (bpr + 1) + 1);
  }
  return zlib.deflateSync(out, { level: 9 });
}

const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const actl = Buffer.alloc(8); actl.writeUInt32BE(FRAMES.length, 0); actl.writeUInt32BE(0, 4); // 0 = loop forever
const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('acTL', actl)];
let seq = 0;
FRAMES.forEach((name, i) => {
  const img = decode(new URL(name + '.png', DIR));
  if (img.w !== W || img.h < H) throw new Error(name + ': expected width ' + W + ' and height >= ' + H);
  const fctl = Buffer.alloc(26);
  fctl.writeUInt32BE(seq++, 0); fctl.writeUInt32BE(W, 4); fctl.writeUInt32BE(H, 8);
  fctl.writeUInt16BE(DELAY_MS, 20); fctl.writeUInt16BE(1000, 22); // delay = DELAY_MS/1000 s
  parts.push(chunk('fcTL', fctl));
  const z = encode(img);
  if (i === 0) parts.push(chunk('IDAT', z));
  else { const s = Buffer.alloc(4); s.writeUInt32BE(seq++); parts.push(chunk('fdAT', Buffer.concat([s, z]))); }
  console.log('frame', name);
});
parts.push(chunk('IEND', Buffer.alloc(0)));
const png = Buffer.concat(parts);
fs.writeFileSync(new URL('tour.png', DIR), png);
console.log('saved tour.png', Math.round(png.length / 1024), 'KB');

// README gallery: every screenshot as a uniform 1440x900 picture (tall full-page shots cropped to the top)
const GALLERY = ['planung', 'radar-jump', 'analyse', 'depot', 'steuern', 'konten', 'automatik', 'sicherheit', 'design-picker', 'dashboard-dark', 'theme-cyberpunk', 'theme-glas'];
const GDIR = new URL('gallery/', DIR);
fs.mkdirSync(GDIR, { recursive: true });
for (const name of GALLERY) {
  const img = decode(new URL(name + '.png', DIR));
  const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', encode(img)), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(new URL(name + '.png', GDIR), out);
}
console.log('saved gallery/', GALLERY.length, 'pictures');
