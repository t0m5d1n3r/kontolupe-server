// Monatsbericht (PDF), Steuer-Paket (ZIP) und Postbox -> Paperless-ngx.
import * as F from './fetchers.mjs';
import { Pdf, COLORS } from './pdf.mjs';
import { summarize, recurring, num, dateOf, counterparty, purpose, categorize, setOwnIbans, docType, docFileName, toCsv, UMBUCHUNG } from './public/shared.mjs';
import { addMonths, monthEnd, monthLabel, budgetStatus, radar, goalStatus, taxSummary, fsaStatus, dividendCalendar, vorabpauschale, costSummary, TAX_GROUPS, txKey, checklistStatus, suggestProfile, PL_YEAR_TAG, PL_PACK_TAG, PL_SEC_TAGS, PL_DOC_TYPES, PL_SPHERES } from './public/insights.mjs';
import { ensureNamed, uploadDocument, findNamed, nameMap, listDocumentsByTags, ensureSavedView } from './paperless.mjs';
import { translatorFor, pdfLang } from './i18n-server.mjs';

// Sprache: ctx.tr (Übersetzer aus i18n-server, z. B. der Sprache des Besitzers); ohne = deutsch.
// PDFs nur in Sprachen, die Helvetica/WinAnsi darstellen kann (siehe pdfLang), sonst Englisch.
const pdfTr = (ctx) => translatorFor(pdfLang(ctx?.tr?.lang || 'de'));
/** Zahlen-/Datumsformat passend zum Übersetzer */
function fmt(tr) {
  const loc = tr?.locale || 'de-DE';
  const eur = (n) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString(loc, { style: 'currency', currency: 'EUR' }));
  const num1 = (n) => Number(n).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const pct = (n) => (n == null || !isFinite(n) ? '–' : (n >= 0 ? '+' : '') + num1(n) + ' %');
  const fmtD = (d) => { const s = String(d || ''); if (!/^\d{4}-\d\d-\d\d/.test(s)) return s; const [y, m, dd] = s.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(loc, { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }); };
  return { eur, pct, num1, fmtD, loc };
}
const tz = () => process.env.TZ || 'Europe/Berlin';
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: tz() }).format(new Date());
const clr = (n) => (n < 0 ? COLORS.RED : n > 0 ? COLORS.GREEN : COLORS.INK);

/** Alle Girokonten-Umsaetze im Zeitraum (gebucht). */
async function loadAll(cd, from, to) {
  const accounts = await F.fetchAccounts(cd);
  setOwnIbans(accounts.map((a) => a.account?.iban));
  const per = [];
  for (const a of accounts) per.push({ a, tx: await F.fetchAccountTx(cd, a.accountId, { from, to, state: 'BOOKED' }) });
  return { accounts, per, tx: per.flatMap((x) => x.tx) };
}
async function loadPositions(cd) {
  const out = [];
  try { for (const d of await F.fetchDepots(cd)) out.push(...(await F.fetchPositions(cd, d.depotId))); } catch { /* kein Depot */ }
  return out;
}

