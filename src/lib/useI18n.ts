import { createContext, useContext } from 'react';
import { translate, type Locale, type MessageKey } from './i18nData';

export type I18nValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: MessageKey) => string;
};

/** Default English fallback keeps isolated component tests working without a provider wrapper. */
export const I18nContext = createContext<I18nValue>({
  locale: 'en',
  setLocale: () => undefined,
  t: (key) => translate('en', key),
});

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
