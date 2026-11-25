// Small local server for testing the built page in the browser pane.
// Serves dist/Worklog-Checker.html at "/" and, for testing only, the two files named in WLC_TB_PDF / WLC_COEMS_XLSX
// at /__test/timebutler.pdf and /__test/coems.xlsx (nothing else on disk is reachable).
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const port = Number(process.env.PORT || 4180);
const dl = join(homedir(), 'Downloads');
const files = {
  '/__test/timebutler.pdf': [process.env.WLC_TB_PDF || join(dl, 'Timebutler - Vacation and absence planner and work time tracking for your employees and colleagues_.pdf'), 'application/pdf'],
  '/__test/coems.xlsx': [process.env.WLC_COEMS_XLSX || join(dl, 'Worklog_Group_Worklog_UES_01_10_2026_31_10_2026.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
};
createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(readFileSync(new URL('../dist/Worklog-Checker.html', import.meta.url)));
  }
  const f = files[url];
  if (f && existsSync(f[0])) {
    res.writeHead(200, { 'Content-Type': f[1], 'Cache-Control': 'no-store' });
    return res.end(readFileSync(f[0]));
  }
  res.writeHead(404); res.end('not found');
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