// ---------------- Monatsbericht ----------------
export async function buildMonthlyReport(cd, month, ctx) {
  const { rules, settings = {}, history = [] } = ctx;
  const from = addMonths(month, -12) + '-01', to = monthEnd(month);
  const { accounts, tx } = await loadAll(cd, from, to);
  const positions = await loadPositions(cd);
  const inMonth = (m) => tx.filter((t) => dateOf(t.bookingDate).slice(0, 7) === m && categorize(t, rules) !== UMBUCHUNG);
  const cur = summarize(inMonth(month), rules), prev = summarize(inMonth(addMonths(month, -1)), rules), ly = summarize(inMonth(addMonths(month, -12)), rules);
  const asOf = new Date(to + 'T12:00:00');
  const tr = pdfTr(ctx); const T = tr.tx; const { eur, pct, num1, fmtD } = fmt(tr);
  const mLabel = monthLabel(month, tr.locale);

  const pdf = new Pdf({ tr, title: T(`Monatsbericht ${mLabel}`), footer: ['Kontolupe', T(`Monatsbericht ${mLabel}`), T(`erstellt ${fmtD(today())}`)].join(' · ') });
  pdf.h1(T(`Monatsbericht ${mLabel}`), [T(`${accounts.length} Konto/Konten`), positions.length ? T(`${positions.length} Depotpositionen`) : null, T('Umbuchungen zwischen eigenen Konten sind herausgerechnet')].filter(Boolean).join(' · '));
  const rate = cur.in ? cur.net / cur.in * 100 : null;
  pdf.kpis([
    { label: T('Eingänge'), value: eur(cur.in), sub: T(`Vormonat ${eur(prev.in)}`), color: COLORS.GREEN },
    { label: T('Ausgaben'), value: eur(cur.out), sub: [T(`Vormonat ${eur(prev.out)}`), T(`Vorjahr ${eur(ly.out)}`)].join(' · '), color: COLORS.RED },
    { label: T('Überschuss'), value: eur(cur.net), sub: rate != null ? T(`Sparquote ${pct(rate)}`) : '', color: clr(cur.net) },
  ]);
  const cash = accounts.reduce((s, a) => s + (num(a.balanceEUR) ?? num(a.balance) ?? 0), 0);
  const depot = positions.reduce((s, p) => s + (num(p.currentValue) || 0), 0);
  const hStart = [...history].filter((x) => x.d < month + '-01').pop(), hEnd = [...history].filter((x) => x.d <= to).pop();
  const wealthEnd = hEnd ? hEnd.cash + hEnd.depot : cash + depot;
  const wealthStart = hStart ? hStart.cash + hStart.depot : null;
  pdf.kpis([
    { label: hEnd ? T(`Vermögen (${fmtD(hEnd.d)})`) : T('Vermögen (heute)'), value: eur(wealthEnd), sub: wealthStart != null ? T(`Veränderung im Monat ${eur(wealthEnd - wealthStart)}`) : T('Verlauf: Übersicht regelmäßig öffnen') },
    { label: T('Konten (heute)'), value: eur(cash) },
    { label: T('Depot (heute)'), value: eur(depot), sub: positions.length ? T(`G/V gesamt ${eur(positions.reduce((s, p) => s + (num(p.profitLossPurchaseAbs) || 0), 0))}`) : '' },
  ]);

  pdf.h2(T('Einnahmen und Ausgaben der letzten 12 Monate'));
  const months = []; for (let i = -11; i <= 0; i++) months.push(addMonths(month, i));
  const all = summarize(tx.filter((t) => categorize(t, rules) !== UMBUCHUNG), rules);
  pdf.columns(months.map((m) => { const x = all.months.find((y) => y.month === m) || { in: 0, out: 0 }; return { label: m.slice(5) + '/' + m.slice(2, 4), a: x.in, b: -x.out }; }));
  pdf.p(T('Grün = Eingänge, Rot = Ausgaben.'), { size: 8 });

  pdf.h2(T('Ausgaben nach Kategorie'));
  const outCats = cur.categories.filter((c) => c.sum < 0).slice(0, 14);
  const prevMap = Object.fromEntries(prev.categories.map((c) => [c.cat, c.sum]));
  pdf.table([{ label: T('Kategorie'), w: 4 }, { label: T('Anzahl'), w: 1, align: 'r' }, { label: mLabel, w: 2, align: 'r' }, { label: T('Vormonat'), w: 2, align: 'r' }, { label: T('Veränderung'), w: 1.6, align: 'r' }],
    outCats.map((c) => { const p = prevMap[c.cat] || 0; const ch = p ? (c.sum / p - 1) * 100 : null; return [T(c.cat), String(c.count), eur(c.sum), eur(p), { text: pct(ch), color: ch == null ? COLORS.MUTED : ch > 10 ? COLORS.RED : ch < -10 ? COLORS.GREEN : COLORS.INK }]; }),
    { total: [T('Summe'), '', eur(cur.out), eur(prev.out), ''] });

  const budgets = settings.budgets || {};
  if (Object.keys(budgets).length) {
    pdf.h2(T('Budgets'));
    const st = budgetStatus(tx, rules, budgets, asOf).filter((b) => b.limit);
    const col = { green: COLORS.GREEN, yellow: COLORS.YELLOW, red: COLORS.RED };
    pdf.bars(st.map((b) => ({ label: T(b.cat) + ' (' + T(`${eur(b.cur)} von ${eur(b.limit)}`) + ')', value: Math.min(b.cur, b.limit * 1.5), text: Math.round(b.used * 100) + ' %', color: col[b.level], textColor: col[b.level] })), { max: Math.max(...st.map((b) => Math.max(b.limit, Math.min(b.cur, b.limit * 1.5)))) });
  }

  const rec = recurring(tx);
  pdf.h2(T('Wiederkehrende Zahlungen und Abo-Radar'));
  pdf.p(T(`${rec.length} wiederkehrende Zahlungen erkannt, zusammen ${eur(rec.reduce((s, r) => s + r.perMonth, 0))} pro Monat.`), { color: COLORS.INK });
  const alerts = radar(tx, asOf, tr.locale).filter((a) => a.date >= addMonths(month, -1) + '-01');
  if (alerts.length) pdf.table([{ label: T('Hinweis'), w: 7 }, { label: T('Empfänger'), w: 3 }], alerts.slice(0, 15).map((a) => [{ text: T(a.text), color: a.level === 'warn' ? COLORS.RED : COLORS.INK }, a.name]));
  else pdf.p(T('Keine Auffälligkeiten (Preiserhöhungen, Doppelabbuchungen, neue Lastschriften).'));

  pdf.h2(T('Größte Ausgaben im Monat'));
  const big = inMonth(month).filter((t) => (num(t.amount) || 0) < 0).sort((a, b) => num(a.amount) - num(b.amount)).slice(0, 10);
  pdf.table([{ label: T('Datum'), w: 1.3 }, { label: T('Empfänger'), w: 3.2 }, { label: T('Verwendungszweck'), w: 4 }, { label: T('Betrag'), w: 1.6, align: 'r' }],
    big.map((t) => [fmtD(dateOf(t.bookingDate)), counterparty(t).name || '–', purpose(t), { text: eur(num(t.amount)), color: COLORS.RED }]));

  if (positions.length) {
    pdf.h2(T('Depot'));
    const top = [...positions].sort((a, b) => (num(b.currentValue) || 0) - (num(a.currentValue) || 0)).slice(0, 12);
    pdf.table([{ label: T('Wertpapier'), w: 5 }, { label: T('Wert'), w: 2, align: 'r' }, { label: T('G/V'), w: 2, align: 'r' }, { label: T('Anteil'), w: 1.2, align: 'r' }],
      top.map((p) => { const v = num(p.currentValue) || 0, g = num(p.profitLossPurchaseAbs) || 0; return [p.instrument?.name || p.wkn, eur(v), { text: eur(g), color: clr(g) }, num1(depot ? v / depot * 100 : 0) + ' %']; }));
    const div = dividendCalendar(tx, rules, asOf);
    const inc = div.received.filter((x) => x.d.slice(0, 7) === month);
    pdf.p(T(`Kapitalerträge im Monat: ${eur(inc.reduce((s, x) => s + x.a, 0))} · letzte 12 Monate: ${eur(div.last12)}.`), { color: COLORS.INK });
  }

  const goals = settings.goals || [];
  if (goals.length) {
    pdf.h2(T('Sparziele'));
    const bal = Object.fromEntries(accounts.map((a) => [a.accountId, num(a.balance) || 0]));
    pdf.bars(goals.map((g) => {
      const s = goalStatus(g, bal, asOf);
      const label = g.name + ': ' + T(`${eur(s.current)} von ${eur(s.target)}`) + (s.perMonth ? ' · ' + T(`nötig ${eur(s.perMonth)}/Monat`) : '');
      return { label, value: s.pct, text: Math.round(s.pct * 100) + ' %', color: s.done ? COLORS.GREEN : COLORS.BLUE };
    }), { max: 1 });
  }
  pdf.space(6);
  pdf.p(T('Automatisch erstellt aus den comdirect-Daten. Kategorien, Abo-Erkennung und Hinweise beruhen auf Regeln und sind ohne Gewähr.'), { size: 7.5 });
  return { pdf: pdf.buffer(), summary: { in: cur.in, out: cur.out, net: cur.net, alerts: alerts.length } };
}

