// Findet übersetzbare Texte im Quellcode (Hilfe beim Pflegen von app/public/locales/de.json).
//   node scripts/i18n-scan.mjs            -> Übersicht
//   node scripts/i18n-scan.mjs --list     -> alle Kandidaten mit Fundstelle
//   node scripts/i18n-scan.mjs --missing  -> Kandidaten, die noch nicht in de.json stehen
import fs from 'node:fs';
import path from 'node:path';
import { keyId } from '../app/public/i18n.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const FILES = ['app/public/app.js', 'app/public/insights.mjs', 'app/public/shared.mjs', 'app/public/theme.js',
  'app/server.mjs', 'app/automation.mjs', 'app/report.mjs', 'app/comdirect.mjs', 'app/fetchers.mjs', 'app/pdf.mjs'];

// Einzelne kleingeschriebene Wörter gelten sonst als Suchbegriff/Bezeichner – diese hier sind sichtbare Texte
const UI_WORDS = new Set(['vorgemerkt', 'offen', 'erledigt', 'online', 'beide', 'manuell', 'eingeladen', 'abgemeldet', 'angemeldet',
  'erhalten', 'erwartet', 'mailen', 'monatlich', 'quartalsweise', 'aktiviert', 'heute', 'zuletzt', 'erstellt',
  'wöchentlich', 'jährlich', 'halbjährlich', 'frei', 'durchscheinend', 'sachlich', 'flach', 'kompakt', 'barrierearm', 'verspielt', 'elegant', 'technisch', 'weich', 'kantig', 'steuerpfl.']);
// Texte, die erst zur Laufzeit zusammengesetzt werden und daher im Quellcode nicht als ein Literal stehen
const EXTRA = ['{0} von {1}', 'frei: {0}', 'ca. {0}', 'Steuer-Paket {0}', 'Beleg-Checkliste {0}', '{0} knapp', '{0} Hinweis(e)', '{0} wichtig',
  '{0} Konto/Konten', 'Demo-Modus', 'Verrechnungs-/Girokonten', 'Fonds/ETF'];
// Natürlicher Text: enthält ein Wort mit Kleinbuchstaben und ist kein Bezeichner/Pfad/CSS
const looksLikeText = (s) => {
  const t = s.trim();
  if (UI_WORDS.has(t)) return true;
  if (t.length < 2 || !/[A-Za-zÄÖÜäöüß]{2}/.test(t)) return false;
  if (/^[a-z0-9_.:\/#?=&%-]+$/.test(t)) return false;            // css-klassen, ids, pfade
  if (/^(https?:|\/api\/|\.\/|#|--|data:)/.test(t)) return false;
  if (/^[A-Z0-9_]+$/.test(t)) return false;                       // KONSTANTEN, EUR
  if (/^[a-z]+[A-Z][A-Za-z]*$/.test(t)) return false;              // camelCase
  if (/^[a-z-]+\/[a-z.+-]+$/.test(t)) return false;                // mime types
  if (/<<|>>|\/Type|\bTf\b|\bTd\b|\bendobj\b|\bBT\b|\bET\b|default-src|filename=|charset=|^[A-Z][a-z]+(-[A-Z][a-z]+)+:/.test(t)) return false; // PDF-Syntax, CSP, HTTP-Header
  if (/^(Content|Referrer|Permissions|Cross-Origin|Cache|Strict-Transport|Set|X)-[A-Z][\w-]*$|^Europe\/|^[A-Z][a-z]+-Log-Fehler$/.test(t)) return false; // Header, Zeitzone, Log
  if ((t.match(/,/g) || []).length >= 3 && t === t.toLowerCase()) return false; // Suchbegriff-Listen der Kategorien
  if (/^[a-zäöüß]+$/.test(t)) return false;                       // einzelnes kleines Wort = Suchbegriff/Bezeichner
  return /[a-zäöüß]/.test(t) && (/\s/.test(t) || /[äöüÄÖÜß]/.test(t) || /^[A-ZÄÖÜ][a-zäöüß]+$/.test(t) || /[.!?:]$/.test(t)
    || /^[A-ZÄÖÜ][a-zäöüß]+([\/-][A-ZÄÖÜa-zäöüß][a-zäöüß]*\.?)+$/.test(t)); // Gewinn/Verlust, Homeoffice-Tage
};

// Alle CSS-Klassen der Oberfläche: Literale, die nur aus Klassennamen bestehen, sind kein Text
const CSS_CLASSES = new Set();
for (const f of ['app/public/app.css', 'app/public/styles.css', 'app/public/themes.css']) {
  const p = path.join(root, f);
  if (fs.existsSync(p)) for (const m of fs.readFileSync(p, 'utf8').matchAll(/\.([a-zA-Z][\w-]*)/g)) CSS_CLASSES.add(m[1]);
}
const isClassList = (s) => s.trim().split(/\s+/).every((w) => CSS_CLASSES.has(w) || /^(num|pos|neg|right|nowrap|muted|small|on|off|active|warn|err|ok|info)$/.test(w));

// `${a} Umsätze · ${b} €`  ->  "{0} Umsätze · {1} €"
export const toTemplate = (s) => { let i = 0; return s.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => `{${i++}}`); };

export function scan() {
  const out = [];
  for (const f of FILES) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8');
    const lines = src.split('\n');
    lines.forEach((line, i) => {
      if (/^\s*\/\//.test(line)) return;
      const code = line.replace(/\/\/ .*$/, '');
      for (const m of code.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
        let s = m[1] ?? m[2] ?? m[3];
        const tpl = m[3] != null && s.includes('${');
        s = s.replace(/\\n/g, '\n').replace(/\\'/g, "'").replace(/\\"/g, '"');
        if (tpl) { if (looksLikeText(s.replace(/\$\{[^}]*\}/g, ''))) out.push({ f, line: i + 1, s: toTemplate(s), tpl: true }); continue; }
        if (looksLikeText(s) && !isClassList(s)) out.push({ f, line: i + 1, s });
      }
    });
  }
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const all = scan();
  const de = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'app/public/locales/de.json'), 'utf8')); } catch { return {}; } })();
  const uniq = [...new Map([...all, ...EXTRA.map((s) => ({ f: '(EXTRA)', line: 0, s }))].map((x) => [x.s.trim(), x])).values()];
  if (process.argv.includes('--write')) {
    // neue Texte in de.json aufnehmen (vorhandene bleiben, Reihenfolge nach Fundstelle)
    const next = { ...de };
    for (const x of uniq) { const k = x.s.trim(); if (k) next[keyId(k)] ??= k; }
    fs.writeFileSync(path.join(root, 'app/public/locales/de.json'), JSON.stringify(next, null, 1) + '\n');
    console.log('de.json:', Object.keys(next).length, 'Einträge (neu:', Object.keys(next).length - Object.keys(de).length + ')');
    process.exit(0);
  }
  if (process.argv.includes('--list')) for (const x of all) console.log(`${x.f}:${x.line}${x.tpl ? ' [TPL]' : ''}\t${x.s}`);
  else if (process.argv.includes('--missing')) for (const x of uniq) { if (!de[keyId(x.s.trim())]) console.log(`${x.f}:${x.line}\t${x.s}`); }
  else {
    const byFile = {};
    for (const x of all) byFile[x.f] = (byFile[x.f] || 0) + 1;
    console.log(byFile);
    console.log('eindeutige Texte:', uniq.length, ' Vorlagen (${}):', all.filter((x) => x.tpl).length, ' Zeichen gesamt:', uniq.reduce((a, x) => a + x.s.length, 0));
  }
}
