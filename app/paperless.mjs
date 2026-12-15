// Paperless-ngx REST-API (Token-Authentifizierung), ohne Abhaengigkeiten.
// Keine feste API-Version im Accept-Header: Paperless nimmt dann seine Standardversion. Eine fest
// eingetragene Version lehnen neuere Paperless-Versionen mit HTTP 406 ab, sobald sie sie nicht mehr
// unterstuetzen (z. B. version=5 ab Paperless-ngx 2.x mit API 9/10). Die genutzten Felder (id, name,
// Upload) sind in allen Versionen gleich.
import http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';

/** cfg: { url, token, ca (PEM, optional), insecure } */
function request(cfg, method, path, { body, headers = {} } = {}) {
  const base = new URL(String(cfg.url || '').replace(/\/+$/, '') + '/');
  if (!/^https?:$/.test(base.protocol)) throw new Error('Paperless-URL muss mit http:// oder https:// beginnen.');
  const u = new URL(path.replace(/^\//, ''), base);
  const mod = u.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const req = mod.request(u, {
      method, headers: { Accept: 'application/json', Authorization: `Token ${cfg.token}`, ...headers, ...(body ? { 'Content-Length': body.length } : {}) },
      timeout: 60000, ...(u.protocol === 'https:' ? { ca: cfg.ca ? [cfg.ca] : undefined, rejectUnauthorized: !cfg.insecure } : {}),
    }, (res) => {
      const chunks = []; res.on('data', (c) => chunks.push(c));
      res.on('end', () => { const txt = Buffer.concat(chunks).toString('utf8'); let json = null; try { json = JSON.parse(txt); } catch {} resolve({ status: res.statusCode, json, txt }); });
    });
    req.on('timeout', () => req.destroy(new Error('Zeitüberschreitung bei Paperless')));
    req.on('error', (e) => reject(new Error('Paperless nicht erreichbar: ' + (e.code === 'SELF_SIGNED_CERT_IN_CHAIN' || e.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ? 'Zertifikat nicht vertrauenswürdig (CA hinterlegen)' : e.message))));
    if (body) req.write(body);
    req.end();
  });
}

export async function testPaperless(cfg) {
  const r = await request(cfg, 'GET', '/api/tags/?page_size=1');
  if (r.status === 401 || r.status === 403) throw new Error('Paperless lehnt das Token ab (HTTP ' + r.status + ').');
  if (r.status !== 200) throw new Error('Paperless antwortet mit HTTP ' + r.status + (r.status === 406 ? ' (API-Version nicht unterstützt)' : ''));
  return { ok: true, tags: r.json?.count ?? null };
}

/** ID eines Tags/Dokumenttyps/Korrespondenten per Name holen oder anlegen. onCreate(name) wird nur bei Neuanlage gerufen. */
export async function ensureNamed(cfg, kind, name, cache = new Map(), onCreate) {
  const k = kind + '|' + name.toLowerCase();
  if (cache.has(k)) return cache.get(k);
  const r = await request(cfg, 'GET', `/api/${kind}/?name__iexact=${encodeURIComponent(name)}`);
  if (r.status !== 200) throw new Error(`Paperless ${kind}: HTTP ${r.status}`);
  let id = r.json?.results?.[0]?.id;
  if (!id) {
    const body = Buffer.from(JSON.stringify({ name, matching_algorithm: 0 }), 'utf8');
    const c = await request(cfg, 'POST', `/api/${kind}/`, { body, headers: { 'Content-Type': 'application/json' } });
    if (c.status !== 201 && c.status !== 200) throw new Error(`Paperless ${kind} anlegen: HTTP ${c.status} ${c.txt.slice(0, 150)}`);
    id = c.json?.id;
    if (onCreate) onCreate(name);
  }
  cache.set(k, id);
  return id;
}