// ---------------- Steuer-Paket ----------------
const TAX_DOC_IN_YEAR = /steuer|abrechnung|gutschrift|ausschüttung|ausschuettung|dividende|ertrag|vorabpauschale|kosten|zinsen|fälligkeit|faelligkeit|verlust/i;
const TAX_DOC_NEXT_YEAR = /steuer|jahres|ex.?post|kosteninformation|erträgnis|ertraegnis|verlust|vorabpauschale|depotauszug|finanzreport/i;

// Belege, die im Folgejahr fuer das Vorjahr kommen (nur Januar bis Mai)
const TAX_DOC_PREV_YEAR = /jahressteuer|steuerbescheinigung|jahres|ex.?post|kosteninformation|erträgnisaufstellung|ertraegnisaufstellung|verlustbescheinigung|vorabpauschale/i;
/**
 * Steuerjahr eines Postbox-Dokuments (Zahl) oder null, wenn es nicht steuerrelevant ist.
 * Eine Jahreszahl im Namen gewinnt („Jahressteuerbescheinigung 2025“), sonst Jahresbelege aus Jan.–Mai
 * fuer das Vorjahr, sonst das Erstellungsjahr. Werbung ist nie steuerrelevant, Monatsauszuege nur im Januar.
 */
export function taxYearOfDoc(d) {
  const name = String(d?.name || ''); const created = dateOf(d?.dateCreation);
  if (d?.advertisement || !created) return null;
  if (!TAX_DOC_IN_YEAR.test(name) && !TAX_DOC_NEXT_YEAR.test(name)) return null;
  const y = Number(created.slice(0, 4)), m = Number(created.slice(5, 7));
  // Monatsauszuege: nur der Januar-Auszug (Jahresendstand) zaehlt, und zwar fuers Vorjahr
  if (/finanzreport|depotauszug/i.test(name)) return m === 1 ? y - 1 : null;
  const ys = name.match(/\b20\d\d\b/g);
  if (ys) return Number(ys[ys.length - 1]);
  if (m <= 5 && TAX_DOC_PREV_YEAR.test(name)) return y - 1;
  return TAX_DOC_IN_YEAR.test(name) ? y : null;
}

