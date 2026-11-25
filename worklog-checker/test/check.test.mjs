import test from 'node:test';
import assert from 'node:assert/strict';
import {
  easter, publicHolidays, holidayOn, parseDateValue, parseHours, parseCSV, XlDate, nameKey, findByName, fmtDate,
  readCoems, nextCheckDay, addDays, dow, exportRangeFromName,
} from '../src/logic.js';
import {
  computeCheck, buildLeaveIndex, syncRoster, buildMessage, missingLabels, summarize, makeRecord, reminderDate,
  awaitingReplies, applyReply, addLeave, newPerson, DEFAULT_SETTINGS, teamsLink, suggestWorkDays, defaultPeriod,
} from '../src/check.js';
import { makeSample } from '../src/sample.js';

const settings = { ...DEFAULT_SETTINGS };
const coemsFromCsv = (csv) => readCoems([{ name: 'CSV', rows: parseCSV(csv) }]);

// ───────────── dates, holidays, values ─────────────
test('Easter and public holidays by Bundesland', () => {
  assert.equal(easter(2026), '2026-04-05');
  assert.equal(easter(2025), '2025-04-20');
  assert.equal(holidayOn('2026-04-03', ''), 'Karfreitag');
  assert.equal(holidayOn('2026-06-04', 'BY'), 'Fronleichnam');
  assert.equal(holidayOn('2026-06-04', 'HH'), null);
  assert.equal(holidayOn('2026-10-31', 'HH'), 'Reformationstag');
  assert.equal(holidayOn('2026-10-31', 'BY'), null);
  assert.equal(holidayOn('2026-11-18', 'SN'), 'Buß- und Bettag');
  // Hamburg, Bremen and Lower Saxony share the same days
  const key = (st) => [...publicHolidays(2026, st).keys()].sort().join();
  assert.equal(key('HH'), key('HB'));
  assert.equal(key('HH'), key('NI'));
});
test('dates and durations are read in the common spellings', () => {
  for (const s of ['12.11.2026', '2026-11-12', '12/11/2026', '12-11-2026', '12 Nov 2026', 'Nov 12, 2026', '12. November 2026']) assert.equal(parseDateValue(s), '2026-11-12', s);
  assert.equal(parseDateValue('31.02.2026'), null);
  assert.equal(parseDateValue(new XlDate((Date.UTC(2026, 10, 12) - Date.UTC(1899, 11, 30)) / 864e5)), '2026-11-12');
  assert.equal(parseHours('7:30'), 7.5);
  assert.equal(parseHours('7h 30m'), 7.5);
  assert.equal(parseHours('7,5'), 7.5);
  assert.equal(parseHours(450, 'minutes'), 7.5);
  assert.equal(parseHours(new XlDate(0.3125)), 7.5);
  assert.equal(parseHours('abc'), null);
});
test('CSV with semicolons, quotes and a BOM', () => {
  const rows = parseCSV('﻿User;Note;Hours\r\n"Müller; Hans";"said ""hi""";7,5\r\n');
  assert.deepEqual(rows, [['User', 'Note', 'Hours'], ['Müller; Hans', 'said "hi"', '7,5']]);
});
test('next check day is the next Tuesday or Thursday', () => {
  assert.equal(nextCheckDay('2026-11-25'), '2026-11-26'); // Wednesday → Thursday
  assert.equal(nextCheckDay('2026-11-26'), '2026-11-26');
  assert.equal(nextCheckDay('2026-11-27'), '2026-12-01'); // Friday → Tuesday
});

