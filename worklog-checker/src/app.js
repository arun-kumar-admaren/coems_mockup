/* Worklog Checker – the screen. Everything runs in this page; nothing is sent anywhere. */
import XLSX from 'xlsx/dist/xlsx.full.min.js';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import { h, toast, copyText, download } from './dom.js';
import * as store from './store.js';
import {
  STATES, DATE_FORMATS, addDays, dow, eachDay, exportRangeFromName, extractLogs, fmtDate, localISO, nextCheckDay, parseCSV, readCoems, weekdayName,
} from './logic.js';
import {
  DEFAULT_SETTINGS, REPLIES, FULL_WEEK, addLeave, applyReply, awaitingReplies, buildLeaveIndex, buildMessage, computeCheck, defaultPeriod,
  makeRecord, missingLabels, newPerson, reminderDate, removeLeave, syncRoster, teamsLink,
} from './check.js';
import { CODES } from './timebutler.js';
import { readTableFile, buildWorkbook, workbookBytes } from './io.js';
import { readTimebutlerPdf } from './pdf.js';
import { makeSample } from './sample.js';

// pdf.js reads the PDF in a background worker; its code is bundled into this page
try {
  // eslint-disable-next-line no-undef
  pdfjs.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([__PDF_WORKER_SRC__], { type: 'text/javascript' }));
} catch (e) { console.warn('PDF worker could not be prepared', e); }

// ───────────────────────── state ─────────────────────────
const S = {
  tab: 'check',
  settings: { ...DEFAULT_SETTINGS }, roster: [], history: [], // filled from the database (or the browser) before the first draw
  coems: null, // result of readCoems + fileName + sheets
  pdfs: [], // results of readTimebutlerPdf + fileName
  period: { from: '', to: '' },
  result: null,
  notes: {}, // personId → { notified, notifiedAt, missing, reply }  (this session, saved with the check)
  edits: {}, // personId → edited message text
  open: new Set(), // expanded rows
  newPeople: [], // ids added from the last COEMS export
  onlyMissing: true,
  savedId: null,
  demo: false,
  real: null,
  openHistory: new Set(),
  openLeave: new Set(),
  busy: '',
};
const today = () => localISO();
const fd = (d) => fmtDate(d, S.settings.dateFormat);
const monthLabel = (ym) => new Date(`${ym}-01T12:00:00Z`).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function persist() {
  if (S.demo) return;
  store.save(S).then((ok) => {
    if (!ok) toast(store.mode.kind === 'db' ? 'Could not save to the database. Is the app still running?' : 'Could not save in this browser. Use "Save backup" on the Settings tab.', 7000);
  });
}
function recompute() {
  if (!S.coems || !S.period.from || !S.period.to || S.period.from > S.period.to) { S.result = null; return; }
  const tb = S.pdfs.length ? buildLeaveIndex(S.pdfs, S.settings.codeRules) : null;
  S.result = computeCheck({ logs: S.coems.logs, tb, roster: S.roster, settings: S.settings, from: S.period.from, to: S.period.to });
}
function update(fn) { fn(); persist(); recompute(); render(); }
const setPerson = (id, patch) => update(() => { S.roster = S.roster.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)); });

// ───────────────────────── loading files ─────────────────────────
async function readFile(file) {
  const name = file.name.toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (name.endsWith('.pdf')) {
    const r = await readTimebutlerPdf(pdfjs, bytes);
    r.fileName = file.name;
    if (!r.month) throw new Error(`${file.name}: could not find the month. Is this the Timebutler calendar view?`);
    if (!r.people.length) throw new Error(`${file.name}: no people found. Is this the Timebutler calendar view?`);
    S.pdfs = S.pdfs.filter((p) => !(p.month === r.month && p.year === r.year)).concat(r).sort((a, b) => a.year - b.year || a.month - b.month);
    return `Timebutler ${monthLabel(`${r.year}-${String(r.month).padStart(2, '0')}`)}: ${r.people.length} people`;
  }
  if (/\.(xlsx|xlsm|xls|csv)$/.test(name)) {
    const t = readTableFile(XLSX, file.name, bytes);
    const c = readCoems(t.sheets);
    c.fileName = file.name; c.sheets = t.sheets;
    if (!c.used) throw new Error(`${file.name}: no worklogs found. Pick the user, date and hours columns below.`);
    setCoems(c);
    return `COEMS: ${c.logs.size} people`;
  }
  throw new Error(`${file.name}: I can read the COEMS export (.xlsx, .csv) and the Timebutler PDF.`);
}
async function handleFiles(files) {
  if (S.demo) exitDemo(false); // real files replace the demo
  S.busy = 'Reading…'; render();
  const said = [];
  for (const f of files) {
    try { said.push(await readFile(f)); } catch (e) { toast(e.message, 6000); console.error(e); }
  }
  S.busy = '';
  recompute(); render();
  if (said.length) toast(`Read: ${said.join(' · ')}`);
}
function setCoems(c) {
  const sync = syncRoster(S.roster, c.logs);
  S.coems = c;
  S.roster = sync.roster;
  S.newPeople = sync.added.map((p) => p.id);
  c.range = exportRangeFromName(c.fileName); // the file name says which days the export covers
  S.period = defaultPeriod({ min: c.range ? c.range.from : c.min, max: c.range ? c.range.to : c.max }, today(), S.settings.includeToday);
  S.notes = {}; S.edits = {}; S.savedId = null; S.open = new Set();
  persist();
}
function remap(map) {
  const c = S.coems;
  const rows = c.sheets[c.sheetIndex].rows;
  const table = { headers: c.headers, rows: rows.slice(c.headerRow + 1) };
  const ex = extractLogs(table, map, c.unit);
  setCoems({ ...c, map, ...ex });
  recompute(); render();
}

