import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../server/db.mjs';
import { createAppServer } from '../server/http.mjs';

async function withServer(fn, { html = '<!doctype html><title>t</title>', maxBody } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wlc-srv-'));
  const htmlPath = join(dir, 'page.html');
  if (html !== null) writeFileSync(htmlPath, html);
  const store = createStore(join(dir, 'data'));
  let quit = 0;
  const server = createAppServer({ store, htmlPath, onQuit: () => { quit++; }, maxBody });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try { await fn({ base: `http://localhost:${port}`, port, store, quits: () => quit }); }
  finally { await new Promise((r) => server.close(r)); store.close(); rmSync(dir, { recursive: true, force: true }); }
}
const person = (id, name) => ({ id, name, include: true, firstName: '', email: '', tbName: '', state: '', workDays: [1, 2, 3, 4, 5], startDate: '', endDate: '', notes: '', leave: [] });
const state = () => ({ settings: { defaultState: 'HH' }, roster: [person('p1', 'Anna Schmidt')], history: [] });
const put = (base, body, headers = {}) => fetch(`${base}/api/state`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-WLC': '1', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
/** A request with a Host header of our choosing (fetch does not allow that). */
const raw = (port, path, headers) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path, headers }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
  req.on('error', reject); req.end();
});

test('serves the page with a policy that only lets it talk to this server', () => withServer(async ({ base }) => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.match(r.headers.get('content-security-policy'), /connect-src 'self'/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.match(await r.text(), /<title>t<\/title>/);
}));
test('says so when the page has not been built', () => withServer(async ({ base }) => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 503);
  assert.match(await r.text(), /npm run build/);
}, { html: null }));

test('state starts empty, is saved, and is what the database holds', () => withServer(async ({ base, store }) => {
  const empty = await (await fetch(`${base}/api/state`)).json();
  assert.deepEqual([empty.settings, empty.roster, empty.history], [{}, [], []]);
  assert.equal(empty.info.dbPath, store.path);
  const r = await put(base, state());
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
  const back = await (await fetch(`${base}/api/state`)).json();
  assert.equal(back.roster[0].name, 'Anna Schmidt');
  assert.equal(back.settings.defaultState, 'HH');
  assert.equal(store.load().roster.length, 1); // really in the database
}));

test('writes need the app header and a same-site origin', () => withServer(async ({ base, store }) => {
  assert.equal((await put(base, state(), { 'X-WLC': '' })).status, 403);
  assert.equal((await put(base, state(), { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await fetch(`${base}/api/quit`, { method: 'POST' })).status, 403);
  assert.equal(store.load().roster.length, 0); // nothing changed
  assert.equal((await put(base, state(), { Origin: base })).status, 200); // the page's own origin is fine
}));

test('requests addressed to any other host name are refused', () => withServer(async ({ port }) => {
  assert.equal(await raw(port, '/api/state', { Host: `localhost:${port}` }), 200);
  assert.equal(await raw(port, '/api/state', { Host: `evil.example:${port}` }), 403);
  assert.equal(await raw(port, '/api/state', { Host: `localhost:${port + 1}` }), 403);
  assert.equal(await raw(port, '/', { Host: 'attacker.test' }), 403);
}));

test('bad bodies are refused with a reason and change nothing', () => withServer(async ({ base, store }) => {
  await put(base, state());
  const notJson = await put(base, '{nope');
  assert.equal(notJson.status, 400);
  assert.match((await notJson.json()).error, /JSON/);
  const noId = await put(base, { settings: {}, roster: [{ name: 'No id' }], history: [] });
  assert.equal(noId.status, 400);
  assert.match((await noId.json()).error, /id and a name/);
  assert.equal(store.load().roster[0].name, 'Anna Schmidt');
}));

test('a body over the size limit is refused', () => withServer(async ({ base }) => {
  const big = { settings: { filler: 'x'.repeat(5000) }, roster: [], history: [] };
  const r = await put(base, big);
  assert.equal(r.status, 413);
}, { maxBody: 1000 }));

test('ping, unknown paths and wrong methods', () => withServer(async ({ base }) => {
  assert.deepEqual(await (await fetch(`${base}/api/ping`)).json(), { ok: true, app: 'worklog-checker' });
  assert.equal((await fetch(`${base}/nothing`)).status, 404);
  assert.equal((await fetch(`${base}/api/state`, { method: 'DELETE', headers: { 'X-WLC': '1' } })).status, 405);
  assert.equal((await fetch(`${base}/`, { method: 'POST', headers: { 'X-WLC': '1' } })).status, 405);
}));

test('quit asks the program to stop', () => withServer(async ({ base, quits }) => {
  const r = await fetch(`${base}/api/quit`, { method: 'POST', headers: { 'X-WLC': '1' } });
  assert.equal(r.status, 200);
  await new Promise((res) => setTimeout(res, 300));
  assert.equal(quits(), 1);
}));