// ───────────── names ─────────────
test('Timebutler spellings (surname first) find their COEMS user', () => {
  // made-up names with the same shapes as the real ones: initials run together, hyphenated surname,
  // two-part surname, middle names, umlauts
  const coems = ['Jana O K', 'Mia Brandt', 'Jan Bakker', 'Min Lee Park', 'Paul Keller', 'Tom J Hall', 'Ben Stein', 'Lars Vogel', 'Kai R', 'Hans Müller'];
  const map = new Map(coems.map((n) => [nameKey(n), { name: n }]));
  const want = {
    'Ok, Jana': 'Jana O K', 'Brandt-Kruse, Mia Sophie': 'Mia Brandt', 'Van Dijk Bakker, Jan': 'Jan Bakker',
    'Lee Park, Min': 'Min Lee Park', 'Keller, Paul Georg': 'Paul Keller', 'Hall, Tom': 'Tom J Hall',
    'Stein, Ben Lukas': 'Ben Stein', 'Vogel, Lars': 'Lars Vogel', 'Mueller, Hans': 'Hans Müller',
  };
  for (const [tb, c] of Object.entries(want)) assert.equal(findByName(map, tb)?.name, c, tb);
  assert.equal(findByName(map, 'Nobody, Nora'), null);
  assert.equal(findByName(map, 'Roth, Kai'), null); // same first name, different surname
});

// ───────────── reading the COEMS export ─────────────
test('COEMS pivot (dates as columns, title row, Grand Total) and entry list give the same hours', () => {
  const serial = (d) => (Date.UTC(2026, 9, d) - Date.UTC(1899, 11, 30)) / 864e5;
  const pivot = { name: 'Group Details', rows: [
    ['Logged In Hours'],
    ['User', 'Estimation', new XlDate(serial(1)), new XlDate(serial(2)), new XlDate(serial(5)), 'Grand Total'],
    ['Anna Schmidt', '', 8, 0, 7.5, 15.5],
    ['Jonas Weber', '', 0, 8, 8, 16],
    ['Grand Total', '', 8, 8, 15.5, 31.5],
  ] };
  const list = { name: 'Worklog Details', rows: [
    ['ID', 'Engineering Name', 'Time Logged', 'Logged Date', 'Logged By'],
    [1, 'X', 8, '01-10-2026', 'Anna Schmidt'], [2, 'X', 4, '05-10-2026', 'Anna Schmidt'], [3, 'X', 3.5, '05-10-2026', 'Anna Schmidt'],
    [4, 'Y', 8, '02-10-2026', 'Jonas Weber'], [5, 'Y', 8, '05-10-2026', 'Jonas Weber'],
  ] };
  const a = readCoems([pivot]), b = readCoems([list]);
  assert.equal(a.wide, true);
  assert.equal(a.logs.size, 2); // Grand Total is not a person
  assert.equal(b.map.user, 4); // "Logged By", not "Engineering Name"
  for (const [k, e] of a.logs) for (const [d, h] of e.days) assert.equal(b.logs.get(k).days.get(d) || 0, h, `${k} ${d}`);
  assert.equal(readCoems([list, pivot]).sheetName, 'Group Details'); // prefers the pivot
});

// ───────────── the check, on the sample ─────────────
function sampleRun(overrides = {}) {
  const sm = makeSample('2026-11-26');
  const logs = coemsFromCsv(sm.coemsCsv).logs;
  const { roster } = syncRoster([], logs);
  const tb = buildLeaveIndex(sm.tbPdfs);
  const run = (extra = {}) => computeCheck({ logs, tb, roster: extra.roster || roster, settings: { ...settings, ...overrides, ...(extra.settings || {}) }, from: sm.from, to: sm.to });
  return { sm, logs, roster, tb, run };
}
const rowOf = (res, name) => res.rows.find((r) => r.person.name === name);

