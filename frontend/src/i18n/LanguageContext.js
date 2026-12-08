import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, getLocale, setCurrentLanguage, t } from './index';

const STORAGE_KEY = 'pawnwise-language';

const LanguageContext = createContext({ language: 'en', locale: 'en-US', setLanguage: () => {}, t });

/** Saved choice first; otherwise Spanish when the browser prefers it, else English. */
const initialLanguage = () => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch (e) {
    // localStorage can be blocked; fall back to the browser language.
  }
  const nav = (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'en';
  return nav.toLowerCase().startsWith('es') ? 'es' : 'en';
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    const lang = initialLanguage();
    setCurrentLanguage(lang);
    return lang;
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (!LANGUAGES.some((l) => l.code === code)) return;
    // Set before the re-render so module-level helpers translate with the new language.
    setCurrentLanguage(code);
    setLanguageState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
    } catch (e) {
      // Not saved; the choice still applies until the page is reloaded.
    }
  }, []);

  const value = useMemo(() => ({ language, locale: getLocale(), setLanguage, t }), [language, setLanguage]);

  // The key remounts the app so text built outside React state (helpers, constants) refreshes too.
  return (
    <LanguageContext.Provider value={value}>
      <React.Fragment key={language}>{children}</React.Fragment>
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
