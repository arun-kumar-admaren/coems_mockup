/*
 * Where the app keeps its data (settings, the people list, saved checks).
 *  - Started from the shortcut (served by the local app): in its own database, through the local server.
 *  - Opened as a plain file: in this browser only (localStorage). Handy for a quick look; use the shortcut for real work.
 * The backup file (Settings → Save backup) works the same in both.
 */
import { DEFAULT_SETTINGS } from './check.js';

const KEYS = { settings: 'wlc.settings.v1', roster: 'wlc.roster.v1', history: 'wlc.history.v1' };
/** kind: 'db' (own database) or 'browser'; info: { dbPath, backupsDir, savedAt } in db mode */
export const mode = { kind: 'browser', info: null };

function readLocal(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
export function loadLocal() {
  return { settings: { ...DEFAULT_SETTINGS, ...readLocal(KEYS.settings, {}) }, roster: readLocal(KEYS.roster, []), history: readLocal(KEYS.history, []) };
}
function saveLocal(state) {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
    localStorage.setItem(KEYS.roster, JSON.stringify(state.roster));
    localStorage.setItem(KEYS.history, JSON.stringify(state.history));
    return true;
  } catch { return false; }
}

/** Loads the saved data from the database when the page is served by the local app, otherwise from the browser. */
export async function init() {
  if (/^https?:$/.test(location.protocol)) {
    try {
      const r = await fetch('/api/state', { cache: 'no-store' });
      if (r.ok) {
        const s = await r.json();
        mode.kind = 'db'; mode.info = s.info;
        return { settings: { ...DEFAULT_SETTINGS, ...s.settings }, roster: s.roster, history: s.history };
      }
    } catch { /* no local app behind this page */ }
  }
  return loadLocal();
}

// Saves go one at a time; if several changes arrive meanwhile, only the latest is sent next.
let inflight = null, queued = null;
async function drain() {
  let ok = true;
  while (queued) {
    const body = queued; queued = null;
    try {
      const r = await fetch('/api/state', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-WLC': '1' }, body });
      if (!r.ok) ok = false; else mode.info = { ...mode.info, savedAt: (await r.json()).savedAt };
    } catch { ok = false; }
  }
  inflight = null;
  return ok;
}
/** Resolves true when saved. */
export function save(state) {
  if (mode.kind !== 'db') return Promise.resolve(saveLocal(state));
  queued = JSON.stringify({ settings: state.settings, roster: state.roster, history: state.history });
  if (!inflight) inflight = drain();
  return inflight;
}
/** Stops the local app (db mode only). */
export async function quit() {
  if (mode.kind !== 'db') return false;
  try { await inflight; await fetch('/api/quit', { method: 'POST', headers: { 'X-WLC': '1' } }); return true; } catch { return false; }
}

export function backupText(state) {
  return JSON.stringify({ app: 'worklog-checker', version: 1, savedAt: new Date().toISOString(), settings: state.settings, roster: state.roster, history: state.history }, null, 1);
}
export function parseBackup(text) {
  const b = JSON.parse(text);
  if (!b || b.app !== 'worklog-checker' || !Array.isArray(b.roster) || !Array.isArray(b.history)) throw new Error('This is not a Worklog Checker backup file.');
  return { settings: { ...DEFAULT_SETTINGS, ...(b.settings || {}) }, roster: b.roster, history: b.history };
}
