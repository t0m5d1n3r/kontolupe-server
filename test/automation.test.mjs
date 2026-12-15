import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { makeData, fakeCd } from '../app/demo/data.mjs';
const A = new URL('../app/', import.meta.url).href;
const { buildMonthlyReport, buildTaxPack, syncPaperless, taxYearOfDoc, setupTaxStructure, sendTaxOverview, loadTaxDocs } = await import(A + 'automation.mjs');
import { fakePaperless } from './helpers.mjs';
const I = await import(A + 'public/insights.mjs');
const { DEFAULT_RULES, setOwnIbans } = await import(A + 'public/shared.mjs');
const { sendMail } = await import(A + 'mailer.mjs');
const { testPaperless } = await import(A + 'paperless.mjs');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'fc-out-'));
fs.mkdirSync(OUT, { recursive: true });

let ok = 0, bad = 0; const t = (n, c, i) => { if (c) ok++; else { bad++; console.log('FAIL', n, JSON.stringify(i)?.slice(0, 400)); } };
const today = new Date(2026, 11, 11);
const data = makeData(today);
setOwnIbans(data.accounts.map((a) => a.account.iban));
const rules = DEFAULT_RULES;

// --- Insights ---
const bs = I.budgetStatus(data.tx, rules, { 'Lebensmittel & Drogerie': 300, 'Abos & Medien': 20 }, today);
const food = bs.find((b) => b.cat === 'Lebensmittel & Drogerie');
t('budget food cur', food && Math.round(food.cur) === 63 + 70, food);
t('budget food prev', food && Math.round(food.prev) === 63 + 70 + 77 + 84, food);
t('budget level', food.level === 'green' || food.level === 'yellow', food);
const abo = bs.find((b) => b.cat === 'Abos & Medien'); t('budget abo red', abo.level === 'red' || abo.level === 'yellow', abo);
const rad = I.radar(data.tx, today);
t('radar price netflix', rad.some((a) => a.type === 'price' && /netflix/i.test(a.name)), rad.map((a) => a.type + ':' + a.name));
t('radar double', rad.some((a) => a.type === 'double' && /stadtwerke/i.test(a.name)), rad.map((a) => a.type + ':' + a.name));
t('radar creditor fitx', rad.some((a) => a.type === 'creditor' && /fitx/i.test(a.name)), rad.map((a) => a.type + ':' + a.name));
t('radar no price rewe', !rad.some((a) => a.type === 'price' && /rewe/i.test(a.name)), rad.map((a) => a.type + ':' + a.name));
t('radar no false double rewe', !rad.some((a) => a.type === 'double' && /rewe/i.test(a.name)));
const fc = I.forecast(4200.5, data.tx, today);
t('forecast has events', fc.end < fc.start && fc.points.length === 21, { end: fc.end, n: fc.points.length, ev: fc.events });
t('forecast salary not in Dec rest', !fc.events.some((e) => e.a > 3000), fc.events);
const gs = I.goalStatus({ name: 'Urlaub', target: 10000, accountId: 'ACC2', deadline: '2027-06-30' }, { ACC2: 8000 }, today);
t('goal', gs.current === 8000 && gs.months === 6 && Math.round(gs.perMonth) === 333, gs);
const tax = I.taxSummary(data.tx, 2026, rules);
const g = (id) => tax.find((x) => x.id === id);
t('tax kita', g('kinder').items.length >= 11, g('kinder').items.length);
t('tax handwerker', g('handwerker').items.length === 1 && g('handwerker').sum === -1450, g('handwerker'));
t('tax spenden', g('spenden').items.length === 1, g('spenden').items.length);
t('tax steuern', g('steuern').sum === -850, g('steuern').sum);
t('tax kapital', g('kapital').items.length >= 3, g('kapital').items.length);
const div = I.dividendCalendar(data.tx, rules, today);
t('div last12', div.last12 > 130 && div.upcoming.length >= 3, { l: div.last12, u: div.upcoming.length });
const fsa = I.fsaStatus(data.tx, rules, 2026, 1000); t('fsa', fsa.income > 130 && fsa.rest < 1000, fsa);
const vp = I.vorabpauschale(data.positions, 2.53, fsa.rest);
t('vp funds only', vp.rows.length === 2 && Math.round(vp.vp) === Math.round(14500 * 0.0253 * 0.7), vp);
const cost = I.costSummary(data.tx, rules, 2026); t('costs', cost.items.length >= 11 && cost.total < 0, cost.total);
const al = I.allocation(data.positions, {}, { 'Welt (gemischt)': 70, 'Schwellenländer': 20, 'Deutschland': 10 });
t('alloc region', al.region.find((r) => r.label === 'Welt (gemischt)') && al.region.find((r) => r.label === 'Deutschland'), al.region);
t('alloc type', al.type.find((x) => x.label === 'ETF').v === 14500, al.type);
t('alloc hints', al.hints.length >= 0, al.hints);
const tk = I.txKey(data.tx[0]); t('txKey', tk.startsWith('r:'), tk);
t('txKey hash', I.txKey({ ...data.tx[0], reference: undefined }).startsWith('h:'));

