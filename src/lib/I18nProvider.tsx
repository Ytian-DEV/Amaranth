import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LOCALE_HTML_LANG, LOCALE_STORAGE_KEY, readStoredLocale, translate, type Locale, type MessageKey } from './i18nData';
import { I18nContext } from './useI18n';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    document.documentElement.lang = LOCALE_HTML_LANG[locale];
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // storage may be unavailable (private mode / quota)
    }
  }, []);

  const t = useCallback((key: MessageKey) => translate(locale, key), [locale]);
  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
