import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { translate } from './translate.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem('tazkarti-language') === 'ar' ? 'ar' : 'en'; }
    catch { return 'en'; }
  });

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = language === 'ar' ? 'تذكرتي — عيش اللحظة' : 'Tazkarti — Feel it live';
    try { localStorage.setItem('tazkarti-language', language); } catch { /* Storage can be disabled. */ }
    window.ScrollTrigger?.refresh();
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t: text => translate(text, language) }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() { return useContext(LanguageContext); }