// ───────────────────────── demo ─────────────────────────
function startDemo() {
  if (!S.demo) S.real = { settings: S.settings, roster: S.roster, history: S.history };
  const sm = makeSample(today());
  S.demo = true; S.roster = []; S.history = []; S.settings = { ...DEFAULT_SETTINGS, ...(S.real.settings || {}) };
  const c = readCoems([{ name: 'sample.csv', rows: parseCSV(sm.coemsCsv) }]);
  c.fileName = 'sample data'; c.sheets = [{ name: 'CSV', rows: parseCSV(sm.coemsCsv) }];
  S.pdfs = sm.tbPdfs.map((p) => ({ ...p, fileName: 'sample data' }));
  setCoems(c);
  S.period = { from: sm.from, to: sm.to };
  S.tab = 'check';
  recompute(); render();
}
function exitDemo(redraw = true) {
  if (!S.demo) return;
  S.demo = false;
  Object.assign(S, S.real);
  S.real = null; S.coems = null; S.pdfs = []; S.result = null; S.notes = {}; S.edits = {}; S.newPeople = []; S.savedId = null;
  if (redraw) render();
}

// ───────────────────────── small pieces ─────────────────────────
const chip = (text, cls = '', title = '') => h('span', { class: `chip ${cls}`, title }, text);
const btn = (label, onClick, cls = '', extra = {}) => h('button', { type: 'button', class: `btn ${cls}`, onClick, ...extra }, label);
const card = (title, ...kids) => h('section', { class: 'card' }, title ? h('h2', { class: 'card-title' }, title) : null, ...kids);
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input, hint ? h('span', { class: 'hint' }, hint) : null);
const banner = (cls, ...kids) => h('div', { class: `banner ${cls}` }, ...kids);
const stateName = (code) => (code ? `${STATES[code]} (${code})` : 'none');

function messageFor(r) {
  const id = r.person.id;
  if (S.edits[id] != null) return S.edits[id];
  return buildMessage(r, S.settings, reminderDate(S.history, r.person, r.missing));
}
const sortedRows = () => [...S.result.rows].sort((a, b) => b.missing.length - a.missing.length || a.person.name.localeCompare(b.person.name));
const isNew = (p) => S.newPeople.includes(p.id);

// ───────────────────────── Check tab ─────────────────────────
function viewCheck() {
  const kids = [];
  const next = nextCheckDay(today());
  const last = [...S.history].sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''))[0];
  kids.push(h('p', { class: 'lede' },
    `Next check: ${weekdayName(next)} ${fd(next)}. `,
    last ? `Last saved check: ${weekdayName(last.checkDate)} ${fd(last.checkDate)}, ${last.results.filter((r) => r.notified).length} people told.` : 'No check saved yet.'));
  if (S.demo) kids.push(banner('info', h('strong', {}, 'Demo data. '), 'Made-up names; nothing from this is saved. ', btn('Back to my data', () => exitDemo(), 'small')));

  kids.push(cardFiles());
  if (S.coems) kids.push(cardPeriod());
  if (S.result) kids.push(...viewResults());
  else if (!S.coems) kids.push(h('p', { class: 'muted empty' }, 'Drop the COEMS export to start. Add the Timebutler PDF to excuse people who were on leave.'));
  return h('div', { class: 'stack' }, kids);
}

function cardFiles() {
  const c = S.coems;
  const coemsBox = h('div', { class: 'file' },
    h('div', { class: 'file-head' }, h('strong', {}, '1 · COEMS worklog export'), pickButton('Choose file', '.xlsx,.xlsm,.xls,.csv', false)),
    h('p', { class: 'muted small' }, 'Excel or CSV from COEMS. The "Group Details" sheet is used.'),
    c ? h('div', {},
      h('p', { class: 'ok-line' }, `✓ ${c.fileName} · sheet "${c.sheetName}" · ${c.logs.size} people · ${c.min ? `${fd(c.min)} – ${fd(c.max)}` : 'no dates'}`),
      c.skipped ? h('p', { class: 'muted small' }, `${c.skipped} rows could not be read and were skipped.`) : null,
      c.incomplete || !c.used ? mapPicker() : null) : null);

  const tbBox = h('div', { class: 'file' },
    h('div', { class: 'file-head' }, h('strong', {}, '2 · Timebutler calendar PDF'), pickButton('Choose file(s)', '.pdf', true)),
    h('p', { class: 'muted small' }, 'Print the Timebutler calendar view to PDF, one file per month. Add two if the period spans two months.'),
    S.pdfs.length ? h('ul', { class: 'plain' }, S.pdfs.map((p) => h('li', {},
      h('span', { class: 'ok-line' }, `✓ ${monthLabel(`${p.year}-${String(p.month).padStart(2, '0')}`)} · ${p.people.length} people`),
      ' ', h('span', { class: 'muted small' }, p.fileName),
      ' ', btn('Remove', () => update(() => { S.pdfs = S.pdfs.filter((x) => x !== p); }), 'link small'),
      p.warnings.length ? h('div', { class: 'warn-line small' }, p.warnings.slice(0, 3).join(' · ')) : null))) : null);

  const zone = h('div', { class: 'drop', id: 'drop' }, 'Drop files here');
  return card('', h('div', { class: 'grid2' }, coemsBox, tbBox),
    h('div', { class: 'row-flex' }, S.busy ? h('span', { class: 'muted' }, S.busy) : zone, btn('Try with sample data', startDemo, 'ghost small')));
}
function pickButton(label, accept, multiple) {
  const input = h('input', { type: 'file', accept, multiple, class: 'hidden', onChange: (e) => { handleFiles([...e.target.files]); e.target.value = ''; } });
  return h('span', {}, input, btn(label, () => input.click(), 'small'));
}
function mapPicker() {
  const c = S.coems;
  const opt = (v) => [h('option', { value: -1 }, '—'), ...c.headers.map((t, i) => h('option', { value: i }, t || `(column ${i + 1})`))].map((o) => { if (Number(o.value) === v) o.selected = true; return o; });
  const sel = (key, label) => field(label, h('select', { onChange: (e) => { c.map = { ...c.map, [key]: Number(e.target.value) }; } }, opt(c.map[key])));
  return h('div', { class: 'mapper' }, h('p', { class: 'warn-line small' }, 'I could not tell which columns hold the user, date and hours. Pick them:'),
    sel('user', 'User'), sel('date', 'Date'), sel('hours', 'Hours'), btn('Use these columns', () => remap(c.map), 'small'));
}

