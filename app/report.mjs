// Export-Paket: sammelt Daten fuer einen Zeitraum und erzeugt Dateien (CSV/JSON + HTML-Bericht).
import { COLS, toCsv, summarize, recurring, fmtDate, num, docFileName, setOwnIbans } from './public/shared.mjs';
import * as F from './fetchers.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }));
const safe = (s) => String(s || 'x').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40);

function table(cols, rows, fmt) {
  return toCsvOrJson(cols, rows, fmt);
}
function toCsvOrJson(cols, rows, fmt) {
  if (fmt === 'json') return JSON.stringify(rows.map((r) => Object.fromEntries(cols.map((c) => [c.label, c.get(r) ?? null]))), null, 2);
  return toCsv(cols, rows, fmt === 'csv-intl' ? 'intl' : 'de');
}

/**
 * opts: { from, to, format: 'csv-de'|'csv-intl'|'json', accounts: [ids]|'all'|[], accountTx, depotTx, positions, orders,
 *         documents, docsNoAds, history, report }
 */
// tr: Übersetzer für den HTML-Bericht (UTF-8, volle Sprache); ohne = deutsch. Dateinamen und CSV bleiben deutsch.
export async function buildExport(cd, opts, { rules, history, onProgress = () => {}, tr }) {
  const { from, to } = opts;
  const ext = opts.format === 'json' ? 'json' : 'csv';
  const files = [];
  const rep = { accounts: [], depots: [], docs: 0, docsFailed: 0 };

  if (opts.accountTx || opts.report) {
    const accounts = await F.fetchAccounts(cd);
    setOwnIbans(accounts.map((a) => a.account?.iban));
    const pick = opts.accounts === 'all' || !Array.isArray(opts.accounts) || !opts.accounts.length
      ? accounts : accounts.filter((a) => opts.accounts.includes(a.accountId));
    for (const a of pick) {
      onProgress('Kontoumsätze ' + (a.account?.accountDisplayId || ''));
      const tx = await F.fetchAccountTx(cd, a.accountId, { from, to, state: 'BOTH' });
      const label = `${a.account?.accountType?.text || 'Konto'} ${a.account?.accountDisplayId || ''}`.trim();
      rep.accounts.push({ label, iban: a.account?.iban, balance: num(a.balance), unit: a.balance?.unit, tx, sum: summarize(tx.filter((t) => t.bookingStatus !== 'NOTBOOKED'), rules), rec: recurring(tx) });
      if (opts.accountTx) files.push({ name: `konto_${safe(a.account?.accountDisplayId || a.accountId)}_umsaetze.${ext}`, data: table(COLS.accountTx(rules), tx, opts.format) });
    }
  }

  if (opts.depotTx || opts.positions || opts.orders || opts.report) {
    const depots = await F.fetchDepots(cd);
    for (const d of depots) {
      const id = safe(d.depotDisplayId || d.depotId);
      const dep = { label: `Depot ${d.depotDisplayId || ''}`.trim(), positions: [], tx: [], orders: [] };
      if (opts.positions || opts.report) {
        onProgress('Depotbestand ' + id);
        dep.positions = await F.fetchPositions(cd, d.depotId);
        if (opts.positions) files.push({ name: `depot_${id}_bestand_${new Date().toISOString().slice(0, 10)}.${ext}`, data: table(COLS.positions(), dep.positions, opts.format) });
      }
      if (opts.depotTx || opts.report) {
        onProgress('Depotumsätze ' + id);
        dep.tx = await F.fetchDepotTx(cd, d.depotId, { from, to });
        if (opts.depotTx) files.push({ name: `depot_${id}_umsaetze.${ext}`, data: table(COLS.depotTx(), dep.tx, opts.format) });
      }
      if (opts.orders) {
        onProgress('Orders ' + id);
        dep.orders = await F.fetchOrders(cd, d.depotId, { from, to });
        files.push({ name: `depot_${id}_orders.${ext}`, data: table(COLS.orders(), dep.orders, opts.format) });
      }
      rep.depots.push(dep);
    }
  }

  if (opts.history && history?.length) {
    const rows = history.filter((x) => (!from || x.d >= from) && (!to || x.d <= to));
    files.push({ name: `vermoegensverlauf.${ext}`, data: table(COLS.history(), rows, opts.format) });
  }

  if (opts.documents) {
    onProgress('Postbox');
    let docs = await F.fetchDocumentList(cd, { from, to });
    if (opts.docsNoAds) docs = docs.filter((d) => !d.advertisement);
    docs = docs.slice(0, 300);
    for (const d of docs) {
      const r = await F.fetchDocument(cd, d);
      if (!r) { rep.docsFailed++; continue; }
      files.push({ name: `postbox/${docFileName(d, r.ext)}`, data: r.buf });
      rep.docs++;
    }
  }

  if (opts.report) files.unshift({ name: 'bericht.html', data: reportHtml(opts, rep, tr) });
  return { files, rep };
}