// --- Monatsbericht ---
const cd = fakeCd(data);
const hist = [{ d: '2026-10-31', cash: 11000, depot: 15500 }, { d: '2026-11-30', cash: 12000, depot: 16300 }];
const rep = await buildMonthlyReport(cd, '2026-11', { rules, settings: { budgets: { 'Lebensmittel & Drogerie': 300 }, goals: [{ name: 'Urlaub', target: 10000, accountId: 'ACC2', deadline: '2027-06-30' }] }, history: hist });
t('report pdf', rep.pdf.slice(0, 5).toString() === '%PDF-' && rep.pdf.length > 3000, rep.pdf.length);
fs.writeFileSync(OUT + '/monatsbericht.pdf', rep.pdf);
t('report summary', rep.summary.in === 3500, rep.summary);

// --- Steuer-Paket ---
const tp = await buildTaxPack(cd, 2026, { rules, settings: { tax: { fsa: 1000 } }, notes: {} });
const names = tp.files.map((f) => f.name);
t('taxpack pdf+csv', names.includes('steuer_2026/Steuer-Uebersicht_2026.pdf') && names.includes('steuer_2026/Zahlungen_2026.csv'), names);
t('taxpack docs', names.some((n) => /Dividendengutschrift/.test(n)) && names.some((n) => /Wertpapierabrechnung/.test(n)) && !names.some((n) => /Werbung/.test(n)), names);
t('taxpack excludes old steuerbescheinigung', !names.some((n) => /Jahressteuerbescheinigung 2025/.test(n)), names);
fs.writeFileSync(OUT + '/steuer.pdf', tp.files[0].data);

// --- Paperless (Fake, verhaelt sich wie Paperless-ngx 2.x) ---
const PL = await fakePaperless(); const uploads = PL.uploads, objs = PL.objs;
const plCfg = { url: PL.url, token: 'TESTTOKEN', tags: 'comdirect, bank', correspondent: 'comdirect', docTypes: true, noAds: true };
t('pl test', (await testPaperless(plCfg)).ok);
let threw = false; try { await testPaperless({ ...plCfg, token: 'x' }); } catch (e) { threw = /Token/.test(e.message); } t('pl bad token', threw);
const state = { synced: [] };
const r1 = await syncPaperless(cd, plCfg, state);
t('pl sync', r1.uploaded === 4 && uploads.length === 4, r1);
// comdirect, bank + Steuer 2026, Steuer 2025 (Jahressteuerbescheinigung 2025), Kapital
t('pl objs', objs.tags.map((x) => x.name).sort().join('|') === 'Kapital|Steuer 2025|Steuer 2026|bank|comdirect' && objs.correspondents.length === 1 && objs.document_types.length >= 3, objs);
t('pl fields', /name="created"\r\n\r\n2026-11-02/.test(uploads.find((u) => u.includes('Finanzreport'))) && (uploads.find((u) => u.includes('Finanzreport')).match(/name="tags"/g) || []).length === 2, uploads[0].slice(0, 600));
const tagId = (n) => objs.tags.find((x) => x.name === n)?.id;
const docBy = (re) => PL.docs.find((d) => re.test(d.title));
t('pl tax tags', r1.tax === 3 && docBy(/Dividendengutschrift/).tags.includes(tagId('Steuer 2026')) && docBy(/Dividendengutschrift/).tags.includes(tagId('Kapital'))
  && docBy(/Jahressteuerbescheinigung/).tags.includes(tagId('Steuer 2025')) && !docBy(/Finanzreport/).tags.includes(tagId('Steuer 2026')), PL.docs);
