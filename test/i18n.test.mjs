// Sprachdateien: jede Sprache kennt jeden Text, Platzhalter stimmen überein, Übersetzer arbeitet korrekt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, keyId, makeTranslator, detectLang } from '../app/public/i18n.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'public', 'locales');
const read = (l) => JSON.parse(fs.readFileSync(path.join(DIR, l + '.json'), 'utf8'));
const de = read('de');
const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('de.json: IDs passen zu den Texten', () => {
  for (const [id, text] of Object.entries(de)) assert.equal(keyId(text), id, text);
});

for (const [lang] of LANGS.filter(([l]) => l !== 'de')) {
  test(`${lang}.json: vollständig, gleiche Platzhalter, nichts Überzähliges`, () => {
    const tr = read(lang);
    const missing = Object.keys(de).filter((id) => typeof tr[id] !== 'string' || !tr[id].trim());
    assert.deepEqual(missing.map((id) => de[id]).slice(0, 20), [], `${missing.length} fehlende Übersetzungen`);
    const extra = Object.keys(tr).filter((id) => !(id in de));
    assert.deepEqual(extra, [], 'Einträge ohne deutschen Text');
    const bad = Object.keys(de).filter((id) => ph(de[id]) !== ph(tr[id]));
    assert.deepEqual(bad.map((id) => `${de[id]}  =>  ${tr[id]}`).slice(0, 20), [], 'Platzhalter weichen ab');
  });
}

test('Übersetzer: Vorlagen, zusammengesetzte Texte, Rückfall', () => {
  const src = { [keyId('Noch {n} Tage')]: 'Noch {n} Tage', [keyId('Fehler:')]: 'Fehler:', [keyId('Gesperrt')]: 'Gesperrt', [keyId('Konten')]: 'Konten' };
  const en = { [keyId('Noch {n} Tage')]: '{n} days left', [keyId('Fehler:')]: 'Error:', [keyId('Gesperrt')]: 'Locked' };
  const fr = { [keyId('Gesperrt')]: 'Verrouillé' };
  const t = makeTranslator('fr', src, fr, en);
  assert.equal(t.tx('Gesperrt'), 'Verrouillé');
  assert.equal(t.tx('Noch 3 Tage'), '3 days left');          // Rückfall Englisch
  assert.equal(t.tx('  Gesperrt '), '  Verrouillé ');          // Leerraum bleibt
  assert.equal(t.tx('Fehler: Gesperrt'), 'Error: Verrouillé'); // zusammengesetzt
  assert.equal(t.tx('Unbekannt'), 'Unbekannt');
  assert.equal(t.t('Noch {n} Tage', { n: 2 }), '2 days left');
  assert.equal(makeTranslator('de', src).tx('Konten'), 'Konten');
});

test('Systemsprache erkennen', () => {
  assert.equal(detectLang(['zh-CN', 'en']), 'zh');
  assert.equal(detectLang(['pt-BR']), 'pt');
  assert.equal(detectLang(['ar', 'fr-CH']), 'fr');
  assert.equal(detectLang(['ja']), 'en');
  assert.equal(detectLang('de-AT,de;q=0.9'), 'de');
});
