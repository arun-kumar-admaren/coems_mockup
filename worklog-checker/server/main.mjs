// Starts the Worklog Checker: the database, the local server, and (with --open) your browser.
//   node server/main.mjs --open
// Environment: WLC_DATA_DIR (default Documents\WorklogChecker), WLC_PORT (default 47831).
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createStore } from './db.mjs';
import { createAppServer, APP_ID } from './http.mjs';

const port = Number(process.env.WLC_PORT || 47831);
const dataDir = process.env.WLC_DATA_DIR || join(homedir(), 'Documents', 'WorklogChecker');
const open = process.argv.includes('--open');
const url = `http://localhost:${port}`;
const htmlPath = new URL('../dist/Worklog-Checker.html', import.meta.url);

function openBrowser() {
  if (process.platform === 'win32') spawn('cmd.exe', ['/c', 'start', '""', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
}

let store;
try { store = createStore(dataDir); } catch (e) {
  console.error(`Could not open the database in ${dataDir}\n${e.message}`);
  process.exit(1);
}
const stop = () => { try { store.close(); } catch { /* already closed */ } process.exit(0); };
const server = createAppServer({ store, htmlPath, onQuit: stop });

server.on('error', async (e) => {
  if (e.code !== 'EADDRINUSE') { console.error(e.message); process.exit(1); }
  // already running? then just show it
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/ping`, { signal: AbortSignal.timeout(1500) });
    if ((await r.json()).app === APP_ID) { console.log(`Worklog Checker is already running at ${url}`); if (open) openBrowser(); store.close(); return process.exit(0); }
  } catch { /* not ours */ }
  console.error(`Port ${port} is used by another program. Set WLC_PORT to a free port and start again.`);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Worklog Checker is running at ${url}`);
  console.log(`Database: ${store.path}`);
  console.log('Close this window, or use "Quit" in the app, to stop it.');
  if (open) openBrowser();
});
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
