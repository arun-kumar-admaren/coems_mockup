/*
 * Worklog Checker – utilities (no DOM, no libraries): dates, German public holidays,
 * reading values, CSV, table/column detection, name matching, reading the COEMS export.
 * Dates are ISO strings 'YYYY-MM-DD' everywhere and all date maths is done in UTC,
 * so daylight-saving changes can never shift a day.
 */

// ───────────────────────── dates ─────────────────────────
const pad = (n) => String(n).padStart(2, '0');
export const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const toISO = (dt) => dt.toISOString().slice(0, 10);
export function isValidISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
export function addDays(s, n) {
  const dt = parseISO(s);
  dt.setUTCDate(dt.getUTCDate() + n);
  return toISO(dt);
}
export const dow = (s) => parseISO(s).getUTCDay(); // 0 = Sunday
export function eachDay(from, to) {
  const out = [];
  for (let d = from; d <= to && out.length < 800; d = addDays(d, 1)) out.push(d);
  return out;
}
export const localISO = (d = new Date()) => iso(d.getFullYear(), d.getMonth() + 1, d.getDate());

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DATE_FORMATS = [
  { id: 'dd.MM.yyyy', label: '25.11.2026' },
  { id: 'EEE dd.MM.yyyy', label: 'Wed 25.11.2026' },
  { id: 'dd MMM yyyy', label: '25 Nov 2026' },
];
export function fmtDate(s, fmt = 'dd.MM.yyyy') {
  const [y, m, d] = s.split('-').map(Number);
  if (fmt === 'EEE dd.MM.yyyy') return `${WD[dow(s)]} ${pad(d)}.${pad(m)}.${y}`;
  if (fmt === 'dd MMM yyyy') return `${pad(d)} ${MON[m - 1]} ${y}`;
  return `${pad(d)}.${pad(m)}.${y}`;
}
export const weekdayName = (s) => WD[dow(s)];
export function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
/** The next Tuesday or Thursday on or after `from`. */
export function nextCheckDay(from = localISO()) {
  for (let i = 0; i < 7; i++) {
    const d = addDays(from, i);
    if (dow(d) === 2 || dow(d) === 4) return d;
  }
  return from;
}

// ───────────────────────── German public holidays ─────────────────────────
export const STATES = {
  BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen',
  HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen',
  NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen',
  ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen',
};

/** Easter Sunday (Meeus/Jones/Butcher). */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(y, month, day);
}

const holidayCache = new Map();
/** Map of ISO date → holiday name for one year. `state` is a Bundesland code, or '' for national days only. */
export function publicHolidays(year, state = '') {
  const key = `${year}|${state}`;
  if (holidayCache.has(key)) return holidayCache.get(key);
  const E = easter(year);
  const h = new Map();
  const add = (d, name) => h.set(d, name);
  add(iso(year, 1, 1), 'Neujahr');
  add(addDays(E, -2), 'Karfreitag');
  add(addDays(E, 1), 'Ostermontag');
  add(iso(year, 5, 1), 'Tag der Arbeit');
  add(addDays(E, 39), 'Christi Himmelfahrt');
  add(addDays(E, 50), 'Pfingstmontag');
  add(iso(year, 10, 3), 'Tag der Deutschen Einheit');
  add(iso(year, 12, 25), '1. Weihnachtstag');
  add(iso(year, 12, 26), '2. Weihnachtstag');
  if (['BW', 'BY', 'ST'].includes(state)) add(iso(year, 1, 6), 'Heilige Drei Könige');
  if (['BE', 'MV'].includes(state)) add(iso(year, 3, 8), 'Internationaler Frauentag');
  if (['BW', 'BY', 'HE', 'NW', 'RP', 'SL'].includes(state)) add(addDays(E, 60), 'Fronleichnam');
  if (state === 'SL') add(iso(year, 8, 15), 'Mariä Himmelfahrt');
  if (state === 'TH') add(iso(year, 9, 20), 'Weltkindertag');
  if (['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH'].includes(state)) add(iso(year, 10, 31), 'Reformationstag');
  if (['BW', 'BY', 'NW', 'RP', 'SL'].includes(state)) add(iso(year, 11, 1), 'Allerheiligen');
  if (state === 'SN') {
    let d = iso(year, 11, 22); // Wednesday before 23 November
    while (dow(d) !== 3) d = addDays(d, -1);
    add(d, 'Buß- und Bettag');
  }
  holidayCache.set(key, h);
  return h;
}
export const holidayOn = (date, state) => publicHolidays(+date.slice(0, 4), state).get(date) || null;

