/*
 * The check itself: who is missing logs on which days, the messages to send,
 * and what happens when someone replies. Pure functions, no DOM.
 *
 * A day needs a log when it is a working day for that person and nothing excuses it:
 *   weekend / not one of their working days  → not expected
 *   company day off, public holiday, holiday typed in for them → not expected
 *   leave typed in, or a reply "I was on leave" saved earlier   → not expected
 *   a whole-day leave code in the Timebutler PDF                → not expected
 *   half-day leave, business trip, home office, training …      → still expected
 * Only days with no hours count as missing.
 */
import { addDays, dow, eachDay, fmtDate, findByName, firstNameOf, holidayOn, iso, joinList, nameKey, parseDateValue } from './logic.js';
import { leaveDays } from './timebutler.js';

export const DEFAULT_SETTINGS = {
  defaultState: 'HH', // Bundesland used for people who are in Timebutler; '' = national holidays only
  usePublicHolidays: true,
  tbOffDays: '', // days off for people in Timebutler (company days); one per line: "2026-12-24 Christmas Eve"
  otherOffDays: '', // days off for people with no Timebutler entry (their own office holidays)
  dismissedSuspects: [], // "group:date" the user said is NOT a holiday
  codeRules: {}, // Timebutler code → true (excuses the day) / false; overrides the built-in table
  suspectShare: 0.6, // this share of a group missing on one day looks like a holiday …
  suspectMin: 4, // … if at least this many people were expected
  minHours: 0,
  includeToday: false,
  dateFormat: 'dd.MM.yyyy',
  summaryStyle: 'auto', // 'auto' = "from … onwards" for a trailing run, 'dates' = always list the dates
  trailMin: 2,
  tplMessage: 'Hi {firstName},\n\n{summary}\n{reminder}\n\nCould you please update them in COEMS? Thank you!',
  tplDates: 'Your logs are missing on {dates}.',
  tplOnwards: 'Your logs are missing from {from} onwards.',
  tplBoth: 'Your logs are missing on {dates}, and from {from} onwards.',
  tplReminder: '(This is a reminder – I flagged it on {lastNotified} as well.)',
};

