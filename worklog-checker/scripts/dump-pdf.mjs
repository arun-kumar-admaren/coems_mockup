// Prints every text item of a PDF with its position (top-left origin), to study a layout.
import { readFileSync } from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const data = new Uint8Array(readFileSync(process.argv[2]));
const doc = await pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true }).promise;
console.log('pages', doc.numPages);
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
console.log('size', vp.width, vp.height);
const tc = await page.getTextContent();
const items = tc.items.filter((i) => i.str && i.str.trim()).map((i) => ({
  s: i.str, x: +i.transform[4].toFixed(1), y: +(vp.height - i.transform[5]).toFixed(1), w: +i.width.toFixed(1), h: +i.height.toFixed(1),
}));
console.log('items', items.length);
const from = +(process.argv[3] || 0), to = +(process.argv[4] || 9999);
const rows = new Map();
for (const it of items) { if (it.y < from || it.y > to) continue; (rows.get(it.y) || rows.set(it.y, []).get(it.y)).push(it); }
for (const y of [...rows.keys()].sort((a, b) => a - b)) {
  console.log(y, rows.get(y).sort((a, b) => a.x - b.x).map((i) => `${i.x}|${i.s}|w${i.w}`).join('  '));
}
