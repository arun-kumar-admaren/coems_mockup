/*
 * The local web server: serves the page and saves/loads the app's data through the database.
 * It only listens on this computer (127.0.0.1), checks the Host and Origin of every request, and refuses
 * changes that do not carry the app's own header, so another website open in your browser cannot read or change your data.
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

export const APP_ID = 'worklog-checker';
const MAX_BODY = 20 * 1024 * 1024;

// the page only talks to this server: no outside address can be contacted from it
const CSP = [
  "default-src 'none'", "script-src 'unsafe-inline' blob:", "worker-src blob:", "style-src 'unsafe-inline'",
  "connect-src 'self' blob:", "img-src 'self' data: blob:", "font-src data: blob:", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');

/**
 * @param {{ store: ReturnType<import('./db.mjs').createStore>, htmlPath: string|URL, onQuit?: () => void, maxBody?: number }} opts
 */
export function createAppServer({ store, htmlPath, onQuit = () => {}, maxBody = MAX_BODY }) {
  const send = (res, status, body, type = 'application/json; charset=utf-8', extra = {}) => {
    const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
    res.end(data);
  };
  const fail = (res, status, message) => send(res, status, { error: message });

  function readBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0, over = false;
      req.on('data', (c) => {
        if (over) return; // keep draining so the answer can be delivered
        size += c.length;
        if (size > maxBody) { over = true; chunks.length = 0; reject(Object.assign(new Error('That is too much data to save.'), { status: 413 })); } else chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const port = server.address().port;
      // 1. only requests addressed to this computer (stops DNS-rebinding tricks)
      const host = /^(localhost|127\.0\.0\.1):(\d+)$/.exec(req.headers.host || '');
      if (!host || Number(host[2]) !== port) return fail(res, 403, 'Wrong host.');
      // 2. a page from another site is never allowed to write
      const writes = req.method !== 'GET' && req.method !== 'HEAD';
      if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) return fail(res, 403, 'Wrong origin.');
      if (writes && req.headers['x-wlc'] !== '1') return fail(res, 403, 'Missing app header.');

      if (url.pathname === '/' || url.pathname === '/index.html') {
        if (req.method !== 'GET') return fail(res, 405, 'Method not allowed.');
        let html;
        try { html = readFileSync(htmlPath); } catch { return send(res, 503, 'The app page has not been built yet. Run: npm run build', 'text/plain; charset=utf-8'); }
        return send(res, 200, html, 'text/html; charset=utf-8', { 'Content-Security-Policy': CSP });
      }
      if (url.pathname === '/api/ping') return send(res, 200, { ok: true, app: APP_ID });
      if (url.pathname === '/api/state') {
        if (req.method === 'GET') return send(res, 200, { ...store.load(), info: { dbPath: store.path, backupsDir: store.backupsDir, savedAt: store.lastSavedAt() } });
        if (req.method === 'PUT') {
          let state;
          try { state = JSON.parse(await readBody(req)); } catch (e) {
            if (e.status) return send(res, e.status, { error: e.message }, 'application/json; charset=utf-8', { Connection: 'close' });
            return fail(res, 400, 'That is not valid JSON.');
          }
          try { return send(res, 200, { ok: true, ...store.save(state) }); } catch (e) { return fail(res, 400, e.message); }
        }
        return fail(res, 405, 'Method not allowed.');
      }
      if (url.pathname === '/api/quit') {
        if (req.method !== 'POST') return fail(res, 405, 'Method not allowed.');
        send(res, 200, { ok: true });
        return setTimeout(onQuit, 150);
      }
      return fail(res, 404, 'Not found.');
    } catch (e) {
      if (!res.headersSent) fail(res, e.status || 500, e.message || 'Something went wrong.');
    }
  });
  return server;
}