const r2 = await syncPaperless(cd, plCfg, state);
t('pl idempotent', r2.uploaded === 0 && r2.todo === 0, r2);
const r3 = await syncPaperless(cd, { ...plCfg, taxTags: false }, { synced: [] });
t('pl taxTags off', r3.uploaded === 4 && r3.tax === 0, r3);
const before = PL.docs.length;
await syncPaperless(cd, { ...plCfg, sphere: 'Gewerblich' }, { synced: [] });
const gw = PL.docs.slice(before);
t('pl sphere tag', gw.find((d) => /Dividendengutschrift/.test(d.title)).tags.includes(tagId('Gewerblich')) && !gw.find((d) => /Finanzreport/.test(d.title)).tags.includes(tagId('Gewerblich')), gw);
PL.docs.splice(before);

// Steuerjahr eines Postbox-Dokuments
const ty = (name, dateCreation, advertisement = false) => taxYearOfDoc({ name, dateCreation, advertisement });
t('ty explicit year', ty('Jahressteuerbescheinigung 2025', '2026-02-15') === 2025);
t('ty prev year', ty('Jahressteuerbescheinigung', '2027-02-15') === 2026 && ty('Ex-post-Kosteninformation', '2027-03-01') === 2026);
t('ty same year', ty('Dividendengutschrift iShares', '2027-02-15') === 2027 && ty('Wertpapierabrechnung Kauf SAP SE', '2026-03-10') === 2026);
t('ty finanzreport', ty('Finanzreport Nr. 11 per 01.11.2026', '2026-11-02') === null && ty('Finanzreport Nr. 12 per 31.12.2026', '2027-01-03') === 2026);
t('ty none', ty('Kontoauszug', '2026-03-01') === null && ty('Steuerinfo Werbung', '2026-03-01', true) === null);

