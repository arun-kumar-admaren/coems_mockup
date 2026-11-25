/*
 * The app's own database: one SQLite file (worklog.db) in a folder of your choice,
 * plus a copy of it once a day in "backups" (the last 14 are kept).
 *
 * The screen holds the whole state in memory ({ settings, roster, history }) and hands it over to be saved,
 * so saving replaces everything inside one transaction. The data is small (a few hundred rows a year).
 * Uses the SQLite that ships with Node (node:sqlite), so there is nothing extra to install.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

export const SCHEMA_VERSION = 1;
export const KEEP_BACKUPS = 14;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL, name TEXT NOT NULL, include INTEGER NOT NULL DEFAULT 1,
  first_name TEXT, email TEXT, tb_name TEXT, state TEXT, work_days TEXT, start_date TEXT, end_date TEXT,
  keep_full_week INTEGER NOT NULL DEFAULT 0, notes TEXT, extra TEXT
);
CREATE TABLE IF NOT EXISTS leave_days (
  person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE, date TEXT NOT NULL,
  kind TEXT NOT NULL, note TEXT, source TEXT, PRIMARY KEY (person_id, date)
);
CREATE TABLE IF NOT EXISTS checks (
  id TEXT PRIMARY KEY, saved_at TEXT NOT NULL, check_date TEXT NOT NULL, period_from TEXT NOT NULL, period_to TEXT NOT NULL, checked INTEGER
);
CREATE TABLE IF NOT EXISTS check_results (
  check_id TEXT NOT NULL REFERENCES checks(id) ON DELETE CASCADE, person_id TEXT NOT NULL, name TEXT NOT NULL,
  missing TEXT NOT NULL, notified INTEGER NOT NULL DEFAULT 0, notified_at TEXT,
  reply_status TEXT, reply_dates TEXT, reply_note TEXT, reply_at TEXT, PRIMARY KEY (check_id, person_id)
);`;

const KNOWN_PERSON = new Set(['id', 'name', 'include', 'firstName', 'email', 'tbName', 'state', 'workDays', 'startDate', 'endDate', 'keepFullWeek', 'notes', 'leave']);
const json = (v) => JSON.stringify(v === undefined ? null : v);
const orNull = (v) => (v === undefined || v === '' ? null : v);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const two = (n) => String(n).padStart(2, '0');
const dayStamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

/** Throws a readable error if the state is not what the screen sends. */
export function validateState(s) {
  if (!isObj(s)) throw new Error('State must be an object.');
  if (!isObj(s.settings)) throw new Error('settings must be an object.');
  if (!Array.isArray(s.roster)) throw new Error('roster must be a list.');
  if (!Array.isArray(s.history)) throw new Error('history must be a list.');
  const ids = new Set();
  for (const p of s.roster) {
    if (!isObj(p) || typeof p.id !== 'string' || !p.id || typeof p.name !== 'string' || !p.name) throw new Error('Every person needs an id and a name.');
    if (ids.has(p.id)) throw new Error(`Person id ${p.id} appears twice.`);
    ids.add(p.id);
    if (p.leave !== undefined && !Array.isArray(p.leave)) throw new Error(`leave of ${p.name} must be a list.`);
  }
  const cids = new Set();
  for (const c of s.history) {
    if (!isObj(c) || typeof c.id !== 'string' || !c.id || !Array.isArray(c.results)) throw new Error('Every saved check needs an id and results.');
    if (cids.has(c.id)) throw new Error(`Check id ${c.id} appears twice.`);
    cids.add(c.id);
    for (const r of c.results) if (!isObj(r) || typeof r.personId !== 'string' || !Array.isArray(r.missing)) throw new Error('Every result needs a personId and the missing days.');
  }
}

/**
 * @param {string} dir folder for worklog.db and backups/
 * @param {{ now?: () => Date }} [opts] `now` is replaceable for tests
 */
