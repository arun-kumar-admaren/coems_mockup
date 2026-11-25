// Step 1 test: read the Timebutler PDF and the COEMS export for the same month and compare them.
// Usage: node scripts/check-october.mjs <timebutler.pdf> <coems.xlsx>
import { readFileSync } from 'node:fs';
import * as XLSX from 'xlsx';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readTimebutlerPdf } from '../src/pdf.js';
import { leaveDays, CODES } from '../src/timebutler.js';
import { readTableFile, bestSheet } from '../src/io.js';
import { detectHeaderRow, cellText, guessCoemsMap, extractLogs, findByName, iso, dow } from '../src/logic.js';

const [pdfPath, xlsxPath] = process.argv.slice(2);
const tb = await readTimebutlerPdf(pdfjs, new Uint8Array(readFileSync(pdfPath)));
console.log(`PDF: ${tb.pages} page, ${tb.month}/${tb.year}, ${tb.people.length} people, ${tb.warnings.length} warnings`);
tb.warnings.forEach((w) => console.log('  warning:', w));

const file = readTableFile(XLSX, xlsxPath, new Uint8Array(readFileSync(xlsxPath)));
const sheet = file.sheets.find((s) => /group/i.test(s.name)) || file.sheets[bestSheet(file.sheets)];
const hr = detectHeaderRow(sheet.rows);
const table = { headers: sheet.rows[hr].map(cellText), rows: sheet.rows.slice(hr + 1) };
const map = guessCoemsMap(table.headers);
const ex = extractLogs(table, map);
console.log(`COEMS: sheet "${sheet.name}", header row ${hr + 1}, ${ex.logs.size} people, ${ex.min} to ${ex.max}${ex.wide ? ' (dates as columns)' : ''}, skipped ${ex.skipped}`);

const weekdays = [];
for (let d = 1; d <= tb.daysInMonth; d++) { const s = iso(tb.year, tb.month, d); if (dow(s) !== 0 && dow(s) !== 6) weekdays.push(d); }
const day = (d) => iso(tb.year, tb.month, d);

let unmatched = 0, totalUnexplained = 0;
console.log('\nperson (Timebutler) -> COEMS person | zero weekdays | leave weekdays (full) | half | UNEXPLAINED (zero, not excused) | excused but logged');
for (const p of tb.people) {
  const e = findByName(ex.logs, p.name);
  const codes = [...new Set(p.entries.map((x) => x.code))].join(',') || '-';
  if (!e) { unmatched++; console.log(`${p.name.padEnd(36)} -> NOT IN COEMS            codes: ${codes}`); continue; }
  const leave = leaveDays(p);
  const zero = weekdays.filter((d) => !(e.days.get(day(d)) > 0));
  const full = weekdays.filter((d) => leave.has(d) && !leave.get(d).half);
  const half = weekdays.filter((d) => leave.has(d) && leave.get(d).half);
  const unexplained = zero.filter((d) => !full.includes(d));
  const logged = full.filter((d) => e.days.get(day(d)) > 0);
  totalUnexplained += unexplained.length;
  console.log(`${p.name.padEnd(36)} -> ${e.name.padEnd(20)} | zero ${JSON.stringify(zero)} | leave ${JSON.stringify(full)} | half ${JSON.stringify(half)} | UNEXPLAINED ${JSON.stringify(unexplained)} | logged-on-leave ${JSON.stringify(logged)}   codes: ${codes}`);
}
console.log(`\nunmatched Timebutler people: ${unmatched}; unexplained zero weekdays in total: ${totalUnexplained}`);
const unknown = new Set(tb.people.flatMap((p) => p.entries.map((x) => x.code)).filter((c) => !CODES[c]));
console.log('codes not in the legend table:', [...unknown]);