function reportHtml(opts, rep, tr) {
  tr ||= { tx: (s) => s, locale: 'de-DE', lang: 'de' };
  const T = (s) => esc(tr.tx(s));
  const eur = (n) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString(tr.locale, { style: 'currency', currency: 'EUR' }));
  const fd = (d) => fmtDate(d, tr.locale);
  const period = (fd(opts.from) || tr.tx('Beginn')) + ' – ' + (fd(opts.to) || tr.tx('heute'));
  const row = (cells, tag = 'td') => '<tr>' + cells.map(([v, cls]) => '<' + tag + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</' + tag + '>').join('') + '</tr>';
  const sec = [];
  for (const a of rep.accounts) {
    const s = a.sum;
    const saldo = T(`aktueller Saldo ${eur(a.balance)}`);
    let h = `<h2>${esc(a.label)}</h2><p class="m">${esc(a.iban || '')} · ${saldo}</p>`;
    h += '<table class="k">' + row([[T('Eingänge')], [eur(s.in), 'r p']]) + row([[T('Ausgänge')], [eur(s.out), 'r n']]) + row([[T('Saldo im Zeitraum')], [eur(s.net), 'r']], 'th') + row([[T('Anzahl Buchungen')], [s.count, 'r']]) + '</table>';
    h += '\n<h3>' + T('Monate') + '</h3><table>' + row([[T('Monat')], [T('Eingänge'), 'r'], [T('Ausgänge'), 'r'], [T('Saldo'), 'r']], 'th')
      + s.months.map((m) => row([[esc(m.month)], [eur(m.in), 'r'], [eur(m.out), 'r'], [eur(m.in + m.out), 'r']])).join('') + '</table>';
    h += '\n<h3>' + T('Kategorien') + '</h3><table>' + row([[T('Kategorie')], [T('Anzahl'), 'r'], [T('Summe'), 'r']], 'th')
      + s.categories.map((c) => row([[T(c.cat)], [c.count, 'r'], [eur(c.sum), 'r']])).join('') + '</table>';
    if (a.rec.length) {
      h += '\n<h3>' + T('Wiederkehrende Zahlungen') + '</h3><table>' + row([[T('Empfänger')], [T('Rhythmus')], [T('Betrag'), 'r'], [T('pro Monat'), 'r'], [T('zuletzt')]], 'th')
        + a.rec.map((r) => row([[esc(r.name)], [T(r.interval)], [eur(r.amount), 'r'], [eur(r.perMonth), 'r'], [fd(r.last)]])).join('')
        + '<tr><th colspan="3">' + T('Summe pro Monat') + '</th><th class="r">' + eur(a.rec.reduce((x, r) => x + r.perMonth, 0)) + '</th><th></th></tr></table>';
    }
    sec.push(h);
  }
  for (const d of rep.depots) {
    const val = d.positions.reduce((s, p) => s + (num(p.currentValue) || 0), 0), buy = d.positions.reduce((s, p) => s + (num(p.purchaseValue) || 0), 0);
    const buys = d.tx.filter((t) => /BUY|KAUF/i.test(JSON.stringify(t.transactionType || ''))), sells = d.tx.filter((t) => /SELL|VERKAUF/i.test(JSON.stringify(t.transactionType || '')));
    const sumOf = (xs) => eur(xs.reduce((s, t) => s + Math.abs(num(t.transactionValue) || 0), 0));
    let h = `<h2>${T(d.label)}</h2><table class="k">` + row([[T('Depotwert (heute)')], [eur(val), 'r']]) + row([[T('Einstandswert')], [eur(buy), 'r']]) + row([[T('Gewinn/Verlust (unrealisiert)')], [eur(val - buy), 'r']], 'th')
      + row([[T('Käufe im Zeitraum')], [`${buys.length} · ${sumOf(buys)}`, 'r']]) + row([[T('Verkäufe im Zeitraum')], [`${sells.length} · ${sumOf(sells)}`, 'r']]) + '</table>';
    if (d.positions.length) {
      h += '\n<h3>' + T('Bestand') + '</h3><table>' + row([[T('Wertpapier')], [T('Stück'), 'r'], [T('Wert'), 'r'], [T('G/V'), 'r']], 'th')
        + d.positions.map((p) => row([[esc(p.instrument?.name || p.wkn)], [esc(p.quantity?.value), 'r'], [eur(num(p.currentValue)), 'r'], [eur(num(p.profitLossPurchaseAbs)), 'r']])).join('') + '</table>';
    }
    sec.push(h);
  }
  if (opts.documents) sec.push('<h2>Postbox</h2><p>' + (rep.docsFailed ? T(`${rep.docs} Dokument(e) exportiert, ${rep.docsFailed} nicht abrufbar.`) : T(`${rep.docs} Dokument(e) exportiert.`)) + '</p>');
  const created = T(`erstellt ${new Date().toLocaleString(tr.locale, { timeZone: process.env.TZ || 'Europe/Berlin' })}`);
  // feste Texte außerhalb des HTML-Templates, damit scripts/i18n-scan.mjs sie findet
  const L = { title: T('Kontolupe Bericht'), h1: T('comdirect Bericht'), period: T('Zeitraum:'), note: T('Kategorien und wiederkehrende Zahlungen werden automatisch per Regeln erkannt und sind ohne Gewähr.') };
  const lang = esc(tr.lang || 'de');
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>${L.title} ${esc(period)}</title>
<style>body{font:14px/1.45 system-ui,Segoe UI,sans-serif;max-width:900px;margin:30px auto;padding:0 16px;color:#16201b}h1{color:#0b6b4b}h2{margin-top:34px;border-bottom:2px solid #0b6b4b;padding-bottom:4px}
table{border-collapse:collapse;width:100%;margin:8px 0 16px}td,th{padding:5px 8px;border-bottom:1px solid #dfe5e0;text-align:left}.r{text-align:right;font-variant-numeric:tabular-nums}.k{max-width:460px}.m{color:#5d6b63}.p{color:#117a45}.n{color:#c62828}
@media print{body{margin:0}h2{break-before:auto}table{break-inside:auto}}</style></head><body>
<h1>${L.h1}</h1><p class="m">${L.period} <b>${esc(period)}</b> · ${created}</p>
${sec.join('\n')}
<p class="m" style="margin-top:40px">${L.note}</p></body></html>`;
}