function cardPeriod() {
  const months = [...new Set(eachDay(S.period.from || today(), S.period.to || today()).map((d) => d.slice(0, 7)))];
  const have = new Set(S.pdfs.map((p) => `${p.year}-${String(p.month).padStart(2, '0')}`));
  const missingMonths = months.filter((m) => !have.has(m));
  const last = [...S.history].sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''))[0];
  const to = S.settings.includeToday ? today() : addDays(today(), -1);
  const set = (k) => (e) => update(() => { S.period = { ...S.period, [k]: e.target.value }; S.savedId = null; });
  const preset = (label, from) => btn(label, () => update(() => { S.period = { from, to }; S.savedId = null; }), 'ghost small');
  const notes = [];
  if (!S.pdfs.length) notes.push(h('p', { class: 'warn-line small' }, 'No Timebutler PDF loaded yet: everyone is treated as having no leave information.'));
  else if (missingMonths.length) notes.push(h('p', { class: 'warn-line small' }, `Timebutler PDF missing for ${missingMonths.map(monthLabel).join(' and ')}. Leave in that month cannot be checked, so those days stay flagged.`));
  const lastWeekday = [...eachDay(S.period.from, S.period.to)].reverse().find((d) => dow(d) !== 0 && dow(d) !== 6);
  const exportEnd = S.coems.range ? S.coems.range.to : S.coems.max;
  if (exportEnd && lastWeekday && exportEnd < lastWeekday) notes.push(h('p', { class: 'warn-line small' }, `The COEMS export ends on ${fd(exportEnd)}, so days after that look empty. Export again to check them.`));
  else if (exportEnd && exportEnd < to) notes.push(h('p', { class: 'muted small' }, `The period stops at the end of the COEMS export (${fd(exportEnd)}). Export again to check later days.`));
  return card('Period',
    h('div', { class: 'row-flex wrap' },
      field('From', h('input', { type: 'date', value: S.period.from, onChange: set('from') })),
      field('To', h('input', { type: 'date', value: S.period.to, onChange: set('to') })),
      h('div', { class: 'row-flex' }, preset('Month to date', `${to.slice(0, 8)}01`), preset('Last 14 days', addDays(to, -13)),
        last && addDays(last.to, 1) <= to ? preset('Since last check', addDays(last.to, 1)) : null)),
    ...notes);
}

function viewResults() {
  const res = S.result;
  const out = [];
  // hints
  if (S.newPeople.length) {
    const names = S.roster.filter((p) => S.newPeople.includes(p.id)).map((p) => p.name);
    out.push(banner('info', h('strong', {}, `${names.length} new ${names.length === 1 ? 'person' : 'people'} added from this export: `), names.slice(0, 8).join(', '), names.length > 8 ? ` and ${names.length - 8} more` : '', '. ',
      'Untick anyone you do not check (a shared account, for example) on the ', btn('People tab', () => { S.tab = 'people'; render(); }, 'link'), '. ', btn('Dismiss', () => { S.newPeople = []; render(); }, 'link')));
  }
  for (const s of res.suspects) {
    const label = s.group === 'timebutler' ? 'people in Timebutler' : 'people not in Timebutler';
    out.push(banner('warn', h('strong', {}, `${weekdayName(s.date)} ${fd(s.date)}: `), `${s.missing} of ${s.expected} ${label} logged nothing. Looks like a day off. `,
      btn('Yes, a day off', () => update(() => {
        const key = s.group === 'timebutler' ? 'tbOffDays' : 'otherOffDays';
        S.settings = { ...S.settings, [key]: `${S.settings[key] ? `${S.settings[key]}\n` : ''}${s.date} Day off` };
      }), 'small primary'), ' ',
      btn('No, they should have logged', () => update(() => { S.settings = { ...S.settings, dismissedSuspects: [...S.settings.dismissedSuspects, `${s.group}:${s.date}`] }; }), 'small')));
  }
  for (const r of res.rows.filter((x) => x.suggestWorkDays)) {
    const sg = r.suggestWorkDays;
    const off = sg.off.map((o) => `${['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][o.weekday]}: no log on ${o.missing} of ${o.total}`).join(', ');
    out.push(banner('warn', h('strong', {}, `${r.person.name}: `), `${off}. Part-time? `,
      btn(`Yes, works ${sg.workDays.map((w) => ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][w]).join(', ')}`, () => setPerson(r.person.id, { workDays: sg.workDays }), 'small primary'), ' ',
      btn('No, full week', () => setPerson(r.person.id, { keepFullWeek: true }), 'small')));
  }
  const waiting = awaitingReplies(S.history);
  if (waiting.length) {
    out.push(banner('info', h('strong', {}, `Waiting for a reply from ${waiting.length}: `), waiting.slice(0, 6).map((w) => w.name).join(', '), waiting.length > 6 ? ` and ${waiting.length - 6} more` : '', '. ',
      btn('Record replies', () => { S.tab = 'history'; render(); }, 'link')));
  }

  // summary + actions
  const withMissing = res.rows.filter((r) => r.missing.length);
  const told = withMissing.filter((r) => (S.notes[r.person.id] || {}).notified).length;
  out.push(card('Results',
    h('div', { class: 'chips' },
      chip(`${res.rows.length} checked`), chip(`${withMissing.length} with missing days`, withMissing.length ? 'bad' : 'ok'),
      chip(`${res.rows.length - withMissing.length} all logged`, 'ok'), told ? chip(`${told} told`, 'info') : null,
      res.unmatchedTb.length ? chip(`${res.unmatchedTb.length} Timebutler names not on your list`, 'muted', res.unmatchedTb.join(', ')) : null),
    h('div', { class: 'row-flex wrap actions' },
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: S.onlyMissing, onChange: (e) => { S.onlyMissing = e.target.checked; render(); } }), 'Only people with missing days'),
      h('span', { class: 'spacer' }),
      btn('Copy all messages', copyAll, '', { disabled: !withMissing.length }),
      btn(S.savedId ? 'Update saved check' : 'Save check', saveCheck, 'primary'),
      btn('Export Excel', exportExcel)),
    resultsTable(), h('p', { class: 'muted small' }, 'Tick "Told" after you send a message, then record the answer when it comes in.')));
  out.push(matrixCard());
  return out;
}

