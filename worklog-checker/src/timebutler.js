/*
 * Reads the Timebutler "Calendar view" when it has been printed to PDF.
 *
 * It works on text items with positions, so it does not care which PDF library produced them:
 *   { s: 'V*', x: 135.5, y: 232.5, w: 8 }     (y grows downwards)
 *
 * How the page is laid out (found by studying the October 2026 print):
 *  - every person has a block that starts with a row of the day numbers 1..31,
 *  - the person's name (surname first, wrapped over 1-3 lines) sits at the left of the block,
 *  - leave codes (V, V*, A, HO, ...) sit below the numbers, in the same column as their day,
 *  - a second line of codes inside a block is used for entries that share a day with another one.
 * So: find the number rows, cut the page into blocks between them, read the name, and give each
 * code the day whose number is nearest to it horizontally.
 */

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  januar: 1, februar: 2, 'märz': 3, maerz: 3, mai: 5, juni: 6, juli: 7, oktober: 10, dezember: 12,
};

/**
 * What each code in the Timebutler legend means, and whether it excuses a day with no log.
 * `excuses: true`  → the person is not working, so no reminder.
 * `excuses: false` → the person works, so a log is still expected.
 */
export const CODES = {
  V: { label: 'Vacation', excuses: true },
  'V?': { label: 'Vacation, submitted', excuses: true, pending: true },
  Vp: { label: 'Vacation, in process', excuses: true, pending: true },
  'V*': { label: 'Special leave', excuses: true },
  X: { label: 'Absence (details hidden)', excuses: true },
  A: { label: 'Absence', excuses: true },
  I: { label: 'Sickness', excuses: true },
  'I+': { label: 'Sickness, medical certificate', excuses: true },
  Ci: { label: 'Child ill', excuses: true },
  'Ci+': { label: 'Child ill, medical certificate', excuses: true },
  UL: { label: 'Unpaid leave', excuses: true },
  PL: { label: 'Parental leave', excuses: true },
  B: { label: 'Vocational school', excuses: true },
  BT: { label: 'Business trip', excuses: false },
  HO: { label: 'Home office', excuses: false },
  HQ: { label: 'Headquarters Hamburg', excuses: false },
  JO: { label: 'Jork office', excuses: false },
  NV: { label: 'Naestved office', excuses: false },
  BO: { label: 'Bremen office', excuses: false },
  PC: { label: 'Port captain', excuses: false },
  VV: { label: 'Vessel visit', excuses: false },
  Tr: { label: 'Training', excuses: false },
  E: { label: 'Exhibition / event', excuses: false },
  Wd: { label: 'Weekend duty', excuses: false },
};
const KNOWN = Object.keys(CODES).sort((a, b) => b.length - a.length);

/** Splits "V*", "HO", "VV" or a merged run like "VVA" into codes with their rough centre positions. */
function tokenize(item) {
  const t = item.s.replace(/\s+/g, '');
  const toks = [];
  let i = 0;
  while (i < t.length) {
    const k = KNOWN.find((c) => t.startsWith(c, i));
    if (!k) return null;
    toks.push({ code: k, start: i, len: k.length });
    i += k.length;
  }
  const total = t.length;
  return toks.map((tk) => ({ code: tk.code, cx: item.x + (item.w * (tk.start + tk.len / 2)) / total, cxs: [0, 1].map((n) => item.x + (item.w * (tk.start + (n + 0.5) * (tk.len / 2))) / total) }));
}

const centre = (it) => it.x + it.w / 2;
const isNum = (it) => /^\d{1,2}$/.test(it.s);

function monthOf(items) {
  for (const it of items) {
    const m = it.s.trim().match(/^([A-Za-zäÄ]+)\s+(\d{4})$/);
    if (m && MONTHS[m[1].toLowerCase()]) return { month: MONTHS[m[1].toLowerCase()], year: +m[2] };
  }
  return null;
}

/** Cluster values that are within `tol` of each other (sorted ascending). */
function clusterY(ys, tol) {
  const out = [];
  for (const y of [...ys].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && y - last.max <= tol) { last.max = y; last.ys.push(y); } else out.push({ min: y, max: y, ys: [y] });
  }
  return out.map((c) => c.ys.reduce((a, b) => a + b, 0) / c.ys.length);
}

/**
 * @returns {{month:number|null, year:number|null, daysInMonth:number, people:Array, warnings:string[], anchors:Object}}
 * people[i] = { name, entries:[{ day, code, line }] }  (line 0 = first line of codes in the block, 1 = second)
 */