test('sample: everyone is found and Timebutler people are told apart from the rest', () => {
  const { sm, roster, run } = sampleRun();
  assert.equal(roster.length, 13);
  const res = run();
  assert.equal(res.rows.filter((r) => r.source === 'timebutler').length, 8);
  assert.equal(res.rows.filter((r) => r.source === 'none').length, 5);
  assert.equal(res.unmatchedTb.length, 0);
  assert.equal(sm.days.length, 18);
});
test('sample: each case gives the right missing days and message', () => {
  const { sm, run } = sampleRun();
  const res = run();
  const e = sm.expect;
  assert.deepEqual(rowOf(res, e.onwards.name).missing, sm.days.slice(-3));
  assert.equal(buildMessage(rowOf(res, e.onwards.name), settings), 'Hi Hans,\n\nYour logs are missing from 23.11.2026 onwards.\n\nCould you please update them in COEMS? Thank you!');
  assert.deepEqual(rowOf(res, e.scattered.name).missing, e.scattered.dates);
  assert.match(buildMessage(rowOf(res, e.scattered.name), settings), /missing on 05\.11\.2026 and 12\.11\.2026\./);
  for (const n of e.clean) assert.deepEqual(rowOf(res, n).missing, [], n); // leave (V), pending leave (V?)
  const felix = rowOf(res, e.mixed.name);
  assert.deepEqual(felix.missing, [...e.mixed.dates, ...sm.days.slice(-2)]); // sick day excused
  assert.match(buildMessage(felix, settings), /missing on 18\.11\.2026, and from 24\.11\.2026 onwards\./);
  assert.deepEqual(missingLabels(felix, settings).map((l) => l.text), ['18.11.2026', '24.11.2026 → onwards']);
});
test('sample: business trip still needs a log, half-day leave still needs a log', () => {
  const { sm, run } = sampleRun();
  const marie = rowOf(run(), 'Marie Becker');
  assert.deepEqual(marie.missing, [sm.expect.businessTrip.date]); // BT day without hours
  assert.equal(marie.halfDays.length, 1); // half-day vacation, she logged 4 h → fine
  assert.equal(marie.cells[marie.halfDays[0]].status, 'ok');
  // with a different rule the business trip would excuse the day
  const tb2 = buildLeaveIndex(sm.tbPdfs, { BT: true });
  const logs = coemsFromCsv(sm.coemsCsv).logs;
  const res2 = computeCheck({ logs, tb: tb2, roster: syncRoster([], logs).roster, settings, from: sm.from, to: sm.to });
  assert.deepEqual(rowOf(res2, 'Marie Becker').missing, []);
});
test('sample: part-timer is recognised and fixed once the working days are set', () => {
  const { sm, roster, run } = sampleRun();
  const res = run();
  const tom = rowOf(res, sm.expect.partTimer);
  assert.equal(tom.missing.length, 6); // Thu + Fri of three weeks
  assert.deepEqual(tom.suggestWorkDays.workDays, [1, 2, 3]);
  assert.deepEqual(tom.suggestWorkDays.off, [{ weekday: 4, total: 3, missing: 3 }, { weekday: 5, total: 3, missing: 3 }]); // the evidence shown to the user
  const fixed = roster.map((p) => (p.name === 'Tom Klein' ? { ...p, workDays: [1, 2, 3] } : p));
  const res2 = run({ roster: fixed });
  assert.deepEqual(rowOf(res2, 'Tom Klein').missing, []);
  assert.equal(rowOf(res2, 'Tom Klein').suggestWorkDays, null);
  assert.equal(rowOf(res, 'Jonas Weber').suggestWorkDays, null);
});
test('sample: a day when most of the group logged nothing is flagged, confirming it clears it', () => {
  const { sm, run } = sampleRun();
  const res = run();
  assert.equal(res.suspects.length, 1);
  assert.deepEqual({ d: res.suspects[0].date, g: res.suspects[0].group, m: res.suspects[0].missing, e: res.suspects[0].expected }, { d: sm.expect.holiday, g: 'none', m: 5, e: 5 });
  // people without Timebutler data: every missing day is "no leave info"
  const sam = rowOf(res, 'Sam Rivera');
  assert.deepEqual(sam.unverified, sam.missing);
  // confirm as holiday for that group
  const res2 = run({ settings: { otherOffDays: `${sm.expect.holiday} Local holiday` } });
  assert.equal(res2.suspects.length, 0);
  assert.equal(rowOf(res2, 'Sam Rivera').missing.length, 1);
  // …or say it is not a holiday and the question goes away
  const res3 = run({ settings: { dismissedSuspects: [`none:${sm.expect.holiday}`] } });
  assert.equal(res3.suspects.length, 0);
});
test('sample: a reply "I was on leave" saves the days, so they are not flagged again', () => {
  const { sm, roster, run } = sampleRun();
  const res = run();
  const kim = rowOf(res, 'Kim Lee');
  assert.equal(kim.missing.length, 5); // the holiday + four days at the end
  const updated = applyReply(kim.person, { status: 'leave', dates: sm.days.slice(-4), note: 'on leave' });
  const roster2 = roster.map((p) => (p.id === kim.person.id ? updated : p));
  const after = rowOf(run({ roster: roster2 }), 'Kim Lee');
  assert.deepEqual(after.missing, [sm.expect.holiday]);
  assert.equal(after.cells[sm.days[sm.days.length - 1]].via, 'reply');
  assert.deepEqual(applyReply(kim.person, { status: 'will-update', dates: sm.days }).leave, []); // only leave/holiday are saved
  assert.equal(addLeave(kim.person, ['2026-11-23'], 'holiday').leave[0].kind, 'holiday');
});
test('reminders: told before and still missing → reminder line, and the waiting list', () => {
  const { sm, run } = sampleRun();
  const res = run();
  const hans = rowOf(res, 'Hans Müller');
  const state = { [hans.person.id]: { notified: true, notifiedAt: '2026-11-24' } };
  const rec = makeRecord({ checkDate: '2026-11-24', from: sm.from, to: sm.to, result: res, state, now: '2026-11-24T09:00:00.000Z' });
  assert.equal(rec.results.length, res.rows.filter((r) => r.missing.length).length);
  assert.equal(reminderDate([rec], hans.person, hans.missing), '2026-11-24');
  assert.equal(reminderDate([rec], rowOf(res, 'Anna Schmidt').person, rowOf(res, 'Anna Schmidt').missing), null); // never told
  const msg = buildMessage(hans, settings, '2026-11-24');
  assert.match(msg, /onwards\.\n\(This is a reminder – I flagged it on 24\.11\.2026 as well\.\)\n\nCould you/);
  assert.deepEqual(awaitingReplies([rec]).map((a) => a.name), ['Hans Müller']);
  // after "on leave" they are no longer waiting
  const rec2 = { ...rec, results: rec.results.map((r) => (r.name === 'Hans Müller' ? { ...r, reply: { status: 'leave' } } : r)) };
  assert.deepEqual(awaitingReplies([rec2]), []);
});
test('a person already told stays in the saved check even after a reply excuses their days', () => {
  const { sm, run } = sampleRun();
  const res = run();
  const hans = rowOf(res, 'Hans Müller');
  const told = { [hans.person.id]: { notified: true, notifiedAt: '2026-11-26', missing: [...hans.missing] } };
  const withLeave = { ...hans, missing: [], expected: [] };
  const rec = makeRecord({ checkDate: '2026-11-26', from: sm.from, to: sm.to, result: { rows: [withLeave] }, state: told });
  assert.deepEqual(rec.results.map((r) => [r.name, r.missing.length, r.notified]), [['Hans Müller', 3, true]]);
  const tom = rowOf(res, 'Tom Klein');
  assert.equal(suggestWorkDays({ ...tom, person: { ...tom.person, keepFullWeek: true } }, res.days), null); // "not a part-timer" is remembered
});
test('the default period stops at the end of the export, and the file name gives the export range', () => {
  assert.deepEqual(exportRangeFromName('Worklog_Group_Worklog_UES_01_10_2026_31_10_2026.xlsx'), { from: '2026-10-01', to: '2026-10-31' });
  assert.equal(exportRangeFromName('worklog.xlsx'), null);
  assert.deepEqual(defaultPeriod({ min: '2026-10-01', max: '2026-10-31' }, '2026-11-25', false), { from: '2026-10-01', to: '2026-10-31' });
  assert.deepEqual(defaultPeriod({ min: '2026-11-02', max: '2026-11-25' }, '2026-11-26', false), { from: '2026-11-02', to: '2026-11-25' });
  assert.deepEqual(defaultPeriod({ min: '2026-11-02', max: '2026-11-30' }, '2026-11-26', false), { from: '2026-11-02', to: '2026-11-25' });
});
test('Teams link carries the e-mail and the text', () => {
  const link = teamsLink('anna.schmidt@example.com', 'Hi Anna,\n\nYour logs are missing on 05.11.2026.');
  assert.ok(link.startsWith('https://teams.microsoft.com/l/chat/0/0?users=anna.schmidt%40example.com&message='));
  assert.ok(link.includes('Hi%20Anna'));
});