export const FULL_WEEK = [1, 2, 3, 4, 5];
let counter = 0;
export const newId = () => `p_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** A person on the list. `leave` holds days typed in or taken from a reply: { date, kind: 'leave'|'holiday', note, from: 'manual'|'reply' }. */
export function newPerson(name, extra = {}) {
  return { id: newId(), name, include: true, firstName: '', email: '', tbName: '', state: '', workDays: [...FULL_WEEK], startDate: '', endDate: '', leave: [], notes: '', ...extra };
}

/** Adds everyone from the COEMS export who is not on the list yet. Returns { roster, added }. */
export function syncRoster(roster, logs) {
  const known = new Map(roster.map((p) => [nameKey(p.name), p]));
  const out = [...roster];
  const added = [];
  for (const e of logs.values()) {
    if (findByName(known, e.name)) continue;
    const p = newPerson(e.name);
    out.push(p); added.push(p); known.set(nameKey(p.name), p);
  }
  return { roster: out, added };
}

// ───────────────────────── leave from the Timebutler PDFs ─────────────────────────
/**
 * @param pdfs  results of readTimebutlerPdf: [{ month, year, people:[{name, entries}] }]
 * @returns { index: Map<nameKey,{name, days:Map<date,{half,codes,pending}>}>, months: Set<'YYYY-MM'> }
 * Everyone listed in a PDF is in the index, even with no leave (that is how we know they are in Timebutler).
 */
export function buildLeaveIndex(pdfs, codeRules = {}) {
  const index = new Map();
  const months = new Set();
  for (const pdf of pdfs) {
    if (!pdf || !pdf.month) continue;
    months.add(`${pdf.year}-${String(pdf.month).padStart(2, '0')}`);
    for (const p of pdf.people) {
      const key = nameKey(p.name);
      let e = index.get(key);
      if (!e) { e = { name: p.name, days: new Map() }; index.set(key, e); }
      for (const [day, info] of leaveDays(p, codeRules)) {
        const d = iso(pdf.year, pdf.month, day);
        if (!e.days.has(d)) e.days.set(d, { half: info.half, codes: info.codes, pending: info.pending });
      }
    }
  }
  return { index, months };
}

export function parseOffDays(text) {
  const out = new Map();
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = line.trim().match(/^(\S+)\s*(.*)$/);
    if (!m) continue;
    const d = parseDateValue(m[1]);
    if (d) out.set(d, m[2] || 'Day off');
  }
  return out;
}

// ───────────────────────── the check ─────────────────────────
const validWorkDays = (p) => (Array.isArray(p.workDays) && p.workDays.length && p.workDays.every((n) => n >= 1 && n <= 5) ? p.workDays : FULL_WEEK);

/**
 * Day status per person: ok | missing | leave | holiday | weekend | off | before | after
 * @returns { days, rows, suspects, unmatchedTb }
 */
export function computeCheck({ logs, tb, roster, settings, from, to }) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const days = eachDay(from, to);
  const tbOff = parseOffDays(s.tbOffDays);
  const other = parseOffDays(s.otherOffDays);
  const threshold = Math.max(Number(s.minHours) || 0, 1e-6);
  const rows = [];
  const matchedTb = new Set();

  for (const p of roster) {
    const tbEntry = tb ? findByName(tb.index, p.tbName || p.name) : null;
    if (tbEntry) matchedTb.add(nameKey(tbEntry.name));
    if (!p.include) continue;
    const source = tbEntry ? 'timebutler' : 'none';
    const state = p.state || (source === 'timebutler' ? s.defaultState : '');
    const hasCalendar = s.usePublicHolidays && (!!p.state || source === 'timebutler');
    const work = validWorkDays(p);
    const logEntry = findByName(logs, p.name);
    const logDays = logEntry ? logEntry.days : new Map();
    const typed = new Map((p.leave || []).map((l) => [l.date, l]));
    const cells = {}, expected = [], missing = [], unverified = [], halfDays = [];
    let hoursTotal = 0;

    for (const d of days) {
      const hrs = logDays.get(d) || 0;
      hoursTotal += hrs;
      let status, note = '', via = '';
      const tbDay = tbEntry ? tbEntry.days.get(d) : null;
      const typedDay = typed.get(d);
      if (p.startDate && d < p.startDate) status = 'before';
      else if (p.endDate && d > p.endDate) status = 'after';
      else if (dow(d) === 0 || dow(d) === 6) status = 'weekend';
      else if (!work.includes(dow(d))) status = 'off';
      else if (source === 'timebutler' && tbOff.has(d)) { status = 'holiday'; note = tbOff.get(d); via = 'group'; }
      else if (source === 'none' && other.has(d)) { status = 'holiday'; note = other.get(d); via = 'group'; }
      else if (hasCalendar && holidayOn(d, state)) { status = 'holiday'; note = holidayOn(d, state); via = 'calendar'; }
      else if (typedDay) { status = typedDay.kind === 'holiday' ? 'holiday' : 'leave'; note = typedDay.note || ''; via = typedDay.from || 'manual'; }
      else if (tbDay && !tbDay.half) { status = 'leave'; note = tbDay.codes.join(', '); via = 'timebutler'; }
      else {
        status = hrs >= threshold ? 'ok' : 'missing';
        if (tbDay && tbDay.half) { note = `half day ${tbDay.codes.join(', ')}`; halfDays.push(d); }
        expected.push(d);
        if (status === 'missing') {
          missing.push(d);
          // no leave information for this day: nobody to ask but the person, or the PDF for that month is missing
          if (source === 'none' || (tb && !tb.months.has(d.slice(0, 7)))) unverified.push(d);
        }
      }
      cells[d] = { status, hours: hrs, note, via, pending: !!(tbDay && tbDay.pending) };
    }
    rows.push({ person: p, source, state, cells, expected, missing, unverified, halfDays, hoursTotal, noData: !logEntry, suggestWorkDays: null });
  }

  const dismissed = new Set(s.dismissedSuspects || []);
  const suspects = [];
  for (const group of ['timebutler', 'none']) {
    const g = rows.filter((r) => r.source === group);
    for (const d of days) {
      if (dow(d) === 0 || dow(d) === 6 || dismissed.has(`${group}:${d}`)) continue;
      const exp = g.filter((r) => r.cells[d].status === 'ok' || r.cells[d].status === 'missing');
      const miss = exp.filter((r) => r.cells[d].status === 'missing');
      if (exp.length >= s.suspectMin && miss.length / exp.length >= s.suspectShare) {
        suspects.push({ date: d, group, missing: miss.length, expected: exp.length, names: miss.map((r) => r.person.name) });
      }
    }
  }
  // a day that looks like a holiday for the whole group says nothing about one person's working days
  for (const r of rows) {
    const ignore = new Set(suspects.filter((x) => x.group === r.source).map((x) => x.date));
    r.suggestWorkDays = suggestWorkDays(r, days, ignore);
  }
  const unmatchedTb = tb ? [...tb.index.values()].filter((e) => !matchedTb.has(nameKey(e.name))).map((e) => e.name) : [];
  return { days, rows, suspects, unmatchedTb };
}

/**
 * A part-timer shows up as a weekday that is nearly always empty. Suggests the weekdays to keep, with the evidence:
 * { workDays: [1,2,3], off: [{ weekday: 4, missing: 5, total: 5 }, …] }, or null.
 * Only for people still on a full week, with at least 3 of that weekday in the period (days in `ignore` do not count).
 * It is only a suggestion: someone who skips Fridays looks the same as a part-timer.
 */
export function suggestWorkDays(row, days, ignore = new Set()) {
  if (validWorkDays(row.person).length !== 5 || row.person.keepFullWeek) return null; // keepFullWeek: "not a part-timer", asked once
  const stat = {};
  for (const w of FULL_WEEK) {
    const exp = days.filter((d) => dow(d) === w && !ignore.has(d) && (row.cells[d].status === 'ok' || row.cells[d].status === 'missing'));
    stat[w] = { weekday: w, total: exp.length, missing: exp.filter((d) => row.cells[d].status === 'missing').length };
  }
  const enough = FULL_WEEK.filter((w) => stat[w].total >= 3);
  const off = enough.filter((w) => stat[w].missing / stat[w].total >= 0.8);
  const works = enough.filter((w) => stat[w].missing / stat[w].total < 0.5);
  if (!off.length || works.length < 2) return null;
  return { workDays: FULL_WEEK.filter((w) => !off.includes(w)), off: off.map((w) => stat[w]) };
}

// ───────────────────────── messages ─────────────────────────
/** Consecutive missing days, counting only days a log was expected (weekends, holidays and leave in between do not break a run). */
export function groupRuns(expected, missing) {
  const set = new Set(missing);
  const runs = [];
  let cur = null;
  for (const d of expected) {
    if (set.has(d)) { if (!cur) { cur = []; runs.push(cur); } cur.push(d); } else cur = null;
  }
  return runs;
}
/** { onwardsFrom, dates } – `onwardsFrom` is set when the run of missing days reaches the last expected day. */
export function summarize(row, { summaryStyle = 'auto', trailMin = 2 } = {}) {
  const runs = groupRuns(row.expected, row.missing);
  let onwardsFrom = null;
  let dates = row.missing.slice();
  if (summaryStyle === 'auto' && runs.length) {
    const last = runs[runs.length - 1];
    if (last[last.length - 1] === row.expected[row.expected.length - 1] && last.length >= Math.max(1, trailMin)) {
      onwardsFrom = last[0];
      dates = row.missing.filter((d) => d < onwardsFrom);
    }
  }
  return { onwardsFrom, dates };
}
const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

/** The message for one person; `reminderOf` is the date they were last told about days that are still missing. */
export function buildMessage(row, settings, reminderOf = null) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const f = (d) => fmtDate(d, s.dateFormat);
  const sum = summarize(row, s);
  let summary;
  if (sum.onwardsFrom && sum.dates.length) summary = fill(s.tplBoth, { dates: joinList(sum.dates.map(f)), from: f(sum.onwardsFrom) });
  else if (sum.onwardsFrom) summary = fill(s.tplOnwards, { from: f(sum.onwardsFrom) });
  else summary = fill(s.tplDates, { dates: joinList(sum.dates.map(f)) });
  const reminder = reminderOf ? fill(s.tplReminder, { lastNotified: f(reminderOf) }) : '';
  return fill(s.tplMessage, { name: row.person.name, firstName: firstNameOf(row.person), summary, reminder })
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** Labels for the table: "05.11.2026", "23.11.2026 → onwards". */
export function missingLabels(row, settings) {
  const s = { ...DEFAULT_SETTINGS, ...settings };
  const f = (d) => fmtDate(d, s.dateFormat);
  const sum = summarize(row, s);
  const out = sum.dates.map((d) => ({ text: f(d), date: d }));
  if (sum.onwardsFrom) out.push({ text: `${f(sum.onwardsFrom)} → onwards`, date: sum.onwardsFrom, onwards: true });
  return out;
}
/** Teams chat link with the message filled in (needs the person's work e-mail). */
export const teamsLink = (email, text) => `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}&message=${encodeURIComponent(text)}`;

// ───────────────────────── history, replies, reminders ─────────────────────────
export const REPLIES = [
  { id: 'leave', label: 'On leave', savesDays: 'leave' },
  { id: 'holiday', label: 'Holiday', savesDays: 'holiday' },
  { id: 'will-update', label: 'Will update' },
  { id: 'no-reply', label: 'No reply yet' },
];

/**
 * Saves one check. `state[personId]` = { notified, notifiedAt, missing, reply }.
 * Lists people with missing days, plus anyone already told (their days may have just been excused by a reply).
 */
export function makeRecord({ checkDate, from, to, result, state = {}, now = new Date().toISOString(), id }) {
  return {
    id: id || `h_${now.replace(/\D/g, '')}_${Math.random().toString(36).slice(2, 5)}`,
    savedAt: now, checkDate, from, to,
    checked: result.rows.length,
    results: result.rows.filter((r) => r.missing.length || (state[r.person.id] || {}).notified).map((r) => {
      const st = state[r.person.id] || {};
      const missing = st.notified && st.missing ? [...st.missing] : [...r.missing]; // what they were told, not what is left after their reply
      return { personId: r.person.id, name: r.person.name, missing, notified: !!st.notified, notifiedAt: st.notified ? st.notifiedAt || checkDate : null, reply: st.reply || null };
    }),
  };
}
const byNewest = (history) => [...history].sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));

/** The last saved check that told this person about days that are still missing. Returns the date or null. */
export function reminderDate(history, person, currentMissing) {
  const key = nameKey(person.name);
  for (const rec of byNewest(history)) {
    const r = (rec.results || []).find((x) => (x.personId === person.id || nameKey(x.name) === key) && x.notified);
    if (r && (r.missing || []).some((d) => currentMissing.includes(d))) return r.notifiedAt || rec.checkDate;
  }
  return null;
}
/** Who was told in the most recent check and has not answered with leave/holiday yet. */
export function awaitingReplies(history) {
  const last = byNewest(history)[0];
  if (!last) return [];
  return (last.results || []).filter((r) => r.notified && (!r.reply || r.reply.status === 'will-update' || r.reply.status === 'no-reply'))
    .map((r) => ({ personId: r.personId, name: r.name, notifiedAt: r.notifiedAt, missing: r.missing, reply: r.reply }));
}

/**
 * Applies a reply to the person: "on leave" / "holiday" save those days so they are not flagged again.
 * `reply` = { status, dates, note, at }. Returns a new person.
 */
export function applyReply(person, reply) {
  const def = REPLIES.find((r) => r.id === reply.status);
  if (!def || !def.savesDays) return person;
  const have = new Map((person.leave || []).map((l) => [l.date, l]));
  for (const d of reply.dates || []) have.set(d, { date: d, kind: def.savesDays, note: reply.note || '', from: 'reply' });
  return { ...person, leave: [...have.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}
export function addLeave(person, dates, kind = 'leave', note = '') {
  return applyReply(person, { status: kind === 'holiday' ? 'holiday' : 'leave', dates, note });
}
export function removeLeave(person, date) {
  return { ...person, leave: (person.leave || []).filter((l) => l.date !== date) };
}

/** From the export's first day to yesterday, but never past the export's last day (nothing is known after it). */
export function defaultPeriod(logRange, today, includeToday) {
  let to = includeToday ? today : addDays(today, -1);
  if (logRange && logRange.max && logRange.max < to) to = logRange.max;
  let from = logRange && logRange.min ? logRange.min : `${to.slice(0, 8)}01`;
  if (from > to) from = to;
  return { from, to };
}
