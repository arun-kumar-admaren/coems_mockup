// Draws the app icon (a white check on a blue rounded square) and writes assets/icon.png and assets/worklog-checker.ico.
// Run once: node scripts/make-icon.mjs   (the result is committed, so you normally never need to)
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const N = 64, SS = 4; // 64 px, 4x4 samples per pixel for smooth edges
const BLUE = [37, 99, 214], WHITE = [255, 255, 255];
const segs = [[[17, 34], [28, 45]], [[28, 45], [48, 21]]];
const half = 4.4;

function distToSeg(px, py, [[ax, ay], [bx, by]]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function inRoundedSquare(x, y, r = 14) {
  const cx = Math.min(Math.max(x, r), N - r), cy = Math.min(Math.max(y, r), N - r);
  return Math.hypot(x - cx, y - cy) <= r;
}
const raw = Buffer.alloc((N * 4 + 1) * N);
for (let y = 0; y < N; y++) {
  raw[y * (N * 4 + 1)] = 0; // PNG row filter: none
  for (let x = 0; x < N; x++) {
    let a = 0, w = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const px = x + (sx + 0.5) / SS, py = y + (sy + 0.5) / SS;
      if (!inRoundedSquare(px, py)) continue;
      a++;
      if (segs.some((s) => distToSeg(px, py, s) <= half)) w++;
    }
    const total = SS * SS, o = y * (N * 4 + 1) + 1 + x * 4;
    const cover = a / total, white = a ? w / a : 0;
    for (let c = 0; c < 3; c++) raw[o + c] = Math.round(BLUE[c] * (1 - white) + WHITE[c] * white);
    raw[o + 3] = Math.round(cover * 255);
  }
}
const chunk = (type, data) => {
  const t = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0);
  return Buffer.concat([len, t, data, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);

// .ico = a small header plus the PNG
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
ico[6] = N; ico[7] = N; ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png.length, 14); ico.writeUInt32LE(22, 18);
mkdirSync('assets', { recursive: true });
writeFileSync('assets/icon.png', png);
writeFileSync('assets/worklog-checker.ico', Buffer.concat([ico, png]));
console.log(`assets/icon.png (${png.length} bytes), assets/worklog-checker.ico`);