function resultsTable() {
  const rows = sortedRows().filter((r) => !S.onlyMissing || r.missing.length);
  if (!rows.length) return h('p', { class: 'muted empty' }, S.result.rows.length ? 'Nobody has missing days in this period.' : 'Nobody to check. Add people on the People tab.');
  const body = [];
  for (const r of rows) {
    const p = r.person, st = S.notes[p.id] || {};
    const labels = missingLabels(r, S.settings);
    const rem = reminderDate(S.history, p, r.missing);
    const open = S.open.has(p.id);
    body.push(h('tr', { class: `row${open ? ' open' : ''}` },
      h('td', { class: 'name' }, r.missing.length ? h('button', { class: 'link strong', onClick: () => { open ? S.open.delete(p.id) : S.open.add(p.id); render(); } }, `${open ? '▾' : '▸'} ${p.name}`) : h('span', {}, p.name), isNew(p) ? chip('new', 'info') : null),
      h('td', {}, r.source === 'timebutler' ? chip('Timebutler', 'muted') : chip('no leave data', 'muted', 'Not in the Timebutler PDF, so leave cannot be checked')),
      h('td', { class: 'days' }, r.missing.length ? labels.map((l) => chip(l.text, `bad${l.onwards ? ' onwards' : ''}`)) : chip('All logged', 'ok'),
        r.noData ? chip('no entries in COEMS', 'warn') : null, r.halfDays.length ? chip(`${r.halfDays.length} half-day leave`, 'muted', 'A log is still expected for the other half') : null),
      h('td', {}, rem ? chip(`Reminder · told ${fd(rem)}`, 'warn') : ''),
      h('td', { class: 'acts' }, r.missing.length ? h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!st.notified, onChange: (e) => setTold(r, e.target.checked) }), st.notified ? `Told ${fd(st.notifiedAt)}` : 'Told') : null)));
    if (open && r.missing.length) body.push(h('tr', { class: 'detail' }, h('td', { colspan: 5 }, detail(r))));
  }
  return h('div', { class: 'scroll' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Person', 'Leave source', 'Missing', '', ''].map((t) => h('th', {}, t)))), h('tbody', {}, body)));
}

function detail(r) {
  const p = r.person, st = S.notes[p.id] || {};
  const ta = h('textarea', { class: 'msg', rows: 6, onInput: (e) => { S.edits[p.id] = e.target.value; } });
  ta.value = messageFor(r);
  const out = [ta, h('div', { class: 'row-flex wrap' },
    btn('Copy message', async () => toast((await copyText(ta.value)) ? `Copied the message for ${p.name}` : 'Could not copy. Select the text and press Ctrl+C.'), 'primary small'),
    p.email ? btn('Open in Teams', () => window.open(teamsLink(p.email, ta.value), '_blank', 'noopener'), 'small') : h('span', { class: 'muted small' }, 'Add the Teams e-mail on the People tab to open a chat directly.'),
    S.edits[p.id] != null ? btn('Reset text', () => { delete S.edits[p.id]; render(); }, 'link small') : null)];
  if (st.notified) {
    out.push(h('div', { class: 'reply' }, h('strong', {}, 'Their answer: '),
      replyControls({ dates: st.missing || r.missing, current: st.reply, onApply: (reply) => applyNote(r, reply) })));
  }
  return h('div', { class: 'detail-body' }, out);
}

/** Answer picker: status + which days it covers. Used on the results and in the history. */
function replyControls({ dates, current, onApply }) {
  const picked = new Set(current && current.dates ? current.dates : dates);
  const sel = h('select', { value: current ? current.status : 'leave' }, REPLIES.map((x) => h('option', { value: x.id }, x.label)));
  const chips = h('span', { class: 'chips' });
  const draw = () => { chips.replaceChildren(...dates.map((d) => h('button', { type: 'button', class: `chip pick ${picked.has(d) ? 'on' : ''}`, onClick: () => { picked.has(d) ? picked.delete(d) : picked.add(d); draw(); } }, fd(d)))); };
  draw();
  return h('span', { class: 'reply-box' }, sel, ' for ', chips, ' ',
    btn(current ? 'Update' : 'Save answer', () => onApply({ status: sel.value, dates: dates.filter((d) => picked.has(d)), at: today() }), 'small primary'),
    current ? chip(`saved: ${(REPLIES.find((x) => x.id === current.status) || {}).label}`, 'ok') : null,
    h('span', { class: 'hint' }, 'On leave / Holiday: these days are saved for them and not flagged again.'));
}

function setTold(r, on) {
  const id = r.person.id;
  S.notes[id] = on ? { ...(S.notes[id] || {}), notified: true, notifiedAt: today(), missing: [...r.missing] } : { ...(S.notes[id] || {}), notified: false };
  if (on) S.open.add(id);
  render();
}
function applyNote(r, reply) {
  const id = r.person.id;
  S.notes[id] = { ...(S.notes[id] || {}), reply };
  update(() => { S.roster = S.roster.map((p) => (p.id === id ? applyReply(p, reply) : p)); });
  const def = REPLIES.find((x) => x.id === reply.status);
  toast(def && def.savesDays ? `Saved ${reply.dates.length} day${reply.dates.length === 1 ? '' : 's'} for ${r.person.name}` : `Answer noted for ${r.person.name}`);
}

async function copyAll() {
  const text = sortedRows().filter((r) => r.missing.length).map((r) => `To: ${r.person.name}\n${messageFor(r)}`).join('\n\n———\n\n');
  toast((await copyText(text)) ? 'Copied all messages' : 'Could not copy');
}
function saveCheck() {
  const rec = makeRecord({ checkDate: today(), from: S.period.from, to: S.period.to, result: S.result, state: S.notes, id: S.savedId || undefined });
  const keepAt = S.history.find((x) => x.id === S.savedId);
  if (keepAt) rec.savedAt = keepAt.savedAt;
  S.history = [...S.history.filter((x) => x.id !== rec.id), rec];
  S.savedId = rec.id;
  persist(); render();
  toast(S.demo ? 'Demo only: not saved' : `Saved: ${rec.results.length} people`);
}
function exportExcel() {
  const wb = buildWorkbook(XLSX, { result: S.result, settings: S.settings, from: S.period.from, to: S.period.to, state: S.notes, history: S.history, checkDate: today(), reminderOf: (r) => reminderDate(S.history, r.person, r.missing) });
  download(`Worklog-check_${today()}.xlsx`, workbookBytes(XLSX, wb), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

function matrixCard() {
  const res = S.result;
  const days = res.days.filter((d) => dow(d) !== 0 && dow(d) !== 6);
  const sym = { ok: '✓', missing: '✗', leave: 'L', holiday: 'H', off: '·', before: '', after: '' };
  const rows = sortedRows();
  const head = h('tr', {}, h('th', { class: 'sticky' }, 'Person'), days.map((d) => h('th', { class: `d ${dow(d) === 1 ? 'mon' : ''}`, title: fd(d) }, h('span', {}, weekdayName(d).slice(0, 2)), h('br'), d.slice(8))));
  const body = rows.map((r) => h('tr', {}, h('th', { class: 'sticky' }, r.person.name),
    days.map((d) => { const c = r.cells[d]; return h('td', { class: `cell ${c.status}${c.pending ? ' pending' : ''}`, title: `${fd(d)}: ${c.status === 'ok' ? `${c.hours} h` : c.status}${c.note ? ` · ${c.note}` : ''}${c.pending ? ' (pending)' : ''}` }, sym[c.status] || ''); })));
  return h('details', { class: 'card matrix-card' }, h('summary', {}, 'Day by day'),
    h('div', { class: 'legend small' }, chip('✓ logged', 'ok'), chip('✗ missing', 'bad'), chip('L leave', 'info'), chip('H holiday', 'muted'), chip('· not a working day', 'muted')),
    h('div', { class: 'scroll' }, h('table', { class: 'matrix' }, h('thead', {}, head), h('tbody', {}, body))));
}

// ───────────────────────── People tab ─────────────────────────
function viewPeople() {
  const rowOf = new Map((S.result ? S.result.rows : []).map((r) => [r.person.id, r]));
  const names = [...(S.result ? S.result.unmatchedTb : [])];
  const dl = h('datalist', { id: 'tbnames' }, [...new Set([...names, ...S.pdfs.flatMap((p) => p.people.map((x) => x.name))])].map((n) => h('option', { value: n })));
  const nameIn = h('input', { type: 'text', placeholder: 'Add a person, as written in COEMS' });
  const add = () => { const n = nameIn.value.trim(); if (n) update(() => { S.roster = [...S.roster, newPerson(n)]; S.newPeople = []; }); };
  const body = [];
  for (const p of [...S.roster].sort((a, b) => a.name.localeCompare(b.name))) {
    const r = rowOf.get(p.id);
    const upd = (key, conv = (v) => v) => (e) => setPerson(p.id, { [key]: conv(e.target.type === 'checkbox' ? e.target.checked : e.target.value) });
    body.push(h('tr', { class: isNew(p) ? 'is-new' : '' },
      h('td', {}, h('input', { type: 'checkbox', checked: p.include, onChange: upd('include'), title: 'Include in the check' })),
      h('td', { class: 'name' }, p.name, isNew(p) ? chip('new', 'info') : null),
      h('td', {}, h('input', { type: 'text', value: p.firstName, placeholder: p.name.split(/[ ,]/)[0], onChange: upd('firstName') })),
      h('td', {}, h('input', { type: 'email', value: p.email, placeholder: 'name@company.com', onChange: upd('email') })),
      h('td', { class: 'nowrap' }, r ? (r.source === 'timebutler' ? chip('Timebutler', 'muted', p.tbName ? `Matched as "${p.tbName}"` : 'Found in the Timebutler PDF') : chip('none', 'muted', 'Not in the Timebutler PDF')) : h('span', { class: 'muted' }, '–')),
      h('td', {}, h('select', { value: p.state, onChange: upd('state') }, h('option', { value: '' }, 'Default'), Object.entries(STATES).map(([c, n]) => h('option', { value: c }, n)))),
      h('td', { class: 'wd' }, FULL_WEEK.map((w) => h('label', { class: 'check mini' }, h('input', { type: 'checkbox', checked: (p.workDays || FULL_WEEK).includes(w), onChange: (e) => setPerson(p.id, (x) => { const cur = new Set(x.workDays || FULL_WEEK); e.target.checked ? cur.add(w) : cur.delete(w); return { workDays: [...cur].sort(), keepFullWeek: cur.size === 5 ? x.keepFullWeek : false }; }) }), ['', 'M', 'T', 'W', 'T', 'F'][w]))),
      h('td', {}, btn(`Details${(p.leave || []).length ? ` (${p.leave.length} leave)` : ''}`, () => { S.openLeave.has(p.id) ? S.openLeave.delete(p.id) : S.openLeave.add(p.id); render(); }, 'small ghost')),
      h('td', {}, btn('✕', () => { if (confirm(`Remove ${p.name} from the list? Their saved leave is deleted too. It comes back if they are in the next COEMS export.`)) update(() => { S.roster = S.roster.filter((x) => x.id !== p.id); }); }, 'small ghost', { title: 'Remove from the list' }))));
    if (S.openLeave.has(p.id)) body.push(h('tr', { class: 'detail' }, h('td', { colspan: 9 }, leaveEditor(p))));
  }
  return h('div', { class: 'stack' }, card('People',
    h('p', { class: 'muted small' }, 'Everyone in the COEMS export is added here automatically. Untick anyone you do not check. "Default" Bundesland is the one from Settings and applies to people in Timebutler; for people not in Timebutler it only applies if you pick one.'),
    h('div', { class: 'row-flex' }, nameIn, btn('Add', add, 'small primary')), dl,
    S.roster.length ? h('div', { class: 'scroll' }, h('table', { class: 't people' }, h('thead', {}, h('tr', {}, ['Check', 'Name in COEMS', 'First name (message)', 'Teams e-mail', 'Timebutler', 'Bundesland', 'Working days', '', ''].map((t) => h('th', {}, t)))), h('tbody', {}, body)))
      : h('p', { class: 'muted empty' }, 'Nobody yet. Load a COEMS export on the Check tab.'),
    names.length ? h('details', {}, h('summary', {}, `${names.length} Timebutler names are not on this list`), h('p', { class: 'small muted' }, names.join(' · '), '. If one of them is a COEMS user written differently, type the Timebutler spelling in the "other spelling" box of that person.')) : null));
}

function leaveEditor(p) {
  const from = h('input', { type: 'date' }), to = h('input', { type: 'date' });
  const kind = h('select', {}, h('option', { value: 'leave' }, 'Leave'), h('option', { value: 'holiday' }, 'Holiday'));
  const note = h('input', { type: 'text', placeholder: 'note (optional)' });
  const add = () => {
    if (!from.value) return;
    const dates = eachDay(from.value, to.value || from.value).filter((d) => dow(d) !== 0 && dow(d) !== 6);
    if (dates.length) setPerson(p.id, (x) => addLeave(x, dates, kind.value, note.value));
  };
  const list = (p.leave || []).map((l) => h('li', {}, `${weekdayName(l.date)} ${fd(l.date)} · ${l.kind}`, l.note ? ` · ${l.note}` : '', ` · ${l.from === 'reply' ? 'from a reply' : 'typed in'} `, btn('remove', () => setPerson(p.id, (x) => removeLeave(x, l.date)), 'link small')));
  const spelling = h('input', { type: 'text', list: 'tbnames', value: p.tbName, placeholder: 'only if it differs', onChange: (e) => setPerson(p.id, { tbName: e.target.value.trim() }) });
  return h('div', { class: 'detail-body' },
    h('div', { class: 'row-flex wrap' }, field('Name in Timebutler', spelling, 'Names are matched automatically; fill this only if a person is not found.'),
      field('Joined on', h('input', { type: 'date', value: p.startDate, onChange: (e) => setPerson(p.id, { startDate: e.target.value }) }), 'Days before this are not checked.'),
      h('label', { class: 'check big' }, h('input', { type: 'checkbox', checked: !!p.keepFullWeek, onChange: (e) => setPerson(p.id, { keepFullWeek: e.target.checked }) }), 'Never suggest part-time for this person')),
    h('strong', {}, `Saved leave and holidays for ${p.name}`),
    list.length ? h('ul', { class: 'plain cols' }, list) : h('p', { class: 'muted small' }, 'Nothing saved. Replies you record and days you type here are not flagged again.'),
    h('div', { class: 'row-flex wrap' }, field('From', from), field('To', to), field('Type', kind), field('Note', note), btn('Add days', add, 'small primary')));
}

// ───────────────────────── History tab ─────────────────────────
function viewHistory() {
  const recs = [...S.history].sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
  if (!recs.length) return h('div', { class: 'stack' }, card('History', h('p', { class: 'muted empty' }, 'No saved checks yet. Use "Save check" on the Check tab after you have messaged people.')));
  return h('div', { class: 'stack' }, card('History', h('p', { class: 'muted small' }, 'Record what people answered here as it comes in. "On leave" and "Holiday" are saved on the person, so those days are not flagged at the next check.')),
    recs.map((rec) => {
      const open = S.openHistory.has(rec.id);
      const told = rec.results.filter((r) => r.notified).length;
      const waiting = rec.results.filter((r) => r.notified && (!r.reply || r.reply.status === 'will-update' || r.reply.status === 'no-reply')).length;
      return h('section', { class: 'card' },
        h('div', { class: 'row-flex wrap' },
          h('button', { class: 'link strong', onClick: () => { open ? S.openHistory.delete(rec.id) : S.openHistory.add(rec.id); render(); } }, `${open ? '▾' : '▸'} ${weekdayName(rec.checkDate)} ${fd(rec.checkDate)}`),
          chip(`period ${fd(rec.from)} – ${fd(rec.to)}`, 'muted'), chip(`${rec.results.length} people with missing days`), chip(`${told} told`, 'info'), waiting ? chip(`${waiting} waiting for an answer`, 'warn') : null,
          h('span', { class: 'spacer' }), btn('Delete', () => { if (confirm('Delete this saved check?')) update(() => { S.history = S.history.filter((x) => x.id !== rec.id); }); }, 'link small')),
        open ? h('div', { class: 'scroll' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Person', 'Missing when told', 'Told', 'Answer'].map((t) => h('th', {}, t)))),
          h('tbody', {}, rec.results.map((r) => h('tr', {},
            h('td', { class: 'name' }, r.name), h('td', { class: 'days' }, r.missing.map((d) => chip(fd(d), 'bad'))),
            h('td', {}, r.notified ? `${fd(r.notifiedAt)}` : h('span', { class: 'muted' }, 'not told')),
            h('td', {}, r.notified ? replyControls({ dates: r.missing, current: r.reply, onApply: (reply) => historyReply(rec, r, reply) }) : h('span', { class: 'muted' }, '–'))))))) : null);
    }));
}
function historyReply(rec, r, reply) {
  update(() => {
    S.history = S.history.map((x) => (x.id === rec.id ? { ...x, results: x.results.map((y) => (y.personId === r.personId ? { ...y, reply } : y)) } : x));
    S.roster = S.roster.map((p) => (p.id === r.personId || p.name === r.name ? applyReply(p, reply) : p));
  });
  toast(`Answer saved for ${r.name}`);
}

// ───────────────────────── Settings tab ─────────────────────────
function viewSettings() {
  const s = S.settings;
  const set = (key, conv = (v) => v) => (e) => update(() => { S.settings = { ...S.settings, [key]: conv(e.target.type === 'checkbox' ? e.target.checked : e.target.value) }; });
  const text = (key, rows = 3, ph = '') => { const t = h('textarea', { rows, placeholder: ph, onChange: set(key) }); t.value = s[key]; return t; };
  const example = { person: { name: 'Anna Schmidt', firstName: '' }, expected: ['2026-11-04', '2026-11-05', '2026-11-06', '2026-11-09'], missing: ['2026-11-05', '2026-11-06', '2026-11-09'] };
  const ex2 = { ...example, missing: ['2026-11-04', '2026-11-09'] };
  const codeRows = Object.entries(CODES).map(([code, c]) => {
    const on = s.codeRules[code] !== undefined ? s.codeRules[code] : c.excuses;
    return h('tr', {}, h('td', {}, h('code', {}, code)), h('td', {}, c.label), h('td', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, onChange: (e) => update(() => { const rules = { ...S.settings.codeRules }; if (e.target.checked === c.excuses) delete rules[code]; else rules[code] = e.target.checked; S.settings = { ...S.settings, codeRules: rules }; }) }), on ? 'Person is off: no reminder' : 'Person works: log expected')));
  });
  const backupIn = h('input', { type: 'file', accept: '.json', class: 'hidden', onChange: async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const b = store.parseBackup(await f.text());
      if (!confirm(`Replace the current people list (${S.roster.length}), saved checks (${S.history.length}) and settings with this backup (${b.roster.length} people, ${b.history.length} checks)?`)) return;
      update(() => { Object.assign(S, b); S.newPeople = []; });
      toast('Backup restored');
    } catch (err) { toast(err.message, 6000); }
  } });
  return h('div', { class: 'stack' },
    card('Holidays', h('div', { class: 'grid2' },
      field('Default Bundesland (people in Timebutler)', h('select', { value: s.defaultState, onChange: set('defaultState') }, h('option', { value: '' }, 'None: national holidays only'), Object.entries(STATES).map(([c, n]) => h('option', { value: c }, n))), 'Hamburg, Bremen and Niedersachsen have the same holidays.'),
      h('label', { class: 'check big' }, h('input', { type: 'checkbox', checked: s.usePublicHolidays, onChange: set('usePublicHolidays') }), 'Skip German public holidays')),
      h('div', { class: 'grid2' },
        field('Days off for people in Timebutler', text('tbOffDays', 4, '2026-12-24 Christmas Eve'), 'One per line: date, then a note. Company days that are not public holidays.'),
        field('Days off for people not in Timebutler', text('otherOffDays', 4, '2026-10-02 Local holiday'), 'Their own office holidays. The app suggests days when most of them logged nothing.'))),
    card('Messages', h('div', { class: 'grid2' },
      field('Message', text('tplMessage', 6), 'Use {firstName}, {name}, {summary} and {reminder}.'),
      h('div', {}, field('Missing on some days', text('tplDates', 2), 'Uses {dates}.'), field('Missing up to now', text('tplOnwards', 2), 'Uses {from}.'),
        field('Both', text('tplBoth', 2), 'Uses {dates} and {from}.'), field('Reminder line', text('tplReminder', 2), 'Uses {lastNotified}.'))),
      h('div', { class: 'grid2' },
        field('Dates look like', h('select', { value: s.dateFormat, onChange: set('dateFormat') }, DATE_FORMATS.map((f) => h('option', { value: f.id }, f.label)))),
        field('When the latest days are all missing', h('select', { value: s.summaryStyle, onChange: set('summaryStyle') }, h('option', { value: 'auto' }, 'Say "from … onwards"'), h('option', { value: 'dates' }, 'Always list the dates'))),
        field('Use "from … onwards" from this many days in a row', h('input', { type: 'number', min: 1, max: 20, value: s.trailMin, onChange: set('trailMin', Number) }))),
      h('div', { class: 'preview' }, h('strong', { class: 'small' }, 'Preview'), h('pre', {}, buildMessage(example, s)), h('pre', {}, buildMessage(ex2, s)), h('pre', {}, buildMessage(example, s, '2026-11-03')))),
    card('Timebutler codes', h('p', { class: 'muted small' }, 'A code only matters on a day with no hours. "Person is off" means no reminder for that day.'),
      h('div', { class: 'scroll' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, ['Code', 'Meaning', 'On a day with no log'].map((t) => h('th', {}, t)))), h('tbody', {}, codeRows)))),
    card('Checking', h('div', { class: 'grid2' },
      field('Count a day as logged from (hours)', h('input', { type: 'number', min: 0, step: 0.25, value: s.minHours, onChange: set('minHours', Number) }), '0 = any log counts. Raise it to flag short days too.'),
      h('label', { class: 'check big' }, h('input', { type: 'checkbox', checked: s.includeToday, onChange: set('includeToday') }), 'Include today in the period (default stops yesterday)')),
      h('div', { class: 'grid2' }, field('A day looks like a day off when this share of a group logged nothing', h('input', { type: 'number', min: 0.3, max: 1, step: 0.05, value: s.suspectShare, onChange: set('suspectShare', Number) })),
        field('…and at least this many people were expected', h('input', { type: 'number', min: 2, max: 50, value: s.suspectMin, onChange: set('suspectMin', Number) })))),
    card('Where your data is', store.mode.kind === 'db'
      ? h('div', { class: 'stack tight' }, h('p', { class: 'small' }, h('strong', {}, 'Database: '), h('code', {}, store.mode.info.dbPath)),
        h('p', { class: 'small' }, h('strong', {}, 'Daily copies (last 14): '), h('code', {}, store.mode.info.backupsDir)),
        h('p', { class: 'muted small' }, 'Everything you do is saved there straight away. Copy the database file to move to another computer.'))
      : h('p', { class: 'muted small' }, 'This page was opened as a file, so people, saved checks and settings live in this browser only. Start the Worklog Checker from its desktop shortcut to keep them in its own database.')),
    card('Backup', h('p', { class: 'muted small' }, 'A backup file holds the people list, saved checks and settings. It can be restored in either mode.'),
      h('div', { class: 'row-flex wrap' }, btn('Save backup', () => download(`worklog-checker-backup_${today()}.json`, store.backupText(S), 'application/json'), 'primary'), backupIn, btn('Restore backup…', () => backupIn.click()),
        btn('Reset settings', () => { if (confirm('Put all settings back to the defaults? People and saved checks stay.')) update(() => { S.settings = { ...DEFAULT_SETTINGS }; }); }, 'ghost'))));
}

