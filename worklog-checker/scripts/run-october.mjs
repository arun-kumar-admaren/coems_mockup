// Runs the whole check on real exports and prints what the app would show.
// Usage: node scripts/run-october.mjs <timebutler.pdf> <coems.xlsx> [from] [to] [Name to leave out]
import { readFileSync } from 'node:fs';
import * as XLSX from 'xlsx';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readTimebutlerPdf } from '../src/pdf.js';
import { readTableFile } from '../src/io.js';
import { readCoems, fmtDate } from '../src/logic.js';
import { buildLeaveIndex, syncRoster, computeCheck, buildMessage, missingLabels, DEFAULT_SETTINGS } from '../src/check.js';

const [pdfPath, xlsxPath, from = '2026-10-01', to = '2026-10-31', leaveOut = ''] = process.argv.slice(2);
const bytes = (p) => new Uint8Array(readFileSync(p));
const tbPdf = await readTimebutlerPdf(pdfjs, bytes(pdfPath));
const coems = readCoems(readTableFile(XLSX, xlsxPath, bytes(xlsxPath)).sheets);
const { roster } = syncRoster([], coems.logs);
roster.forEach((p) => { if (p.name === leaveOut) p.include = false; });
const settings = { ...DEFAULT_SETTINGS };
const res = computeCheck({ logs: coems.logs, tb: buildLeaveIndex([tbPdf]), roster, settings, from, to });

console.log(`COEMS "${coems.sheetName}": ${coems.logs.size} people. Timebutler: ${tbPdf.people.length} people, ${tbPdf.month}/${tbPdf.year}. Period ${from} to ${to}.`);
const sorted = [...res.rows].sort((a, b) => b.missing.length - a.missing.length || a.person.name.localeCompare(b.person.name));
console.log('\nperson | source | missing | labels');
for (const r of sorted) {
  const labels = missingLabels(r, settings).map((l) => l.text).join(', ');
  const extra = [r.suggestWorkDays ? `suggest working days ${r.suggestWorkDays.workDays} (${r.suggestWorkDays.off.map((o) => `weekday ${o.weekday}: ${o.missing}/${o.total} empty`).join(', ')})` : '', r.halfDays.length ? `half days ${r.halfDays.length}` : ''].filter(Boolean).join('; ');
  console.log(`${r.person.name.padEnd(24)} ${r.source.padEnd(10)} ${String(r.missing.length).padStart(2)}  ${labels}${extra ? `   [${extra}]` : ''}`);
}
console.log('\nSuspected holidays (most of a group logged nothing):');
for (const s of res.suspects) console.log(`  ${fmtDate(s.date)} group ${s.group}: ${s.missing} of ${s.expected} missing`);
console.log('Timebutler people not in the list:', res.unmatchedTb);
const withMissing = sorted.filter((r) => r.missing.length);
console.log(`\n${withMissing.length} of ${res.rows.length} people have missing days. Example messages:\n`);
for (const r of withMissing.slice(0, 3)) console.log(`--- ${r.person.name}\n${buildMessage(r, settings)}\n`);