// ───────────────────────── reading values ─────────────────────────
/** An Excel date/time/duration cell: the raw serial number plus helpers. */
export class XlDate {
  constructor(serial) { this.serial = serial; }
  get hours() { return this.serial * 24; }
  get iso() {
    const days = Math.floor(this.serial + 1e-9);
    return toISO(new Date(Date.UTC(1899, 11, 30) + days * 864e5));
  }
}
const MONTHS = { jan: 1, feb: 2, mar: 3, 'mär': 3, mrz: 3, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12 };
const fullYear = (y) => (y < 100 ? 2000 + y : y);
const checkYMD = (y, m, d) => { const s = iso(y, m, d); return isValidISO(s) ? s : null; };

/** Reads many date spellings into an ISO date, or null. Numeric dates with slashes are read day-first. */
export function parseDateValue(v) {
  if (v == null) return null;
  if (v instanceof XlDate) return v.serial >= 20000 ? v.iso : null;
  if (v instanceof Date) return isNaN(v) ? null : localISO(v);
  if (typeof v === 'number') return v >= 20000 && v < 80000 ? new XlDate(v).iso : null;
  const s = String(v).trim();
  if (!s) return null;
  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/))) return checkYMD(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?:[,\s].*)?$/))) return checkYMD(fullYear(+m[3]), +m[2], +m[1]);
  if ((m = s.match(/^(\d{1,2})\.?[\s-]+([A-Za-zÄÖÜäöü]{3,9})\.?,?[\s-]+(\d{4}|\d{2})\b/))) {
    const mo = MONTHS[m[2].toLowerCase().slice(0, 3)];
    return mo ? checkYMD(fullYear(+m[3]), mo, +m[1]) : null;
  }
  if ((m = s.match(/^([A-Za-zÄÖÜäöü]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/))) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, 3)];
    return mo ? checkYMD(+m[3], mo, +m[2]) : null;
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) return parseDateValue(Number(s));
  return null;
}

const num = (s) => Number(String(s).replace(',', '.'));
/** Reads a duration into hours: 7.5, "7,5", "7:30", "7h 30m", an Excel time, or minutes when unit === 'minutes'. */
export function parseHours(v, unit = 'hours') {
  if (v == null || v === '') return null;
  if (v instanceof XlDate) return v.hours;
  if (typeof v === 'number') return isFinite(v) ? (unit === 'minutes' ? v / 60 : v) : null;
  const s = String(v).trim().toLowerCase();
  if (!s) return null;
  let m;
  if ((m = s.match(/^(\d+):(\d{1,2})(?::\d{1,2})?$/))) return +m[1] + +m[2] / 60;
  if ((m = s.match(/^(?:(\d+(?:[.,]\d+)?)\s*(?:h|std|hrs?|hours?|stunden?))?\s*(?:(\d+(?:[.,]\d+)?)\s*(?:m|min|mins|minutes?))?$/)) && (m[1] || m[2])) {
    return (m[1] ? num(m[1]) : 0) + (m[2] ? num(m[2]) / 60 : 0);
  }
  if (/^-?\d+(?:[.,]\d+)?$/.test(s)) return unit === 'minutes' ? num(s) / 60 : num(s);
  return null;
}
export const guessUnit = (header) => (/min/i.test(header || '') && !/hour|std|stunden|hrs/i.test(header || '') ? 'minutes' : 'hours');

export function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  let delim = null;
  const hint = text.match(/^sep=(.)\r?\n/i);
  if (hint) { delim = hint[1]; text = text.slice(hint[0].length); }
  if (!delim) {
    const first = text.split(/\r?\n/, 1)[0] || '';
    const count = (c) => first.split(c).length - 1;
    delim = [';', '\t', ',', '|'].sort((a, b) => count(b) - count(a))[0];
    if (count(delim) === 0) delim = ',';
  }
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim()); cell = '';
      rows.push(row); row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}

// ───────────────────────── tables & columns ─────────────────────────
export const cellText = (c) => (c instanceof XlDate ? c.iso : c == null ? '' : String(c).trim());
const isBlankRow = (r) => !r || r.every((c) => cellText(c) === '');

