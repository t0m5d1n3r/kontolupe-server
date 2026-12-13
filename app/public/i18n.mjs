// Kontolupe – Übersetzungen (Browser und Server, keine Abhängigkeiten)
//
// Quelltexte sind deutsch. locales/de.json ordnet jedem deutschen Text eine kurze ID zu
// (keyId = FNV-1a des Textes), die anderen Sprachdateien enthalten zu derselben ID die Übersetzung.
// Texte mit Platzhaltern ({n}, {name} …) werden auch dann erkannt, wenn sie im Code zusammengesetzt
// wurden („Noch " + n + " Tage“ passt zur Vorlage „Noch {n} Tage“).

// [Code, Name in der Sprache selbst, Gebietsschema für Zahlen/Datum]
export const LANGS = [
  ['de', 'Deutsch', 'de-DE'], ['en', 'English', 'en-GB'], ['fr', 'Français', 'fr-FR'], ['es', 'Español', 'es-ES'],
  ['it', 'Italiano', 'it-IT'], ['nl', 'Nederlands', 'nl-NL'], ['pl', 'Polski', 'pl-PL'], ['pt', 'Português', 'pt-PT'],
  ['tr', 'Türkçe', 'tr-TR'], ['ru', 'Русский', 'ru-RU'], ['uk', 'Українська', 'uk-UA'], ['zh', '中文（简体）', 'zh-CN'],
];
export const LANG_IDS = LANGS.map((l) => l[0]);
export const SOURCE = 'de';
export const FALLBACK = 'en';
export const isLang = (l) => LANG_IDS.includes(l);
export const localeOf = (l) => (LANGS.find((x) => x[0] === l) || LANGS[0])[2];

/** Erste unterstützte Sprache aus einer Liste wie navigator.languages oder Accept-Language. */
export function detectLang(list) {
  const tags = Array.isArray(list) ? list : String(list || '').split(',').map((x) => x.split(';')[0]);
  for (const tag of tags) {
    const t = String(tag).trim().toLowerCase();
    if (!t) continue;
    const base = t.split(/[-_]/)[0];
    if (isLang(base)) return base;
  }
  return FALLBACK;
}

/** Stabile Kurz-ID eines Quelltextes (FNV-1a, 32 Bit, hex). */
export function keyId(s) {
  let h = 0x811c9dc5;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

const PH = /\{(\w+)\}/g;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fill = (s, p) => s.replace(PH, (m, k) => (p && p[k] != null ? String(p[k]) : m));

/**
 * Übersetzer für eine Sprache.
 *   source:   { id: deutscher Text }        (locales/de.json)
 *   target:   { id: Übersetzung }           (locales/<lang>.json)
 *   fallback: { id: englischer Text }       (locales/en.json, für fehlende Einträge)
 * Liefert { lang, locale, t(text, params), tx(text) }.
 */
export function makeTranslator(lang, source = {}, target = {}, fallback = {}, onMissing) {
  const byText = new Map();
  const templates = [];
  for (const [id, text] of Object.entries(source)) {
    byText.set(text, id);
    const names = [...text.matchAll(PH)].map((m) => m[1]);
    // nur Vorlagen mit festem Text drumherum (eine Vorlage nur aus „{x}“ würde alles treffen)
    if (names.length && text.replace(PH, '').replace(/[\s\p{P}]/gu, '').length >= 2) {
      const re = new RegExp('^' + esc(text).replace(/\\\{(\w+)\\\}/g, '([\\s\\S]+?)') + '$');
      templates.push({ id, re, names, fixed: text.replace(PH, '').length });
    }
  }
  templates.sort((a, b) => b.fixed - a.fixed);
  const trOf = (id) => target[id] ?? fallback[id];
  const cache = new Map();
  const isSource = lang === SOURCE;

  function exact(core) {
    const id = byText.get(core);
    if (id === undefined) return undefined;
    return isSource ? core : trOf(id);
  }
  function translateCore(core) {
    if (cache.has(core)) return cache.get(core);
    let out = exact(core);
    if (out === undefined && !isSource) {
      for (const tp of templates) {
        const m = tp.re.exec(core);
        if (!m) continue;
        const tr = trOf(tp.id);
        if (tr == null) break;
        const params = {};
        tp.names.forEach((n, i) => { const v = m[i + 1]; params[n] = exact(v.trim()) ?? v; });
        out = fill(tr, params);
        break;
      }
    }
    // zusammengesetzt: „Fehler: <Meldung>“, „A – B“, „A · B“
    if (out === undefined && !isSource) {
      const m = /^([\s\S]+?)(: | – | · )([\s\S]+)$/.exec(core);
      if (m) {
        const withColon = m[2] === ': ' ? exact(m[1] + ':') : undefined;
        const head = withColon != null ? withColon.replace(/\s*[:：]\s*$/, '') : translateCore(m[1].trim());
        const tail = translateCore(m[3]);
        if (head != null || tail != null) out = (head ?? m[1]) + (m[2] === ': ' && lang === 'zh' ? '：' : m[2]) + (tail ?? m[3]);
      }
    }
    if (out === undefined) { out = null; if (!isSource && onMissing) onMissing(core); }
    if (cache.size > 5000) cache.clear();
    cache.set(core, out);
    return out;
  }
  /** Übersetzt einen fertigen Text (auch zusammengesetzte Texte über Vorlagen). Unbekanntes bleibt unverändert. */
  function tx(text) {
    if (isSource || typeof text !== 'string') return text;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    const core = m[2];
    if (!core || !/\p{L}{2}/u.test(core)) return text;
    const tr = translateCore(core);
    return tr == null ? text : m[1] + tr + m[3];
  }
  /** Übersetzt einen Quelltext mit Platzhaltern: t('Noch {n} Tage', { n: 3 }). */
  function t(text, params) {
    const id = byText.get(text);
    const tr = id === undefined || isSource ? text : trOf(id) ?? text;
    if (id === undefined && !isSource && onMissing) onMissing(text);
    return fill(tr, params);
  }
  return { lang, locale: localeOf(lang), t, tx };
}