export function parseTimebutlerItems(rawItems) {
  const warnings = [];
  const items = rawItems.map((i) => ({ s: String(i.s).trim(), x: i.x, y: i.y, w: i.w || 0 })).filter((i) => i.s);
  const my = monthOf(items);
  if (!my) warnings.push('Could not find the month ("October 2026") on the page.');
  const daysInMonth = my ? new Date(Date.UTC(my.year, my.month, 0)).getUTCDate() : 31;

  // rows of day numbers 1..31
  const nums = items.filter((i) => isNum(i) && +i.s >= 1 && +i.s <= daysInMonth);
  const rowsByY = new Map();
  for (const n of nums) {
    const key = Math.round(n.y * 2) / 2;
    (rowsByY.get(key) || rowsByY.set(key, []).get(key)).push(n);
  }
  const numberRows = [...rowsByY.entries()].filter(([, l]) => l.length >= Math.max(20, daysInMonth - 8)).map(([y]) => y).sort((a, b) => a - b);
  if (!numberRows.length) {
    warnings.push('Found no rows of day numbers, so this does not look like the Timebutler calendar view.');
    return { month: my && my.month, year: my && my.year, daysInMonth, people: [], warnings, anchors: {} };
  }

  // x position of every day (median over all number rows)
  const perDay = new Map();
  for (const y of numberRows) for (const n of rowsByY.get(y)) (perDay.get(+n.s) || perDay.set(+n.s, []).get(+n.s)).push(centre(n));
  const anchors = {};
  for (let d = 1; d <= daysInMonth; d++) {
    const l = (perDay.get(d) || []).sort((a, b) => a - b);
    if (l.length) anchors[d] = l[Math.floor(l.length / 2)];
    else warnings.push(`No position found for day ${d}.`);
  }
  const ds = Object.keys(anchors).map(Number).sort((a, b) => a - b);
  const pitch = Math.min(...ds.slice(1).map((d, i) => anchors[d] - anchors[ds[i]]).filter((v) => v > 0));
  const tol = Math.max(5, pitch * 0.8);
  const nearestDay = (cx) => {
    let best = null, bd = Infinity;
    for (const d of ds) { const dist = Math.abs(anchors[d] - cx); if (dist < bd) { bd = dist; best = d; } }
    return bd <= tol ? best : null;
  };

  const legend = items.find((i) => i.s === 'Legend');
  const bottom = legend ? legend.y : numberRows[numberRows.length - 1] + 80;
  const nameRight = anchors[ds[0]] - 10;
  const people = [];
  numberRows.forEach((y0, k) => {
    const y1 = k + 1 < numberRows.length ? numberRows[k + 1] : bottom;
    const inBlock = items.filter((i) => i.y >= y0 - 0.25 && i.y < y1 - 0.25 && !(isNum(i) && Math.round(i.y * 2) / 2 === y0));

    // name: everything left of the first day column, line by line
    const nameItems = inBlock.filter((i) => i.x + i.w < nameRight);
    const lines = clusterY(nameItems.map((i) => i.y), 2.5);
    const text = lines.map((ly) => nameItems.filter((i) => Math.abs(i.y - ly) <= 2.5).sort((a, b) => a.x - b.x).map((i) => i.s).join(' '));
    let name = '';
    for (const t of text) name += name && !name.endsWith('-') ? ` ${t}` : t;
    name = name.replace(/\s+/g, ' ').trim();
    if (!name) { warnings.push(`A block at y=${y0} has no name.`); return; }

    // codes: right of the name column, below the number row
    const codeItems = inBlock.filter((i) => i.x + i.w >= nameRight && !isNum(i) && i.y > y0);
    const codeLines = clusterY(codeItems.map((i) => i.y), 2);
    const entries = [];
    for (const it of codeItems) {
      const line = codeLines.findIndex((ly) => Math.abs(it.y - ly) <= 2);
      const toks = tokenize(it);
      if (!toks) {
        const day = nearestDay(centre(it));
        warnings.push(`${name}: unknown code "${it.s}"${day ? ` on day ${day}` : ''}.`);
        if (day) entries.push({ day, code: it.s, line });
        continue;
      }
      for (const tk of toks) {
        // "VV" is the vessel visit code, but two V cells side by side print as "VV" too: tell them apart by position
        if (tk.code.length === 2 && tk.code[0] === tk.code[1] && CODES[tk.code] && nearestDay(tk.cxs[0]) !== nearestDay(tk.cxs[1]) && nearestDay(tk.cxs[0]) && nearestDay(tk.cxs[1])) {
          entries.push({ day: nearestDay(tk.cxs[0]), code: tk.code[0], line }, { day: nearestDay(tk.cxs[1]), code: tk.code[1], line });
          continue;
        }
        const day = nearestDay(tk.cx);
        if (day) entries.push({ day, code: tk.code, line });
        else warnings.push(`${name}: code "${tk.code}" is not under any day.`);
      }
    }
    entries.sort((a, b) => a.day - b.day || a.line - b.line);
    people.push({ name, entries });
  });

  const names = new Set();
  for (const p of people) { if (names.has(p.name)) warnings.push(`Name "${p.name}" appears twice.`); names.add(p.name); }
  return { month: my && my.month, year: my && my.year, daysInMonth, people, warnings, anchors };
}

/**
 * Which days of the month a person is off, given the code rules.
 * Returns Map<day, { half: boolean, codes: string[], pending: boolean }>.
 * A second-line entry on its own is read as a half day; a first-line entry as a whole day.
 */
export function leaveDays(person, rules = {}) {
  const excuses = (code) => (rules[code] !== undefined ? rules[code] : CODES[code] ? CODES[code].excuses : false);
  const byDay = new Map();
  for (const e of person.entries) {
    if (!excuses(e.code)) continue;
    let d = byDay.get(e.day);
    if (!d) { d = { lines: new Set(), codes: [], pending: false }; byDay.set(e.day, d); }
    d.lines.add(e.line);
    d.codes.push(e.code);
    if (CODES[e.code] && CODES[e.code].pending) d.pending = true;
  }
  const out = new Map();
  for (const [day, d] of byDay) out.set(day, { half: !d.lines.has(0) && !(d.lines.has(1) && d.lines.size > 1), codes: d.codes, pending: d.pending });
  return out;
}
