// Tests: neue Steuergruppen, Checkliste, Steuer-Paket-PDF
import { makeData, fakeCd } from '../app/demo/data.mjs';
const A = new URL('../app/', import.meta.url).href;
const I = await import(A + 'public/insights.mjs');
const { DEFAULT_RULES } = await import(A + 'public/shared.mjs');
const { buildTaxPack } = await import(A + 'automation.mjs');
import zlib from 'node:zlib';
let ok = 0, bad = 0; const t = (n, c, i) => { if (c) ok++; else { bad++; console.log('FAIL', n, JSON.stringify(i)?.slice(0, 400)); } };
const data = makeData(new Date('2026-12-11T12:00:00'));
const tx = data.tx;
const g = I.taxSummary(tx, 2026, DEFAULT_RULES); const G = Object.fromEntries(g.map((x) => [x.id, x]));
const names = (id) => G[id].items.map((x) => (x.creditor || x.remitter).holderName);
t('nebenkosten nur Abrechnung', G.nebenkosten.items.length === 1 && G.nebenkosten.sum === -186.4, names('nebenkosten'));
t('miete-lastschrift nicht in nebenkosten', !names('nebenkosten').some((n) => false) && G.nebenkosten.items.every((x) => /abrechnung/i.test(x.remittanceInfo)));
t('kranken', names('kranken').includes('Techniker Krankenkasse'), names('kranken'));
t('lohnersatz', names('lohnersatz').includes('Landeskreditbank Elterngeldstelle'), names('lohnersatz'));
t('fahrt', names('fahrt').includes('DB Vertrieb GmbH'), names('fahrt'));
t('unterhaltung nicht unterhalt', !names('unterhalt').includes('MediaMarkt') && names('unterhalt').includes('Max Mustermann'), names('unterhalt'));
t('krypto', names('krypto').includes('Bitpanda GmbH'), names('krypto'));
t('schulgeld', names('schulgeld').includes('Freie Waldorfschule Musterstadt'), names('schulgeld'));
t('kita weiterhin', G.kinder.items.length >= 11, G.kinder.items.length);
t('gehalt nicht rente', !names('rente').includes('Arbeitgeber GmbH'), names('rente'));
t('jede gruppe hat anlage', I.TAX_GROUPS.every((x) => x.anlage), I.TAX_GROUPS.filter((x) => !x.anlage).map((x) => x.id));
t('checklist ids eindeutig + gültig', new Set(I.TAX_CHECKLIST.map((x) => x.id)).size === I.TAX_CHECKLIST.length && I.TAX_CHECKLIST.every((x) => /^[a-z]{1,24}$/.test(x.id)));
t('checklist groups existieren', I.TAX_CHECKLIST.every((x) => (x.groups || []).every((id) => G[id])), I.TAX_CHECKLIST.filter((x) => (x.groups || []).some((id) => !G[id])).map((x) => x.id));
t('checklist when gültig', I.TAX_CHECKLIST.every((x) => !x.when || I.TAX_PROFILE.some(([k]) => k === x.when)));
const prof = I.suggestProfile(g);
t('profil-vorschlag', prof.kids === true && prof.crypto === true && prof.rent === false && prof.job === true, prof);
let s = I.checklistStatus(g, prof, {});
t('krypto-punkt sichtbar', s.items.find((i) => i.id === 'krypto').relevant && s.items.find((i) => i.id === 'krypto').hits === 1);
t('vermietung ausgeblendet', !s.items.find((i) => i.id === 'vermietung').relevant);
t('hits nk', s.items.find((i) => i.id === 'nk').hits === 1);
const before = s.total;
s = I.checklistStatus(g, prof, { lstb: 'done', kv: 'done', sanierung: 'na', krypto: 'na' });
t('zählung', s.done === 2 && s.total === before - 1, { done: s.done, total: s.total, before });
// Steuer-Paket mit Checkliste
const cd = fakeCd(makeData(new Date('2026-12-11T12:00:00')));
const pack = await buildTaxPack(cd, 2026, { rules: DEFAULT_RULES, notes: {}, settings: { tax: { fsa: 1000, profile: { job: true, kids: true }, check: { 2026: { lstb: 'done' } } } } }, { withDocs: false });
const pdf = pack.files.find((f) => f.name.endsWith('.pdf')).data;
const raw = pdf.toString('latin1'); let text = raw;
for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) { try { text += zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1'); } catch {} }
t('pdf checkliste', /Beleg-Checkliste 2026/.test(text), text.length);
t('pdf anlage spalte', /Anlage Vorsorgeaufwand|Anlage KAP/.test(text));
t('liesmich', pack.files.find((f) => f.name.endsWith('LIESMICH.txt')).data.includes('Beleg-Checkliste'));
// Stichwoerter der Steuergruppen: Einzelbuchung -> erwartete Gruppe ('' = keine)
const mkTx = (name, info, amt) => ({ bookingDate: '2026-03-01', amount: { value: String(amt), unit: 'EUR' }, [amt < 0 ? 'creditor' : 'remitter']: { holderName: name }, remittanceInfo: info });
const groupOf = (name, info, amt) => I.taxSummary([mkTx(name, info, amt)], 2026, DEFAULT_RULES).find((x) => x.items.length)?.id || '';
for (const [name, info, amt, want] of [
  ['Malermeister Schmidt', 'Rechnung 88', -900, 'handwerker'],
  ['Mueller Sanitaer und Heizung GmbH', 'Rechnung 4711 Thermenwartung', -320, 'handwerker'],
  ['Bodenleger Krause', 'Parkett verlegen Rechnung 12', -1500, 'handwerker'],
  ['Miele Kundendienst', 'Reparatur Waschmaschine', -180, 'handwerker'],
  ['Thomas Glaser', 'Geburtstag', -50, ''],
  ['Caritas Sozialstation', 'Pflegedienst Rechnung 123', -180, 'haushalt'],
  ['Diakonie Kita Regenbogen', 'Betreuungsgebuehr Maerz', -300, 'kinder'],
  ['DRK Kreisverband', 'Erste-Hilfe-Kurs Fuehrerschein', -45, ''],
  ['Gebaeudereinigung Blitz GmbH', 'Rechnung Fensterreinigung', -90, 'haushalt'],
  ['Aerzte ohne Grenzen e.V.', 'Danke', -50, 'spenden'],
  ['NABU e.V.', 'Mitgliedsbeitrag 2026', -48, 'spenden'],
  ['SPD Kreisverband', 'Mitgliedsbeitrag', -10, 'spenden'],
  ['Rheinbahn AG', 'Abo 12345 Monat 03/2026', -63, 'fahrt'],
  ['BVG', 'Deutschland-Ticket 03/2026', -63, 'fahrt'],
  ['hkk Krankenkasse', 'Beitrag freiwillig 03/2026', -220, 'kranken'],
  ['Techniker', 'TK Beitrag 03/2026', -220, 'kranken'],
  ['TK Maxx', 'Kartenzahlung', -30, ''],
  ['Barmenia Krankenversicherung AG', 'Beitrag', -480, 'kranken'],
  ['Deutsche Post AG Renten Service', 'Rente 03/2026', 1400, 'rente'],
  ['Bundesagentur fuer Arbeit Familienkasse', 'Kindergeld 03/2026', 255, ''],
  ['Bundesagentur fuer Arbeit', 'ALG I 03/2026', 1100, 'lohnersatz'],
  ['Jobcenter Musterstadt', 'Buergergeld 03/2026', 560, ''],
  ['PVS Rhein-Ruhr', 'Rechnung Dr. med. Meier', -140, 'gesundheit'],
  ['Airbnb Payments', 'Payout', 800, 'miete'],
  ['Hausverwaltung Meier', 'Rueckzahlung Mietkaution', 1500, ''],
  ['Buhl Data Service', 'WISO Steuer 2026', -40, 'beratung'],
  ['Stadtkasse Musterstadt', 'Hundesteuer 2026', -120, ''],
  ['Finanzamt Musterstadt', 'ESt 2025 Nachzahlung', -800, 'steuern'],
  ['Bybit', 'Deposit', -500, 'krypto'],
  ['GEW Landesverband', 'Mitgliedsbeitrag', -25, 'werbung'],
]) { const got = groupOf(name, info, amt); t(`gruppe ${name}`, got === want, { want, got }); }
console.log(`OK ${ok}  FAIL ${bad}`);

if (bad) process.exitCode = 1;