// ───────────────────────── shell ─────────────────────────
const TABS = [['check', 'Check'], ['people', 'People'], ['history', 'History'], ['settings', 'Settings']];
function render() {
  const y = window.scrollY;
  const view = { check: viewCheck, people: viewPeople, history: viewHistory, settings: viewSettings }[S.tab]();
  const app = document.getElementById('app');
  app.replaceChildren(
    h('header', { class: 'top' }, h('div', { class: 'brand' }, h('span', { class: 'logo' }, '✓'), h('span', {}, 'Worklog Checker')),
      h('div', { class: 'store-state' },
        store.mode.kind === 'db' ? chip('● Saved in the database', 'ok', store.mode.info.dbPath) : chip('● Saved in this browser only', 'warn', 'Opened as a file. Use the desktop shortcut to keep data in the database.'),
        store.mode.kind === 'db' ? btn('Quit', quitApp, 'small ghost', { title: 'Stop the Worklog Checker' }) : null),
      h('nav', { class: 'tabs' }, TABS.map(([id, label]) => h('button', { type: 'button', class: `tab${S.tab === id ? ' on' : ''}`, onClick: () => { S.tab = id; render(); window.scrollTo(0, 0); } }, label,
        id === 'history' ? (awaitingReplies(S.history).length ? chip(String(awaitingReplies(S.history).length), 'warn') : null) : null)))),
    h('main', { class: 'page' }, view));
  window.scrollTo(0, y);
}

async function quitApp() {
  if (!confirm('Stop the Worklog Checker? Your data is saved. Start it again from the shortcut.')) return;
  if (await store.quit()) document.body.replaceChildren(h('div', { class: 'stopped' }, h('h1', {}, 'Worklog Checker has stopped'), h('p', {}, 'Everything is saved. You can close this tab. To use it again, start it from its desktop shortcut.')));
  else toast('Could not stop it from here. Close its window instead.');
}

// drop files anywhere on the page
addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.body.classList.add('dragging'); } });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dragging'); });
addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); document.body.classList.remove('dragging'); S.tab = 'check'; handleFiles([...e.dataTransfer.files]); } });

window.__wlc = { S, handleFiles, startDemo, recompute, render, store }; // for testing
Object.assign(S, await store.init()); // the saved data, from the database or this browser
render();