export async function buildTaxPack(cd, year, ctx, { withDocs = true } = {}) {
  const { rules, settings = {} } = ctx;
  const y = String(year);
  const { accounts, tx } = await loadAll(cd, `${y}-01-01`, `${y}-12-31`);
  const groups = taxSummary(tx, y, rules);
  const positions = await loadPositions(cd);
  const fsa = fsaStatus(tx, rules, y, Number(settings.tax?.fsa) || 1000);
  const files = [];
  // Steuer-Paket (PDF und LIESMICH) in einer Sprache, die das PDF darstellen kann; CSV bleibt deutsch (Datenformat)
  const tr = pdfTr(ctx); const T = tr.tx; const { eur, fmtD } = fmt(tr);

  const pdf = new Pdf({ tr, title: T(`Steuer-Übersicht ${y}`), footer: ['Kontolupe', T(`Steuer-Übersicht ${y}`), T(`erstellt ${fmtD(today())}`), T('ohne Gewähr, keine Steuerberatung')].join(' · ') });
  pdf.h1(T(`Steuer-Übersicht ${y}`), T(`Vorsortierte Zahlungen aus ${accounts.length} Konto/Konten – Grundlage für dich oder deinen Steuerberater`));
  pdf.p(T('Diese Übersicht ersetzt keine Belege. Maßgeblich sind Rechnungen, Zuwendungsbestätigungen und die Jahressteuerbescheinigung der comdirect. Die Zuordnung erfolgt automatisch über Stichwörter und Kategorien – bitte prüfen.'));
  pdf.table([{ label: T('Bereich'), w: 4.2 }, { label: T('Formular'), w: 2.8 }, { label: T('Anzahl'), w: 1, align: 'r' }, { label: T('Summe'), w: 2, align: 'r' }],
    groups.map((g) => [T(g.label), T(g.anlage || ''), String(g.items.length), { text: eur(g.sum), color: g.items.length ? COLORS.INK : COLORS.MUTED }]));
  // Beleg-Checkliste: Profil aus den Einstellungen (sonst Vorschlag aus den Bankdaten), Stand des Jahres
  const prof = { ...suggestProfile(groups), ...(settings.tax?.profile || {}) };
  const cl = checklistStatus(groups, prof, settings.tax?.check?.[y] || {});
  pdf.h2(T(`Beleg-Checkliste ${y} – ${cl.done} von ${cl.total} erledigt`));
  pdf.p(T('Welche Belege für die Erklärung gebraucht werden. „Bankdaten“ zeigt, wo passende Zahlungen gefunden wurden.'), { size: 8.5 });
  pdf.table([{ label: T('Bereich'), w: 2.3 }, { label: T('Beleg'), w: 5.2 }, { label: T('Stand'), w: 1.4 }, { label: T('Bankdaten'), w: 2 }],
    cl.items.filter((i) => i.relevant && i.state !== 'na').map((i) => [T(i.sec), T(i.label), { text: i.state === 'done' ? T('erledigt') : T('offen'), color: i.state === 'done' ? COLORS.GREEN : COLORS.INK }, i.hits ? `${i.hits} × · ${eur(i.sum)}` : '']));
  pdf.h2(T('Kapitalerträge und Freistellungsauftrag'));
  pdf.kpis([
    { label: T('Zinsen/Dividenden (Gutschriften)'), value: eur(fsa.income) },
    { label: T('Freistellungsauftrag'), value: eur(fsa.fsa), sub: fsa.exceeded ? T('ausgeschöpft') : T(`rechnerisch frei: ${eur(fsa.rest)}`) },
    { label: T('Fonds/ETF-Positionen'), value: String(positions.filter((p) => /etf|fonds|fund|ishares|xtrackers|vanguard|amundi/i.test(p.instrument?.name || '')).length), sub: T('Vorabpauschale: siehe Steuerbescheinigung') },
  ]);
  for (const g of groups) {
    if (!g.items.length) continue;
    pdf.h2(T(g.label));
    if (g.hint) pdf.p(T(g.hint), { size: 8.5 });
    pdf.table([{ label: T('Datum'), w: 1.3 }, { label: T('Empfänger/Auftraggeber'), w: 3 }, { label: T('Verwendungszweck'), w: 4.4 }, { label: T('Betrag'), w: 1.6, align: 'r' }],
      g.items.sort((a, b) => dateOf(a.bookingDate).localeCompare(dateOf(b.bookingDate))).map((t) => [fmtD(dateOf(t.bookingDate)), counterparty(t).name || '–', purpose(t), { text: eur(num(t.amount)), color: clr(num(t.amount)) }]),
      { total: [T('Summe'), '', '', eur(g.sum)] });
  }
  files.push({ name: `steuer_${y}/Steuer-Uebersicht_${y}.pdf`, data: pdf.buffer() });

  const cols = [
    { label: 'Bereich', get: (r) => r.g }, { label: 'Buchungstag', get: (r) => dateOf(r.t.bookingDate) }, { label: 'Betrag', get: (r) => num(r.t.amount), type: 'num' },
    { label: 'Gegenpartei', get: (r) => counterparty(r.t).name }, { label: 'IBAN', get: (r) => counterparty(r.t).iban }, { label: 'Verwendungszweck', get: (r) => purpose(r.t) },
    { label: 'Kategorie', get: (r) => categorize(r.t, rules) }, { label: 'Notiz', get: (r) => ctx.notes?.[txKey(r.t)]?.n || '' }, { label: 'Tags', get: (r) => (ctx.notes?.[txKey(r.t)]?.t || []).join(', ') },
  ];
  files.push({ name: `steuer_${y}/Zahlungen_${y}.csv`, data: toCsv(cols, groups.flatMap((g) => g.items.map((t) => ({ g: g.label, t }))), 'de') });

  let docs = 0, failed = 0;
  if (withDocs) {
    let list = [];
    try { list = await F.fetchDocumentList(cd, { from: `${y}-01-01`, to: `${Number(y) + 1}-06-30` }); } catch { list = []; }
    // Dokumente, die ausdruecklich ein anderes Jahr nennen (z. B. "Jahressteuerbescheinigung 2025" im Jahr 2026), gehoeren zu jenem Jahr
    const otherYear = (n) => { const ys = String(n || '').match(/\b20\d\d\b/g); return !!ys && !ys.includes(y); };
    list = list.filter((d) => !d.advertisement && !otherYear(d.name) && (dateOf(d.dateCreation).startsWith(y) ? TAX_DOC_IN_YEAR.test(d.name || '') : TAX_DOC_NEXT_YEAR.test(d.name || '')));
    for (const d of list.slice(0, 250)) {
      const r = await F.fetchDocument(cd, d);
      if (!r) { failed++; continue; }
      files.push({ name: `steuer_${y}/postbox/${docType(d).replace(/[^\wäöüÄÖÜß -]+/g, '').slice(0, 40)}/${docFileName(d, r.ext)}`, data: r.buf });
      docs++;
    }
  }
  // LIESMICH: Zeilen ohne führendes „- “ übersetzen (Aufzählungszeichen bleibt davor)
  const li = (s) => '- ' + T(s);
  files.push({ name: `steuer_${y}/LIESMICH.txt`, data: [
    T(`Steuer-Paket ${y} – erstellt ${fmtD(today())} mit Kontolupe`), '',
    T('Inhalt:'), li(`Steuer-Uebersicht_${y}.pdf: vorsortierte Zahlungen nach steuerlichen Bereichen`), li(`Zahlungen_${y}.csv: dieselben Zahlungen als Tabelle (Excel)`),
    li(`postbox/: ${docs} steuerrelevante Dokumente aus der comdirect-Postbox (Abrechnungen, Gutschriften, Steuerbescheinigung, Ex-post-Kosteninformation)`), '',
    T('Hinweise:'), li('Die Zuordnung erfolgt automatisch und ersetzt keine Prüfung.'), li('Die Beleg-Checkliste in der PDF zeigt, welche Belege noch fehlen (Stand aus der App).'), li('Rechnungen (z. B. Handwerker) und Spendenquittungen liegen nicht bei der Bank – bitte ergänzen.'),
    li('Die Jahressteuerbescheinigung erscheint meist im Februar/März des Folgejahres. Fehlt sie, Paket später erneut erzeugen.'),
    failed ? li(`${failed} Dokument(e) konnten nicht abgerufen werden.`) : '',
  ].join('\r\n') });
  return { files, info: { groups: groups.map((g) => ({ id: g.id, label: g.label, count: g.items.length, sum: g.sum })), docs, failed, fsa } };
}

