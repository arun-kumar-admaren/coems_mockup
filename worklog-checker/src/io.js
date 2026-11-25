/*
 * File reading and Excel writing. The SheetJS library is passed in (`XLSX`),
 * so this works both in the browser (window.XLSX) and in the Node tests.
 */
import { XlDate, parseCSV, fmtDate, weekdayName, dow, cellText } from './logic.js';
import { summarize, REPLIES } from './check.js';

function decodeText(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); } // typical for German CSV exports
}

function cellValue(XLSX, cell) {
  if (!cell || cell.v == null) return '';
  if (cell.t === 'n') return cell.z && XLSX.SSF.is_date(cell.z) ? new XlDate(cell.v) : cell.v;
  if (cell.t === 'b') return cell.v ? 'TRUE' : 'FALSE';
  if (cell.v instanceof Date) return cell.v;
  return String(cell.v).trim();
}
function sheetRows(XLSX, ws) {
  if (!ws || !ws['!ref']) return [];
  const range = XLSX.utils.decode_range(ws['!ref']);
  const rows = [];
  for (let R = range.s.r; R <= range.e.r; R++) {
    const row = [];
    for (let C = range.s.c; C <= range.e.c; C++) row.push(cellValue(XLSX, ws[XLSX.utils.encode_cell({ r: R, c: C })]));
    rows.push(row);
  }
  return rows;
}

/** Reads .xlsx / .xls / .csv into { sheets: [{ name, rows }] }. Dates stay un-guessed until the user maps the columns. */
export function readTableFile(XLSX, fileName, buf) {
  if (/\.(csv|txt|tsv)$/i.test(fileName)) return { sheets: [{ name: 'CSV', rows: parseCSV(decodeText(buf)) }] };
  const wb = XLSX.read(buf, { type: buf instanceof Uint8Array ? 'array' : 'array', cellNF: true, cellDates: false });
  return { sheets: wb.SheetNames.map((name) => ({ name, rows: sheetRows(XLSX, wb.Sheets[name]) })) };
}
/** The sheet with the most filled rows is almost always the data. */
export function bestSheet(sheets) {
  let best = 0, bestN = -1;
  sheets.forEach((s, i) => {
    const n = s.rows.filter((r) => r.some((c) => cellText(c) !== '')).length;
    if (n > bestN) { best = i; bestN = n; }
  });
  return best;
}

const round2 = (n) => Math.round(n * 100) / 100;

const replyLabel = (r) => (r ? (REPLIES.find((x) => x.id === r.status) || { label: r.status }).label : '');

/**
 * The Excel file: this check, the day-by-day grid, and the saved history.
 * `state[personId]` = { notified, notifiedAt, reply, note }; `reminderOf(row)` returns the earlier notice date or null.
 */
export function buildWorkbook(XLSX, { result, settings, from, to, state = {}, history = [], checkDate, reminderOf = () => null }) {
  const f = (d) => fmtDate(d, settings.dateFormat);
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['Worklog check'],
    ['Check date', f(checkDate)],
    ['Period', `${f(from)} – ${f(to)}`],
    [],
    ['Person', 'Leave source', 'Working days checked', 'Missing days', 'Missing dates', 'Notified', 'Reminder of', 'Reply', 'Note'],
  ];
  const sorted = [...result.rows].sort((a, b) => b.missing.length - a.missing.length || a.person.name.localeCompare(b.person.name));
  for (const r of sorted) {
    const s = summarize(r, settings);
    const parts = s.dates.map(f);
    if (s.onwardsFrom) parts.push(`from ${f(s.onwardsFrom)} onwards`);
    const st = state[r.person.id] || {};
    const rem = reminderOf(r);
    summaryRows.push([
      r.person.name, r.source === 'timebutler' ? 'Timebutler' : 'none', r.expected.length, r.missing.length,
      parts.join(', '), st.notified ? 'Yes' : r.missing.length ? 'No' : '',
      rem ? f(rem) : '', replyLabel(st.reply), st.note || '',
    ]);
  }
  const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
  ws1['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 20 }, { wch: 13 }, { wch: 60 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'This check');

  const weekdays = result.days.filter((d) => dow(d) !== 0 && dow(d) !== 6);
  const grid = [['Person', ...weekdays.map((d) => `${weekdayName(d)} ${fmtDate(d)}`)]];
  for (const r of sorted) {
    grid.push([r.person.name, ...weekdays.map((d) => {
      const c = r.cells[d];
      if (c.status === 'ok') return round2(c.hours);
      if (c.status === 'missing') return 'MISSING';
      if (c.status === 'leave') return `Leave${c.note ? ` (${c.note})` : ''}`;
      if (c.status === 'holiday') return `Holiday${c.note ? ` (${c.note})` : ''}`;
      return '–';
    })]);
  }
  const ws2 = XLSX.utils.aoa_to_sheet(grid);
  ws2['!cols'] = [{ wch: 26 }, ...weekdays.map(() => ({ wch: 16 }))];
  XLSX.utils.book_append_sheet(wb, ws2, 'Day by day');

  const hist = [['Check date', 'Period from', 'Period to', 'Person', 'Missing days', 'Missing dates', 'Notified', 'Notified on', 'Reply']];
  for (const rec of [...history].sort((a, b) => (a.savedAt || '').localeCompare(b.savedAt || ''))) {
    for (const r of rec.results || []) {
      hist.push([f(rec.checkDate), f(rec.from), f(rec.to), r.name, (r.missing || []).length,
        (r.missing || []).map(f).join(', '), r.notified ? 'Yes' : 'No', r.notified && r.notifiedAt ? f(r.notifiedAt) : '', replyLabel(r.reply)]);
    }
  }
  const ws3 = XLSX.utils.aoa_to_sheet(hist);
  ws3['!cols'] = [{ wch: 13 }, { wch: 13 }, { wch: 13 }, { wch: 26 }, { wch: 13 }, { wch: 60 }, { wch: 10 }, { wch: 13 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'Past checks'); // "History" is a name Excel reserves
  return wb;
}
export const workbookBytes = (XLSX, wb) => XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