/** The first row (within the top 20) that looks like column titles. */
export function detectHeaderRow(rows) {
  const limit = Math.min(rows.length, 20);
  for (let i = 0; i < limit; i++) {
    const cells = (rows[i] || []).filter((c) => cellText(c) !== '');
    if (cells.length < 2) continue;
    const headerish = cells.filter((c) =>
      c instanceof XlDate ? parseDateValue(c) !== null
        : typeof c === 'string' && (!/^[\d.,:\s/-]+$/.test(c) || parseDateValue(c) !== null)).length;
    if (headerish >= Math.ceil(cells.length * 0.6)) return i;
  }
  return 0;
}

function pick(headers, patterns, used) {
  for (const p of patterns) {
    const i = headers.findIndex((h, idx) => !used.has(idx) && p.test(h));
    if (i >= 0) { used.add(i); return i; }
  }
  return -1;
}
/** Which column holds the user, the date and the hours. Patterns are tried in order, best first. */
export function guessCoemsMap(headers) {
  const used = new Set();
  const date = pick(headers, [/^date$/i, /log.*date|date.*log|work.*date/i, /date|datum|^day$|^tag$/i], used);
  const hours = pick(headers, [/^(hours?|hrs)$/i, /^(time\s*(spent|logged)|logged\s*time|duration|effort|stunden|dauer)$/i, /hours?|hrs|duration|time\s*(spent|logged)|logged\s*time|effort|stunden|dauer|worked|minutes|mins/i], used);
  const user = pick(headers, [
    /^(user|username|user name|employee|resource|person|member|mitarbeiter|nutzer|benutzer)$/i,
    /logged by|created by|author/i,
    /user|employee|resource|person|member|mitarbeiter|nutzer/i,
    /^name$/i,
  ], used);
  return { user, date, hours };
}

// ───────────────────────── names ─────────────────────────
const fold = (s) => s.normalize('NFC').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
function nameTokens(name) {
  let s = String(name || '').trim();
  if (s.includes(',')) { const [a, ...b] = s.split(','); s = `${b.join(' ')} ${a}`; } // "Müller, Hans" → "Hans Müller"
  return fold(s).replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(Boolean);
}
/** Same for "Hans Müller", "Müller, Hans" and "Hans Mueller". */
export const nameKey = (n) => nameTokens(n).sort().join(' ');
/** First + last word only, so a middle name does not break a match. */
export function pairKey(n) {
  const t = nameTokens(n);
  return t.length < 2 ? t.join(' ') : [t[0], t[t.length - 1]].sort().join(' ');
}
/** Words in order with no spaces: "Jana O K" and "Ok, Jana" both give "janaok". */
const compactKey = (n) => nameTokens(n).join('').replace(/-/g, '');
/** First word plus the parts of a hyphenated last word: "Mia Sophie Brandt-Kruse" → mia + {brandt, kruse}. */
function firstAndLastParts(n) {
  const t = nameTokens(n);
  if (t.length < 2) return null;
  return { first: t[0], last: new Set(t[t.length - 1].split('-')) };
}
/** Finds `name` in a Map<nameKey, {name,…}>: exact, then first+last word, then initials run together, then hyphenated surnames. */
export function findByName(map, name) {
  if (!name) return null;
  const exact = map.get(nameKey(name));
  if (exact) return exact;
  const pk = pairKey(name);
  if (!pk) return null;
  for (const v of map.values()) if (pairKey(v.name) === pk) return v;
  const ck = compactKey(name);
  for (const v of map.values()) if (compactKey(v.name) === ck) return v;
  const a = firstAndLastParts(name);
  if (a) {
    for (const v of map.values()) {
      const b = firstAndLastParts(v.name);
      if (b && a.first === b.first && [...a.last].some((p) => b.last.has(p))) return v;
    }
  }
  return null;
}
export function firstNameOf(person) {
  if (person.firstName && person.firstName.trim()) return person.firstName.trim();
  const n = String(person.name || '').trim();
  if (n.includes(',')) return n.split(',').slice(1).join(' ').trim().split(/\s+/)[0] || n;
  return n.split(/\s+/)[0] || n;
}

// ───────────────────────── the COEMS export ─────────────────────────
/** Dates as column titles (one column per day)? */
export function detectWide(headers, userCol) {
  const others = headers.filter((_, i) => i !== userCol && cellText(headers[i]) !== '');
  const dates = others.filter((h) => parseDateValue(h) !== null).length;
  return dates >= 3 && dates >= others.length / 2;
}