// ---------------- Postbox -> Paperless ----------------
export async function syncPaperless(cd, cfg, state, { limit = 100, log = () => {} } = {}) {
  const since = /^\d{4}-\d{2}-\d{2}$/.test(cfg.since || '') ? cfg.since : null;
  const list = await F.fetchDocumentList(cd, { from: since });
  const done = new Set(state.synced || []);
  const todo = list.filter((d) => !done.has(d.documentId) && !(cfg.noAds !== false && d.advertisement)).sort((a, b) => dateOf(a.dateCreation).localeCompare(dateOf(b.dateCreation)));
  const res = { found: list.length, todo: todo.length, uploaded: 0, failed: 0, errors: [] };
  if (!todo.length) return res;
  const cache = new Map();
  const tagIds = [];
  for (const t of String(cfg.tags || 'comdirect').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5)) tagIds.push(await ensureNamed(cfg, 'tags', t, cache));
  const corr = cfg.correspondent ? await ensureNamed(cfg, 'correspondents', cfg.correspondent, cache) : null;
  res.tax = 0;
  for (const d of todo.slice(0, limit)) {
    try {
      const r = await F.fetchDocument(cd, d);
      if (!r) { res.failed++; res.errors.push(`${d.name}: bei comdirect nicht abrufbar`); continue; }
      if (r.ext !== 'pdf') { done.add(d.documentId); state.synced = [...done].slice(-5000); res.skipped = (res.skipped || 0) + 1; continue; } // Paperless verarbeitet nur PDFs zuverlaessig
      const dt = cfg.docTypes !== false ? await ensureNamed(cfg, 'document_types', docType(d), cache) : null;
      // Steuerrelevante Dokumente zusaetzlich mit „Steuer <Jahr>“ und Bereich „Kapital“ (Schema der Beleg-Checkliste)
      const ty = cfg.taxTags !== false ? taxYearOfDoc(d) : null;
      const tags = ty ? [...tagIds, await ensureNamed(cfg, 'tags', PL_YEAR_TAG(ty), cache), await ensureNamed(cfg, 'tags', PL_SEC_TAGS['Kapital & Vermögen'], cache), ...await sphereTag(cfg, cache)] : tagIds;
      await uploadDocument(cfg, { buf: r.buf, filename: docFileName(d, r.ext), mime: r.ext === 'html' ? 'text/html' : 'application/pdf', title: String(d.name || 'comdirect Dokument').slice(0, 120), created: dateOf(d.dateCreation) || undefined, tags, documentType: dt, correspondent: corr });
      if (ty) res.tax++;
      done.add(d.documentId); res.uploaded++;
      state.synced = [...done].slice(-5000);
    } catch (e) {
      if (e.reconnect || e.status === 401) throw e;
      res.failed++; res.errors.push(`${d.name}: ${e.message}`); log('Paperless: ' + e.message);
      if (res.failed >= 5 && !res.uploaded) break; // Konfiguration offenbar falsch
    }
  }
  return res;
}