/** Dokument hochladen; liefert die Task-ID von Paperless. */
export async function uploadDocument(cfg, { buf, filename, mime = 'application/pdf', title, created, tags = [], documentType, correspondent }) {
  const bnd = '----cd' + crypto.randomBytes(12).toString('hex');
  const parts = [];
  const field = (name, value) => parts.push(Buffer.from(`--${bnd}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`, 'utf8'));
  parts.push(Buffer.from(`--${bnd}\r\nContent-Disposition: form-data; name="document"; filename="${String(filename).replace(/["\r\n]/g, '')}"\r\nContent-Type: ${mime}\r\n\r\n`, 'utf8'), buf, Buffer.from('\r\n'));
  if (title) field('title', title);
  if (created) field('created', created);
  for (const t of tags) if (t) field('tags', t);
  if (documentType) field('document_type', documentType);
  if (correspondent) field('correspondent', correspondent);
  parts.push(Buffer.from(`--${bnd}--\r\n`));
  const r = await request(cfg, 'POST', '/api/documents/post_document/', { body: Buffer.concat(parts), headers: { 'Content-Type': `multipart/form-data; boundary=${bnd}` } });
  if (r.status !== 200) throw new Error(`Upload abgelehnt (HTTP ${r.status}): ${r.txt.slice(0, 200)}`);
  return typeof r.json === 'string' ? r.json : r.txt.replace(/"/g, '');
}

/** ID eines Tags/Dokumenttyps/Korrespondenten per Name, ohne anzulegen (null, wenn es ihn nicht gibt). */
export async function findNamed(cfg, kind, name) {
  const r = await request(cfg, 'GET', `/api/${kind}/?name__iexact=${encodeURIComponent(name)}`);
  if (r.status !== 200) throw new Error(`Paperless ${kind}: HTTP ${r.status}`);
  return r.json?.results?.[0]?.id ?? null;
}

/** Alle Eintraege einer Liste seitenweise holen (hoechstens maxPages Seiten). */
async function listAll(cfg, path, maxPages = 10) {
  const out = [];
  let next = path + (path.includes('?') ? '&' : '?') + 'page_size=100';
  for (let i = 0; next && i < maxPages; i++) {
    const r = await request(cfg, 'GET', next);
    if (r.status !== 200) throw new Error(`Paperless ${path.split('?')[0]}: HTTP ${r.status}`);
    out.push(...(r.json?.results || []));
    // "next" ist eine absolute URL des Servers; nur Pfad und Query uebernehmen (Paperless hinter Proxy liefert evtl. einen anderen Host)
    const n = r.json?.next; if (!n) break;
    const u = new URL(n, 'http://x'); next = u.pathname.replace(/^.*?\/api\//, '/api/') + u.search;
  }
  return out;
}

/** id -> Name fuer tags, document_types oder correspondents. */
export async function nameMap(cfg, kind) {
  return new Map((await listAll(cfg, `/api/${kind}/`, 20)).map((o) => [o.id, o.name]));
}

/** Dokumente mit allen angegebenen Tag-IDs (nur Metadaten, kein Inhalt). */
export async function listDocumentsByTags(cfg, tagIds) {
  return listAll(cfg, `/api/documents/?tags__id__all=${tagIds.map(Number).join(',')}&ordering=created&fields=id,title,created,tags,document_type,correspondent`);
}

/**
 * Gespeicherte Ansicht (Seitenleiste) mit Filter „hat alle Tags“ anlegen, falls es keine mit diesem Namen gibt.
 * rule_type 6 = FILTER_HAS_TAGS_ALL. show_* nur fuer API < 10, neuere Versionen werten sie als Sichtbarkeits-Einstellung.
 */
export async function ensureSavedView(cfg, name, tagIds, onCreate) {
  const all = await listAll(cfg, '/api/saved_views/', 5);
  if (all.some((v) => String(v.name).toLowerCase() === name.toLowerCase())) return false;
  const body = Buffer.from(JSON.stringify({ name, sort_field: 'created', sort_reverse: true, show_on_dashboard: false, show_in_sidebar: true,
    filter_rules: tagIds.map((id) => ({ rule_type: 6, value: String(id) })) }), 'utf8');
  const r = await request(cfg, 'POST', '/api/saved_views/', { body, headers: { 'Content-Type': 'application/json' } });
  if (r.status !== 201 && r.status !== 200) throw new Error(`Paperless Ansicht anlegen: HTTP ${r.status} ${r.txt.slice(0, 150)}`);
  if (onCreate) onCreate(name);
  return true;
}
