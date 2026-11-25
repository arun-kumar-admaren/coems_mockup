// Test harness for the preview browser. Like the real app, but:
//  - its database is in a temporary folder (never your real Documents\WorklogChecker),
//  - it also serves the two real October files at /__test/... so they can be loaded in the page.
// Run through .claude/launch.json ("worklog-checker-app"), or: node scripts/dev-app.mjs
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../server/db.mjs';
import { createAppServer } from '../server/http.mjs';

const port = Number(process.env.WLC_PORT || 4181);
const dataDir = process.env.WLC_DATA_DIR || join(tmpdir(), 'wlc-dev-data');
mkdirSync(dataDir, { recursive: true });
const dl = join(homedir(), 'Downloads');
const files = {
  '/__test/timebutler.pdf': [process.env.WLC_TB_PDF || join(dl, 'Timebutler - Vacation and absence planner and work time tracking for your employees and colleagues_.pdf'), 'application/pdf'],
  '/__test/coems.xlsx': [process.env.WLC_COEMS_XLSX || join(dl, 'Worklog_Group_Worklog_UES_01_10_2026_31_10_2026.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
};
const store = createStore(dataDir);
const server = createAppServer({ store, htmlPath: new URL('../dist/Worklog-Checker.html', import.meta.url), onQuit: () => { store.close(); process.exit(0); } });
const appHandler = server.listeners('request')[0];
server.removeAllListeners('request');
server.on('request', (req, res) => {
  const f = files[req.url.split('?')[0]];
  if (f && existsSync(f[0])) { res.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': 'no-store' }); return res.end(readFileSync(f[0])); }
  return appHandler(req, res);
});
server.listen(port, '127.0.0.1', () => console.log(`test app on http://localhost:${port}  database: ${store.path}`));
