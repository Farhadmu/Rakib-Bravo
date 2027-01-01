'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { en, TranslationSchema } from './en';
import { bn } from './bn';

export type Lang = 'en' | 'bn';

interface I18nContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  dict: TranslationSchema;
  t: (path: string, vars?: Record<string, string | number>) => string;
}

const dictionaries: Record<Lang, TranslationSchema> = { en, bn };

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  dict: en,
  t: (path) => path,
});

function resolvePath(obj: any, path: string): any {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>('en');

  const applyLangDom = useCallback((nextLang: Lang) => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = nextLang;
    if (nextLang === 'bn') {
      document.body.classList.add('lang-bn');
    } else {
      document.body.classList.remove('lang-bn');
    }
  }, []);

  useEffect(() => {
    let initial: Lang = 'en';
    try {
      const stored = localStorage.getItem('bravo_lang');
      if (stored === 'en' || stored === 'bn') initial = stored;
    } catch {}
    setLangState(initial);
    applyLangDom(initial);
  }, [applyLangDom]);

  const setLang = useCallback(
    (next: Lang) => {
      setLangState(next);
      try {
        localStorage.setItem('bravo_lang', next);
      } catch {}
      applyLangDom(next);
    },
    [applyLangDom]
  );

  const dict = dictionaries[lang];

  const t = useCallback(
    (path: string, vars?: Record<string, string | number>): string => {
      const raw = resolvePath(dict, path) ?? resolvePath(en, path) ?? path;
      if (typeof raw !== 'string') return path;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    },
    [dict]
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, dict, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  return useContext(I18nContext);
}
