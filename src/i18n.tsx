import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { copy, type Lang } from './i18n-copy';

export type { Lang } from './i18n-copy';
export type { Copy } from './i18n-copy';

const STORAGE_KEY = 'gpu-compare-lang';

function initialLang(): Lang {
  if (typeof window === 'undefined') return 'en';

  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'ru' || param === 'en') return param;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'ru' || stored === 'en') return stored;
  } catch {
    // ignore storage access errors
  }

  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

type LanguageValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  c: (typeof copy)['en'];
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({
  children,
  initialLang: providedLang,
}: {
  children: ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(() => providedLang ?? initialLang());

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // ignore storage access errors
    }
  }, [lang]);

  const setLang = (next: Lang) => {
    setLangState(next);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(null, '', url.toString().replace(/%2C/g, ','));
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, c: copy[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return value;
}
