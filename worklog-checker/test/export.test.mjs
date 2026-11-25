import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseCSV, readCoems } from '../src/logic.js';
import { computeCheck, buildLeaveIndex, syncRoster, makeRecord, reminderDate, DEFAULT_SETTINGS } from '../src/check.js';
import { buildWorkbook, workbookBytes, readTableFile } from '../src/io.js';
import { makeSample } from '../src/sample.js';

test('the Excel export has the three sheets with the right content, and can be read back', () => {
  const sm = makeSample('2026-11-26');
  const logs = readCoems([{ name: 'CSV', rows: parseCSV(sm.coemsCsv) }]).logs;
  const roster = syncRoster([], logs).roster;
  const res = computeCheck({ logs, tb: buildLeaveIndex(sm.tbPdfs), roster, settings: DEFAULT_SETTINGS, from: sm.from, to: sm.to });
  const hans = res.rows.find((r) => r.person.name === 'Hans Müller');
  const state = { [hans.person.id]: { notified: true, notifiedAt: '2026-11-26', missing: hans.missing, reply: { status: 'will-update', dates: hans.missing } } };
  const rec = makeRecord({ checkDate: '2026-11-24', from: sm.from, to: sm.to, result: res, state: { [hans.person.id]: { notified: true, notifiedAt: '2026-11-24' } }, now: '2026-11-24T09:00:00.000Z' });
  const wb = buildWorkbook(XLSX, { result: res, settings: DEFAULT_SETTINGS, from: sm.from, to: sm.to, state, history: [rec], checkDate: '2026-11-26', reminderOf: (r) => reminderDate([rec], r.person, r.missing) });
  const back = readTableFile(XLSX, 'x.xlsx', workbookBytes(XLSX, wb));
  assert.deepEqual(back.sheets.map((s) => s.name), ['This check', 'Day by day', 'Past checks']);
  const summary = back.sheets[0].rows;
  assert.deepEqual(summary[4], ['Person', 'Leave source', 'Working days checked', 'Missing days', 'Missing dates', 'Notified', 'Reminder of', 'Reply', 'Note']);
  const hansRow = summary.find((r) => r[0] === 'Hans Müller');
  assert.equal(hansRow[3], 3);
  assert.equal(hansRow[4], 'from 23.11.2026 onwards');
  assert.equal(hansRow[5], 'Yes');
  assert.equal(hansRow[6], '24.11.2026'); // told before, still missing
  assert.equal(hansRow[7], 'Will update');
  const grid = back.sheets[1].rows;
  assert.equal(grid[0][0], 'Person');
  const felix = grid.find((r) => r[0] === 'Felix Wagner');
  assert.ok(felix.some((c) => c === 'MISSING') && felix.some((c) => String(c).startsWith('Leave (I)')));
  assert.ok(grid.find((r) => r[0] === 'Jonas Weber').every((c, i) => i === 0 || typeof c === 'number')); // hours, as numbers
  assert.equal(back.sheets[2].rows[0][8], 'Reply');
});