/** Postbox-Dokumente als bereits uebertragen markieren (z. B. Altbestand ueberspringen). */
export async function markAllSynced(cd, state, since) {
  const list = await F.fetchDocumentList(cd, { from: since || null });
  state.synced = [...new Set([...(state.synced || []), ...list.map((d) => d.documentId)])].slice(-5000);
  return list.length;
}

// ---------------- Paperless als Steuerablage ----------------
/** Tag „Privat“/„Gewerblich“ laut Einstellung (cfg.sphere) als Liste mit 0 oder 1 ID. */
async function sphereTag(cfg, cache) {
  return PL_SPHERES.includes(cfg.sphere) ? [await ensureNamed(cfg, 'tags', cfg.sphere, cache)] : [];
}
/**
 * Steuer-Schema anlegen, soweit es fehlt: Tags (Jahr, Privat/Gewerblich, Bereiche, Steuer-Paket), Dokumenttypen
 * und gespeicherte Ansichten „Steuer <Jahr>“, „… – Privat“, „… – Gewerblich“ (Filter in der Paperless-Seitenleiste).
 */
export async function setupTaxStructure(cfg, year) {
  const created = { tags: [], document_types: [], saved_views: [] }; const cache = new Map();
  const add = (k) => (n) => created[k].push(n);
  for (const t of [PL_YEAR_TAG(year), ...PL_SPHERES, PL_PACK_TAG, ...Object.values(PL_SEC_TAGS)]) await ensureNamed(cfg, 'tags', t, cache, add('tags'));
  for (const t of PL_DOC_TYPES) await ensureNamed(cfg, 'document_types', t, cache, add('document_types'));
  const yt = await ensureNamed(cfg, 'tags', PL_YEAR_TAG(year), cache);
  await ensureSavedView(cfg, PL_YEAR_TAG(year), [yt], add('saved_views'));
  for (const s of PL_SPHERES) await ensureSavedView(cfg, `${PL_YEAR_TAG(year)} – ${s}`, [yt, await ensureNamed(cfg, 'tags', s, cache)], add('saved_views'));
  return created;
}