export function createStore(dir, { now = () => new Date() } = {}) {
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'worklog.db');
  const backupsDir = join(dir, 'backups');
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA foreign_keys = ON');
    db.exec(SCHEMA);
    const cur = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get();
    if (!cur) db.prepare("INSERT INTO meta (key, value) VALUES ('schema_version', ?)").run(String(SCHEMA_VERSION));
    else if (Number(cur.value) > SCHEMA_VERSION) throw new Error(`This database was made by a newer version of the app (schema ${cur.value}).`);
  } catch (e) {
    db.close(); // do not leave the file locked when we refuse it
    throw e;
  }

  const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

  /** Copies the database into backups/ once a day, before the first change of that day. */
  function backupIfNeeded() {
    if (!count('people') && !count('checks')) return null; // nothing worth keeping yet
    const file = join(backupsDir, `worklog-${dayStamp(now())}.db`);
    if (existsSync(file)) return null;
    mkdirSync(backupsDir, { recursive: true });
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`); // a consistent copy, even while the app is open
    const all = readdirSync(backupsDir).filter((f) => /^worklog-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
    for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) unlinkSync(join(backupsDir, old));
    return file;
  }

  function load() {
    const settings = {};
    for (const r of db.prepare('SELECT key, value FROM settings').all()) settings[r.key] = JSON.parse(r.value);
    const leave = new Map();
    for (const r of db.prepare('SELECT person_id, date, kind, note, source FROM leave_days ORDER BY date').all()) {
      if (!leave.has(r.person_id)) leave.set(r.person_id, []);
      leave.get(r.person_id).push({ date: r.date, kind: r.kind, note: r.note || '', from: r.source || 'manual' });
    }
    const roster = db.prepare('SELECT * FROM people ORDER BY position').all().map((r) => ({
      ...(r.extra ? JSON.parse(r.extra) : {}),
      id: r.id, name: r.name, include: !!r.include, firstName: r.first_name || '', email: r.email || '', tbName: r.tb_name || '', state: r.state || '',
      workDays: r.work_days ? JSON.parse(r.work_days) : [1, 2, 3, 4, 5], startDate: r.start_date || '', endDate: r.end_date || '',
      ...(r.keep_full_week ? { keepFullWeek: true } : {}), notes: r.notes || '', leave: leave.get(r.id) || [],
    }));
    const results = new Map();
    for (const r of db.prepare('SELECT * FROM check_results ORDER BY rowid').all()) {
      if (!results.has(r.check_id)) results.set(r.check_id, []);
      results.get(r.check_id).push({
        personId: r.person_id, name: r.name, missing: JSON.parse(r.missing), notified: !!r.notified, notifiedAt: r.notified_at,
        reply: r.reply_status ? { status: r.reply_status, dates: JSON.parse(r.reply_dates || '[]'), ...(r.reply_note ? { note: r.reply_note } : {}), at: r.reply_at } : null,
      });
    }
    const history = db.prepare('SELECT * FROM checks ORDER BY saved_at, rowid').all().map((c) => ({
      id: c.id, savedAt: c.saved_at, checkDate: c.check_date, from: c.period_from, to: c.period_to, checked: c.checked, results: results.get(c.id) || [],
    }));
    return { settings, roster, history };
  }

  /** Replaces everything with `state` in one transaction; either all of it is saved or none. */
  function save(state) {
    validateState(state);
    backupIfNeeded();
    const ins = {
      setting: db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)'),
      person: db.prepare('INSERT INTO people (id, position, name, include, first_name, email, tb_name, state, work_days, start_date, end_date, keep_full_week, notes, extra) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
      leave: db.prepare('INSERT OR REPLACE INTO leave_days (person_id, date, kind, note, source) VALUES (?, ?, ?, ?, ?)'),
      check: db.prepare('INSERT INTO checks (id, saved_at, check_date, period_from, period_to, checked) VALUES (?, ?, ?, ?, ?, ?)'),
      result: db.prepare('INSERT OR REPLACE INTO check_results (check_id, person_id, name, missing, notified, notified_at, reply_status, reply_dates, reply_note, reply_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    };
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const t of ['check_results', 'checks', 'leave_days', 'people', 'settings']) db.exec(`DELETE FROM ${t}`);
      for (const [k, v] of Object.entries(state.settings)) ins.setting.run(k, json(v));
      state.roster.forEach((p, i) => {
        const extra = Object.fromEntries(Object.entries(p).filter(([k]) => !KNOWN_PERSON.has(k)));
        ins.person.run(p.id, i, p.name, p.include === false ? 0 : 1, orNull(p.firstName), orNull(p.email), orNull(p.tbName), orNull(p.state),
          json(Array.isArray(p.workDays) ? p.workDays : [1, 2, 3, 4, 5]), orNull(p.startDate), orNull(p.endDate), p.keepFullWeek ? 1 : 0, orNull(p.notes),
          Object.keys(extra).length ? json(extra) : null);
        for (const l of p.leave || []) ins.leave.run(p.id, l.date, l.kind || 'leave', orNull(l.note), orNull(l.from));
      });
      for (const c of state.history) {
        ins.check.run(c.id, c.savedAt || '', c.checkDate || '', c.from || '', c.to || '', c.checked ?? null);
        for (const r of c.results) {
          ins.result.run(c.id, r.personId, r.name || '', json(r.missing), r.notified ? 1 : 0, orNull(r.notifiedAt),
            r.reply ? r.reply.status : null, r.reply ? json(r.reply.dates || []) : null, r.reply ? orNull(r.reply.note) : null, r.reply ? orNull(r.reply.at) : null);
        }
      }
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('saved_at', ?)").run(now().toISOString());
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    return { savedAt: lastSavedAt() };
  }
  const lastSavedAt = () => (db.prepare("SELECT value FROM meta WHERE key = 'saved_at'").get() || {}).value || null;

  backupIfNeeded(); // also on start, so a day with no changes still has its copy
  return { path, dir, backupsDir, load, save, lastSavedAt, backupIfNeeded, close: () => db.close() };
}