// ───────────── holidays, months without a PDF ─────────────
test('public holidays and company days are skipped; people without a calendar keep them', () => {
  const logs = new Map();
  const tbPerson = newPerson('Anna Schmidt');
  const otherPerson = newPerson('Sam Rivera');
  const tb = buildLeaveIndex([{ month: 12, year: 2026, people: [{ name: 'Schmidt, Anna', entries: [] }] }]);
  const res = computeCheck({ logs, tb, roster: [tbPerson, otherPerson], settings: { ...settings, tbOffDays: '2026-12-24 Christmas Eve', otherOffDays: '2026-12-28 Local day' }, from: '2026-12-23', to: '2026-12-28' });
  const a = rowOf(res, 'Anna Schmidt'), s = rowOf(res, 'Sam Rivera');
  assert.deepEqual(a.missing, ['2026-12-23', '2026-12-28']); // 24 company day, 25 and 26 Christmas (26 is a Saturday)
  assert.equal(a.cells['2026-12-25'].note, '1. Weihnachtstag');
  assert.deepEqual(s.missing, ['2026-12-23', '2026-12-24', '2026-12-25']); // no German calendar and no Timebutler company day; their own list excuses the 28th
  const withState = computeCheck({ logs, tb, roster: [{ ...otherPerson, state: 'HH' }], settings, from: '2026-12-23', to: '2026-12-28' });
  assert.equal(withState.rows[0].cells['2026-12-25'].status, 'holiday');
});
test('a month with no Timebutler PDF is reported as unverified, not excused', () => {
  const tb = buildLeaveIndex([{ month: 11, year: 2026, people: [{ name: 'Schmidt, Anna', entries: [] }] }]);
  const res = computeCheck({ logs: new Map(), tb, roster: [newPerson('Anna Schmidt')], settings, from: '2026-10-29', to: '2026-11-03' });
  const a = res.rows[0];
  assert.deepEqual(a.missing, ['2026-10-29', '2026-10-30', '2026-11-02', '2026-11-03']);
  assert.deepEqual(a.unverified, ['2026-10-29', '2026-10-30']); // October is not covered by an uploaded PDF
});
test('excluded people are skipped but still count as matched in Timebutler', () => {
  const tb = buildLeaveIndex([{ month: 11, year: 2026, people: [{ name: 'Schmidt, Anna', entries: [] }, { name: 'Nobody, Nora', entries: [] }] }]);
  const res = computeCheck({ logs: new Map(), tb, roster: [newPerson('Anna Schmidt', { include: false })], settings, from: '2026-11-02', to: '2026-11-03' });
  assert.equal(res.rows.length, 0);
  assert.deepEqual(res.unmatchedTb, ['Nobody, Nora']);
});
test('a person who joined later is not blamed for earlier days', () => {
  const res = computeCheck({ logs: new Map(), tb: null, roster: [newPerson('Sam Rivera', { startDate: '2026-11-04' })], settings, from: '2026-11-02', to: '2026-11-05' });
  assert.deepEqual(res.rows[0].missing, ['2026-11-04', '2026-11-05']);
});
test('the long style always lists dates; fmtDate formats', () => {
  const { run } = sampleRun();
  const hans = rowOf(run(), 'Hans Müller');
  assert.deepEqual(summarize(hans, { summaryStyle: 'dates' }).dates.length, 3);
  assert.equal(fmtDate('2026-11-23', 'EEE dd.MM.yyyy'), 'Mon 23.11.2026');
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(dow('2026-11-25'), 3);
});
