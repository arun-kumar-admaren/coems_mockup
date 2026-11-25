import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createStore, validateState, KEEP_BACKUPS } from '../server/db.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'wlc-db-'));
const person = (id, name, extra = {}) => ({ id, name, include: true, firstName: '', email: '', tbName: '', state: '', workDays: [1, 2, 3, 4, 5], startDate: '', endDate: '', notes: '', leave: [], ...extra });
const richState = () => ({
  settings: { defaultState: 'HH', trailMin: 2, otherOffDays: '2026-10-02 Day off\n2026-10-21 Day off', codeRules: { BT: true }, dismissedSuspects: ['none:2026-11-13'] },
  roster: [
    person('p1', 'Anna Schmidt', { firstName: 'Anna', email: 'anna@example.com', tbName: 'Schmidt, Anna', state: 'BY', workDays: [1, 2, 3], keepFullWeek: true, hint: 'extra field the app does not know yet',
      leave: [{ date: '2026-10-12', kind: 'leave', note: 'holiday trip', from: 'reply' }, { date: '2026-10-13', kind: 'holiday', note: '', from: 'manual' }] }),
    person('p2', 'Jonas Weber', { include: false, startDate: '2026-09-01', notes: 'shared account' }),
    person('p3', 'Zoë Ünal'),
  ],
  history: [
    { id: 'h1', savedAt: '2026-10-29T08:00:00.000Z', checkDate: '2026-10-29', from: '2026-10-01', to: '2026-10-28', checked: 3, results: [
      { personId: 'p1', name: 'Anna Schmidt', missing: ['2026-10-12', '2026-10-13'], notified: true, notifiedAt: '2026-10-29', reply: { status: 'leave', dates: ['2026-10-12', '2026-10-13'], note: 'back on the 14th', at: '2026-10-30' } },
      { personId: 'p3', name: 'Zoë Ünal', missing: ['2026-10-20'], notified: false, notifiedAt: null, reply: null },
    ] },
    { id: 'h2', savedAt: '2026-11-03T08:00:00.000Z', checkDate: '2026-11-03', from: '2026-11-01', to: '2026-11-02', checked: 3, results: [
      { personId: 'gone', name: 'Removed Person', missing: ['2026-11-02'], notified: true, notifiedAt: '2026-11-03', reply: { status: 'will-update', dates: ['2026-11-02'], at: '2026-11-03' } },
    ] },
  ],
});

test('everything comes back exactly as it was saved, also after reopening the file', () => {
  const dir = tmp();
  try {
    const s1 = createStore(dir);
    assert.deepEqual(s1.load(), { settings: {}, roster: [], history: [] }); // empty at first
    const state = richState();
    s1.save(state);
    assert.deepEqual(s1.load(), state);
    s1.close();
    const s2 = createStore(dir);
    assert.deepEqual(s2.load(), state);
    assert.ok(s2.lastSavedAt());
    s2.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('saving replaces everything: removed people and their leave are gone, old checks stay', () => {
  const dir = tmp();
  try {
    const s = createStore(dir);
    s.save(richState());
    const smaller = richState();
    smaller.roster = [smaller.roster[2]];
    smaller.history = smaller.history.slice(0, 1);
    s.save(smaller);
    assert.deepEqual(s.load(), smaller);
    const db = new DatabaseSync(s.path);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM leave_days').get().n, 0);
    db.close();
    s.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a bad state is refused and the saved data is untouched', () => {
  const dir = tmp();
  try {
    const s = createStore(dir);
    const good = richState();
    s.save(good);
    const bads = [
      null, { settings: {}, roster: 'x', history: [] }, { settings: [], roster: [], history: [] },
      { settings: {}, roster: [person('p1', 'A'), person('p1', 'B')], history: [] },
      { settings: {}, roster: [{ name: 'No id' }], history: [] },
      { settings: {}, roster: [], history: [{ id: 'h', results: [{ name: 'no person id', missing: [] }] }] },
    ];
    for (const b of bads) assert.throws(() => s.save(b), /must|needs|appears|Every/);
    // a failure in the middle of saving rolls everything back
    const broken = richState();
    broken.roster[0].leave = [{ date: undefined, kind: 'leave' }];
    assert.throws(() => s.save(broken));
    assert.deepEqual(s.load(), good);
    s.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('validateState accepts what the screen sends', () => {
  assert.doesNotThrow(() => validateState(richState()));
});

test('a copy is made once a day before the first change, and only the last 14 are kept', () => {
  const dir = tmp();
  let day = new Date(2026, 10, 1, 9, 0);
  try {
    const s = createStore(dir, { now: () => day });
    const backups = () => (existsSync(s.backupsDir) ? readdirSync(s.backupsDir).sort() : []);
    s.save(richState());
    assert.deepEqual(backups(), []); // nothing existed before the very first save
    s.save(richState());
    assert.deepEqual(backups(), ['worklog-2026-11-01.db']); // the state before the second save of the day
    s.save(richState());
    assert.equal(backups().length, 1); // not again the same day
    // the copy is a real, readable database with the data in it
    const copy = new DatabaseSync(join(s.backupsDir, backups()[0]));
    assert.equal(copy.prepare('SELECT COUNT(*) AS n FROM people').get().n, 3);
    copy.close();
    for (let i = 2; i <= 20; i++) { day = new Date(2026, 10, i, 9, 0); s.save(richState()); }
    assert.equal(backups().length, KEEP_BACKUPS);
    assert.equal(backups()[0], 'worklog-2026-11-07.db');
    assert.equal(backups().at(-1), 'worklog-2026-11-20.db');
    s.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a database made by a newer version is not opened', () => {
  const dir = tmp();
  try {
    createStore(dir).close();
    const db = new DatabaseSync(join(dir, 'worklog.db'));
    db.prepare("UPDATE meta SET value = '99' WHERE key = 'schema_version'").run();
    db.close();
    assert.throws(() => createStore(dir), /newer version/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
