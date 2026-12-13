// Hilfe für Übersetzungen in Teilen:
//   node scripts/i18n-parts.mjs split <ordner> [n]        -> de.json (nur fehlende Texte je Sprache bei "split-missing") in n Teile
//   node scripts/i18n-parts.mjs split-missing <ordner> <lang> [n]
//   node scripts/i18n-parts.mjs merge <ordner> <lang>     -> <ordner>/<lang>.part*.json in app/public/locales/<lang>.json zusammenführen
//   node scripts/i18n-parts.mjs check <lang>              -> fehlende IDs / Platzhalterfehler anzeigen
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOC = path.join(root, 'app', 'public', 'locales');
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const de = read(path.join(LOC, 'de.json'));
const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const [cmd, a1, a2, a3] = process.argv.slice(2);

function split(dir, entries, n, prefix) {
  fs.mkdirSync(dir, { recursive: true });
  const size = Math.ceil(entries.length / n);
  for (let i = 0; i < n; i++) {
    const part = Object.fromEntries(entries.slice(i * size, (i + 1) * size));
    fs.writeFileSync(path.join(dir, `${prefix}.part${i + 1}.json`), JSON.stringify(part, null, 1) + '\n');
  }
  console.log(`${entries.length} Texte in ${n} Teile (${prefix}.part1..${n}.json) in ${dir}`);
}

if (cmd === 'split') split(a1, Object.entries(de), Number(a2) || 4, 'de');
else if (cmd === 'split-missing') {
  const tr = fs.existsSync(path.join(LOC, a2 + '.json')) ? read(path.join(LOC, a2 + '.json')) : {};
  split(a1, Object.entries(de).filter(([id]) => !tr[id]), Number(a3) || 1, `de-missing-${a2}`);
} else if (cmd === 'merge') {
  const file = path.join(LOC, a2 + '.json');
  const out = fs.existsSync(file) ? read(file) : {};
  for (const f of fs.readdirSync(a1).filter((x) => x.startsWith(a2 + '.part') && x.endsWith('.json')).sort()) Object.assign(out, read(path.join(a1, f)));
  const sorted = Object.fromEntries(Object.keys(de).filter((id) => typeof out[id] === 'string').map((id) => [id, out[id]]));
  fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + '\n');
  console.log(`${a2}.json: ${Object.keys(sorted).length} von ${Object.keys(de).length}`);
} else if (cmd === 'check') {
  const tr = read(path.join(LOC, a1 + '.json'));
  const missing = Object.keys(de).filter((id) => !tr[id]);
  const bad = Object.keys(de).filter((id) => tr[id] && ph(de[id]) !== ph(tr[id]));
  console.log(`fehlend: ${missing.length}, Platzhalterfehler: ${bad.length}`);
  for (const id of bad) console.log(`  ${id}: ${de[id]}  =>  ${tr[id]}`);
  for (const id of missing.slice(0, 30)) console.log(`  fehlt ${id}: ${de[id]}`);
  process.exitCode = missing.length || bad.length ? 1 : 0;
} else console.log('Befehle: split, split-missing, merge, check');
