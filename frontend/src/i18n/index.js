/**
 * Small translation layer: no library, two languages.
 *
 *   t('goals.title')                       -> "Goals" / "Metas"
 *   t('goals.weeksLeft', { count: 3 })     -> uses `goals.weeksLeft_one` or `goals.weeksLeft_other`
 *   t('bills.total', { amount: '$ 10' })   -> replaces {amount}
 *
 * The current language lives at module level so plain helpers (formatters, text builders) can
 * translate too. LanguageProvider remounts the app when the language changes, so every screen
 * re-renders with the new strings.
 */
import { Fragment, createElement } from 'react';
import en from './en';
import es from './es';

export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN', locale: 'en-US' },
  { code: 'es', label: 'Español', short: 'ES', locale: 'es-CO' },
];

const DICTIONARIES = { en, es };

let current = 'en';

export const setCurrentLanguage = (code) => {
  current = DICTIONARIES[code] ? code : 'en';
};

export const getLanguage = () => current;

/** BCP 47 locale for dates and numbers in the current language. */
export const getLocale = () => LANGUAGES.find((l) => l.code === current)?.locale ?? 'en-US';

const lookup = (dict, key) => (Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : undefined);

export const t = (key, vars = {}) => {
  const dict = DICTIONARIES[current];
  let candidates = [key];
  if (typeof vars.count === 'number') {
    candidates = [`${key}_${vars.count === 1 ? 'one' : 'other'}`, key];
  }
  let text;
  for (const k of candidates) {
    text = lookup(dict, k) ?? lookup(en, k);
    if (text !== undefined) break;
  }
  if (text === undefined) return key;
  if (typeof text !== 'string') return text;
  return text.replace(/\{(\w+)\}/g, (m, name) => (vars[name] !== undefined && vars[name] !== null ? String(vars[name]) : m));
};

/**
 * Like t(), but variables may be React elements, e.g.
 *   tx('goals.moveIntro', { name: <strong>{goal.name}</strong> })
 * Returns an array of nodes to render.
 */
export const tx = (key, vars = {}) => {
  const raw = t(key, Object.fromEntries(Object.entries(vars).filter(([, v]) => typeof v !== 'object')));
  return raw
    .split(/(\{\w+\})/)
    .filter(Boolean)
    .map((part, i) => {
      const m = part.match(/^\{(\w+)\}$/);
      const value = m && vars[m[1]] !== undefined ? vars[m[1]] : part;
      return createElement(Fragment, { key: i }, value);
    });
};