/** Steuer-Übersicht (PDF) eines Jahres mit „Steuer <Jahr>“ und „Steuer-Paket“ an Paperless senden. */
export async function sendTaxOverview(cd, year, ctx, cfg) {
  const y = String(year);
  const { files, info } = await buildTaxPack(cd, y, ctx, { withDocs: false });
  const pdf = files.find((f) => f.name.endsWith('.pdf'));
  const cache = new Map(); const d = today();
  const tags = [await ensureNamed(cfg, 'tags', PL_YEAR_TAG(y), cache), await ensureNamed(cfg, 'tags', PL_PACK_TAG, cache), ...await sphereTag(cfg, cache)];
  // Titel mit Stand: jede Fassung ist ein eigenes Dokument, Paperless verwirft nur bytegleiche Dateien
  const title = `Steuer-Übersicht ${y} (Stand ${d})`;
  const task = await uploadDocument(cfg, { buf: pdf.data, filename: `Steuer-Uebersicht_${y}_${d}.pdf`, title, created: d, tags, documentType: await ensureNamed(cfg, 'document_types', 'Steuer-Übersicht', cache) });
  return { title, task, groups: info.groups.filter((g) => g.count).length };
}

/** Alle Belege mit „Steuer <Jahr>“ aus Paperless (nur Metadaten), Tag-/Typ-/Korrespondenten-Namen aufgeloest. */
export async function loadTaxDocs(cfg, year) {
  const tagId = await findNamed(cfg, 'tags', PL_YEAR_TAG(year));
  if (!tagId) return { tagId: null, docs: [] };
  const list = await listDocumentsByTags(cfg, [tagId]);
  const [tags, types, corrs] = await Promise.all([nameMap(cfg, 'tags'), nameMap(cfg, 'document_types'), nameMap(cfg, 'correspondents')]);
  const docs = list.map((d) => ({ id: d.id, title: String(d.title || ''), created: String(d.created || '').slice(0, 10), tags: (d.tags || []).map((t) => tags.get(t)).filter(Boolean), type: types.get(d.document_type) || '', corr: corrs.get(d.correspondent) || '' }));
  // Tag-IDs der Bereiche, damit die Oberflaeche auf die gefilterte Paperless-Suche verlinken kann
  const secTagIds = {}; for (const [id, name] of tags) { const i = Object.values(PL_SEC_TAGS).findIndex((n) => n.toLowerCase() === String(name).toLowerCase()); if (i >= 0) secTagIds[Object.keys(PL_SEC_TAGS)[i]] = id; }
  const sphereTagIds = {}; for (const [id, name] of tags) { const s = PL_SPHERES.find((x) => x.toLowerCase() === String(name).toLowerCase()); if (s) sphereTagIds[s] = id; }
  return { tagId, secTagIds, sphereTagIds, docs };
}
