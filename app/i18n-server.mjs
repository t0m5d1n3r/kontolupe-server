// Übersetzungen auf dem Server (Monatsbericht, Steuer-Paket, PDF, Mails).
// Lädt dieselben Sprachdateien wie der Browser aus public/locales.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeTranslator, isLang, SOURCE, FALLBACK } from './public/i18n.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public', 'locales');
const dicts = new Map();
function dict(l) {
  if (!dicts.has(l)) { try { dicts.set(l, JSON.parse(fs.readFileSync(path.join(DIR, l + '.json'), 'utf8'))); } catch { dicts.set(l, {}); } }
  return dicts.get(l);
}
// PDFs (app/pdf.mjs) nutzen die PDF-Standardschrift Helvetica mit WinAnsiEncoding (westeuropäisches
// Latin-1). Polnisch, Türkisch, Russisch, Ukrainisch und Chinesisch lassen sich damit nicht darstellen
// (eingebettete Unicode-Schriften würden den Generator stark vergrößern). PDFs gibt es daher nur in diesen
// Sprachen, sonst auf Englisch. Mails und HTML-Berichte sind UTF-8 und nutzen die volle Sprache.
export const PDF_LANGS = ['de', 'en', 'fr', 'es', 'it', 'nl', 'pt'];
export const pdfLang = (l) => (PDF_LANGS.includes(l) ? l : 'en');
const cache = new Map();
/** Übersetzer für eine Sprache: { lang, locale, t(text, params), tx(text) }. Unbekannte Sprache = Deutsch. */
export function translatorFor(lang) {
  const l = isLang(lang) ? lang : SOURCE;
  if (!cache.has(l)) cache.set(l, makeTranslator(l, dict(SOURCE), l === SOURCE ? {} : dict(l), l === SOURCE ? {} : dict(FALLBACK)));
  return cache.get(l);
}