function addLog(byKey, rawName, date, hours) {
  const key = nameKey(rawName);
  if (!key) return;
  let e = byKey.get(key);
  if (!e) { e = { name: rawName, days: new Map() }; byKey.set(key, e); }
  e.days.set(date, (e.days.get(date) || 0) + hours);
}
const TOTAL_ROW = /^(grand\s*)?total$/i;

/** COEMS table → { logs: Map<nameKey,{name,days:Map<date,hours>}>, min, max, used, skipped, examples, wide } */
export function extractLogs(table, map, unit = 'hours') {
  const logs = new Map();
  let min = null, max = null, used = 0, skipped = 0;
  const examples = [];
  const note = (d) => { if (!min || d < min) min = d; if (!max || d > max) max = d; };
  const wide = map.user >= 0 && detectWide(table.headers, map.user);
  if (wide) {
    const dateCols = table.headers.map((h, i) => [i, parseDateValue(h)]).filter(([i, d]) => d && i !== map.user);
    for (const r of table.rows) {
      if (isBlankRow(r)) continue;
      const name = cellText(r[map.user]);
      if (!name) { skipped++; continue; }
      if (TOTAL_ROW.test(name)) continue; // the pivot ends with a "Grand Total" row
      let any = false;
      for (const [i, d] of dateCols) {
        const h = parseHours(r[i], unit);
        if (h == null) continue;
        addLog(logs, name, d, h); note(d); any = true;
      }
      if (any) used++; else if (examples.length < 3) examples.push(r);
    }
    return { logs, min, max, used, skipped, examples, wide: true };
  }
  if (map.user < 0 || map.date < 0 || map.hours < 0) return { logs, min, max, used, skipped, examples, wide: false, incomplete: true };
  for (const r of table.rows) {
    if (isBlankRow(r)) continue;
    const name = cellText(r[map.user]);
    const d = parseDateValue(r[map.date]);
    const h = parseHours(r[map.hours], unit);
    if (!name || !d || h == null) { skipped++; if (examples.length < 3) examples.push(r); continue; }
    addLog(logs, name, d, h); note(d); used++;
  }
  return { logs, min, max, used, skipped, examples, wide: false };
}

/** COEMS names the file after the range it covers: "Worklog_Group_Worklog_UES_01_10_2026_31_10_2026.xlsx" → { from, to }. */
export function exportRangeFromName(fileName) {
  const m = String(fileName || '').match(/(\d{2})[_.-](\d{2})[_.-](\d{4})[_.-](\d{2})[_.-](\d{2})[_.-](\d{4})/);
  if (!m) return null;
  const from = checkYMD(+m[3], +m[2], +m[1]), to = checkYMD(+m[6], +m[5], +m[4]);
  return from && to && from <= to ? { from, to } : null;
}

/**
 * Reads the COEMS worklog export. Prefers the "Group Details" pivot, falls back to the entry list ("Worklog Details").
 * `sheets` = [{ name, rows }] from io.readTableFile.
 */
export function readCoems(sheets) {
  const order = sheets.map((s, i) => i).sort((a, b) => {
    const ga = /group/i.test(sheets[a].name) ? 0 : 1, gb = /group/i.test(sheets[b].name) ? 0 : 1;
    if (ga !== gb) return ga - gb;
    const filled = (s) => s.rows.filter((r) => !isBlankRow(r)).length;
    return filled(sheets[b]) - filled(sheets[a]);
  });
  let last = null;
  for (const i of order) {
    const sheet = sheets[i];
    if (!sheet.rows.length) continue;
    const headerRow = detectHeaderRow(sheet.rows);
    const headers = (sheet.rows[headerRow] || []).map(cellText);
    const table = { headers, rows: sheet.rows.slice(headerRow + 1) };
    const map = guessCoemsMap(headers);
    const unit = guessUnit(headers[map.hours]);
    const ex = extractLogs(table, map, unit);
    last = { sheetIndex: i, sheetName: sheet.name, headerRow, headers, map, unit, ...ex };
    if (ex.used > 0) return last;
  }
  return last || { sheetIndex: -1, sheetName: '', headerRow: 0, headers: [], map: { user: -1, date: -1, hours: -1 }, unit: 'hours', logs: new Map(), min: null, max: null, used: 0, skipped: 0, examples: [], wide: false, incomplete: true };
}
