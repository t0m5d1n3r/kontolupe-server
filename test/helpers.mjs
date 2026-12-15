// Shared helpers for the integration tests: start a throw-away server in demo mode.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';

export const APP = new URL('../app/', import.meta.url);
export const PASS = 'Owner-Passphrase-123!';

const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

export async function startServer(extraEnv = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-test-'));
  const port = await freePort();
  const srv = spawn(process.execPath, [new URL('server.mjs', APP).pathname.replace(/^\/([A-Za-z]:)/, '$1')], {
    env: { ...process.env, TLS: 'off', PORT: String(port), DATA_DIR: dir, DEMO_MODE: 'true', ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = ''; srv.stdout.on('data', (d) => (logs += d)); srv.stderr.on('data', (d) => (logs += d));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base + '/healthz')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  return {
    base, dir, logs: () => logs,
    stop() { srv.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} },
    client: (ua) => client(base, ua),
    async setupOwner() {
      const setupToken = fs.readFileSync(path.join(dir, 'setup-token'), 'utf8').trim();
      const r = await client(base)('POST', '/api/setup', { setupToken, passphrase: PASS });
      if (r.status !== 200) throw new Error('setup failed: ' + JSON.stringify(r.j));
    },
  };
}

export function client(base, ua = 'node-test') {
  let cookie = '', csrf = '';
  return async (method, p, body) => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie, ...(csrf ? { 'X-CSRF-Token': csrf } : {}), Origin: base, 'User-Agent': ua }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const txt = await r.text(); let j = {}; try { j = JSON.parse(txt); } catch {}
    if (j.csrf) csrf = j.csrf;
    return { status: r.status, j, txt };
  };
}

// tiny check collector: prints failures, sets a non-zero exit code
export function checker() {
  let ok = 0, bad = 0;
  const t = (name, cond, info) => { if (cond) ok++; else { bad++; console.log('FAIL', name, JSON.stringify(info)?.slice(0, 400)); } };
  t.done = () => { console.log(`OK ${ok}  FAIL ${bad}`); if (bad) process.exitCode = 1; };
  return t;
}

// Fake Paperless-ngx (wie 2.x: nur API-Version 9/10, Token-Auth, seitenweise Listen).
// Hochgeladene Dokumente landen mit Titel und Tags in der Dokumentliste.
export async function fakePaperless(token = 'TESTTOKEN') {
  const http = await import('node:http');
  const objs = { tags: [], document_types: [], correspondents: [], saved_views: [] }; const docs = []; const uploads = []; let nid = 1;
  const page = (u, list) => {
    const size = Number(u.searchParams.get('page_size')) || 25, p = Number(u.searchParams.get('page')) || 1;
    const nxt = new URL(u.href); nxt.searchParams.set('page', String(p + 1));
    return { count: list.length, next: p * size < list.length ? 'http://paperless.internal' + nxt.pathname + nxt.search : null, results: list.slice((p - 1) * size, p * size) };
  };
  const srv = http.createServer((req, res) => {
    const out = (st, j) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(j)); };
    if (req.headers.authorization !== 'Token ' + token) return out(401, {});
    const ver = /version=(\d+)/.exec(req.headers.accept || '')?.[1]; if (ver && !['9', '10'].includes(ver)) return out(406, { detail: 'Invalid version in Accept header.' });
    const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
      const u = new URL(req.url, 'http://x'); const m = u.pathname.match(/^\/api\/(tags|document_types|correspondents|saved_views)\/$/);
      if (m && req.method === 'GET') { const n = u.searchParams.get('name__iexact'); return out(200, page(u, n ? objs[m[1]].filter((o) => o.name.toLowerCase() === n.toLowerCase()) : objs[m[1]])); }
      if (m && req.method === 'POST') { const o = { id: nid++, ...JSON.parse(Buffer.concat(chunks)) }; objs[m[1]].push(o); return out(201, o); }
      if (u.pathname === '/api/documents/' && req.method === 'GET') {
        const all = (u.searchParams.get('tags__id__all') || '').split(',').filter(Boolean).map(Number);
        return out(200, page(u, docs.filter((d) => all.every((t) => d.tags.includes(t)))));
      }
      if (u.pathname === '/api/documents/post_document/') {
        const body = Buffer.concat(chunks).toString('latin1'); uploads.push(body);
        const f = (n) => [...body.matchAll(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`, 'g'))].map((x) => Buffer.from(x[1], 'latin1').toString('utf8'));
        docs.push({ id: nid++, title: f('title')[0] || '', created: f('created')[0] || '', tags: f('tags').map(Number), document_type: Number(f('document_type')[0]) || null, correspondent: Number(f('correspondent')[0]) || null });
        return out(200, 'task-' + uploads.length);
      }
      out(404, {});
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const add = (kind, name) => { const o = { id: nid++, name }; objs[kind].push(o); return o.id; };
  return { url: `http://127.0.0.1:${srv.address().port}`, objs, docs, uploads, add, close: () => srv.close() };
}