// Steuer-Schema anlegen, Übersicht senden, Belege lesen
const c1 = await setupTaxStructure(plCfg, 2026);
t('setup creates missing', c1.tags.includes('Steuer-Paket') && c1.tags.includes('Vorsorge') && c1.tags.includes('Privat') && !c1.tags.includes('Kapital') && !c1.tags.includes('Steuer 2026') && c1.document_types.includes('Rechnung'), c1);
const sv = objs.saved_views.find((v) => v.name === 'Steuer 2026 – Gewerblich');
t('setup saved views', c1.saved_views.length === 3 && sv && sv.show_in_sidebar === true && JSON.stringify(sv.filter_rules) === JSON.stringify([{ rule_type: 6, value: String(tagId('Steuer 2026')) }, { rule_type: 6, value: String(tagId('Gewerblich')) }]), objs.saved_views);
const c2 = await setupTaxStructure(plCfg, 2026);
t('setup idempotent', c2.tags.length === 0 && c2.document_types.length === 0 && c2.saved_views.length === 0, c2);
const so = await sendTaxOverview(cd, 2026, { rules, settings: { tax: { fsa: 1000 } }, notes: {} }, { ...plCfg, sphere: 'Privat' });
const sod = docBy(/^Steuer-Übersicht 2026 \(Stand /);
t('send overview', so.title.startsWith('Steuer-Übersicht 2026') && sod && sod.tags.includes(tagId('Steuer 2026')) && sod.tags.includes(tagId('Steuer-Paket')) && sod.tags.includes(tagId('Privat')) && /%PDF-/.test(uploads.at(-1)), { so, sod });
// manuell abgelegte Belege (wie in Paperless getaggt) + viele weitere fuer die Seitenaufteilung
const hm = PL.add('correspondents', 'HanseMerkur');
PL.docs.push({ id: 9001, title: 'Beitragsbescheinigung 2026', created: '2027-01-20', tags: [tagId('Steuer 2026'), tagId('Vorsorge'), tagId('Privat')], correspondent: hm, document_type: objs.document_types.find((x) => x.name === 'Bescheinigung').id });
for (let i = 0; i < 120; i++) PL.docs.push({ id: 10000 + i, title: `Rezept ${i}`, created: '2026-05-01', tags: [tagId('Steuer 2026')], correspondent: null, document_type: null });
const ld = await loadTaxDocs(plCfg, 2026);
const bb = ld.docs.find((d) => d.id === 9001);
t('load docs paged', ld.docs.length === 2 + 1 + 1 + 120, ld.docs.length);
t('load docs names', bb && bb.corr === 'HanseMerkur' && bb.type === 'Bescheinigung' && bb.tags.includes('Vorsorge') && ld.secTagIds['Vorsorge & Versicherungen'] === tagId('Vorsorge'), bb);
const mt = I.paperlessMatch(ld.docs);
t('match', mt.byItem.kv?.[0]?.id === 9001 && mt.pack.length === 1 && mt.bySec['Kapital & Vermögen']?.length === 2 && mt.byItem.krankheit?.length === 120, Object.fromEntries(Object.entries(mt.byItem).map(([k, v]) => [k, v.length])));
t('load no tag', (await loadTaxDocs(plCfg, 2019)).tagId === null);
t('load sphere ids', ld.sphereTagIds.Privat === tagId('Privat') && ld.sphereTagIds.Gewerblich === tagId('Gewerblich'), ld.sphereTagIds);
const mp = I.paperlessMatch(ld.docs, 'Privat'), mg = I.paperlessMatch(ld.docs, 'Gewerblich');
t('match sphere', mt.spheres.Privat === 1 && mt.spheres[''] === 122 && mp.byItem.kv?.length === 1 && !mp.byItem.krankheit && !mg.byItem.kv && mg.pack.length === 0, { s: mt.spheres, p: Object.keys(mp.byItem), g: Object.keys(mg.byItem) });
PL.close();

// --- SMTP (Fake, unverschluesselt) ---
let mailData = '', authSeen = '';
const smtp = net.createServer((s) => {
  s.write('220 fake ESMTP\r\n'); let inData = false; let buf = '';
  s.on('data', (d) => {
    buf += d.toString('latin1');
    while (true) {
      if (inData) { const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return; mailData = buf.slice(0, i); buf = buf.slice(i + 5); inData = false; s.write('250 queued\r\n'); continue; }
      const i = buf.indexOf('\r\n'); if (i < 0) return; const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (/^EHLO/.test(line)) s.write('250-fake\r\n250-AUTH PLAIN LOGIN\r\n250 OK\r\n');
      else if (/^AUTH PLAIN/.test(line)) { authSeen = Buffer.from(line.slice(11), 'base64').toString(); s.write('235 ok\r\n'); }
      else if (/^(MAIL|RCPT)/.test(line)) s.write('250 ok\r\n');
      else if (line === 'DATA') { inData = true; s.write('354 go\r\n'); }
      else if (line === 'QUIT') { s.write('221 bye\r\n'); s.end(); }
      else s.write('500 ?\r\n');
    }
  });
}).listen(18734);
const mr = await sendMail({ host: '127.0.0.1', port: 18734, security: 'none', user: 'u@x.de', pass: 'p', from: 'bot@x.de', to: 'a@x.de, b@x.de' }, { subject: 'Monatsbericht November – Test', text: 'Hallo Ü', attachments: [{ name: 'Monatsbericht_2026-11.pdf', type: 'application/pdf', data: rep.pdf }] });
t('smtp sent', mr.ok && mr.to.length === 2, mr);
t('smtp auth', authSeen === '\0u@x.de\0p', authSeen);
t('smtp attachment', /Monatsbericht_2026-11\.pdf/.test(mailData) && /=\?UTF-8\?B\?/.test(mailData), mailData.slice(0, 500));
const b64 = mailData.split('Content-Disposition: attachment')[1]?.split('\r\n\r\n')[1]?.split('\r\n--')[0].replace(/\r\n/g, '');
t('smtp pdf intact', b64 && Buffer.from(b64, 'base64').equals(rep.pdf));
smtp.close();
console.log(`OK ${ok}  FAIL ${bad}`);
process.exit(bad ? 1 : 0);

