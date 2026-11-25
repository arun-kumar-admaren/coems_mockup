/*
 * What the app remembers between visits: settings, the people list and the saved checks.
 * It lives in this browser only (localStorage). The backup file is the way to move it or keep a copy.
 */
import { DEFAULT_SETTINGS } from './check.js';

const KEYS = { settings: 'wlc.settings.v1', roster: 'wlc.roster.v1', history: 'wlc.history.v1' };

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
export function load() {
  return {
    settings: { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) },
    roster: read(KEYS.roster, []),
    history: read(KEYS.history, []),
  };
}
/** Returns false when the browser refused (private window, storage full). */
export function save(state) {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
    localStorage.setItem(KEYS.roster, JSON.stringify(state.roster));
    localStorage.setItem(KEYS.history, JSON.stringify(state.history));
    return true;
  } catch { return false; }
}
export function backupText(state) {
  return JSON.stringify({ app: 'worklog-checker', version: 1, savedAt: new Date().toISOString(), settings: state.settings, roster: state.roster, history: state.history }, null, 1);
}
export function parseBackup(text) {
  const b = JSON.parse(text);
  if (!b || b.app !== 'worklog-checker' || !Array.isArray(b.roster) || !Array.isArray(b.history)) throw new Error('This is not a Worklog Checker backup file.');
  return { settings: { ...DEFAULT_SETTINGS, ...(b.settings || {}) }, roster: b.roster, history: b.history };
}
