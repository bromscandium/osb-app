import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import uk from './locales/uk.json';

export const resources = {
  en: { translation: en },
  uk: { translation: uk },
} as const;

export const supportedLanguages = ['en', 'uk'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

const isSupported = (value: string): value is SupportedLanguage =>
  (supportedLanguages as readonly string[]).includes(value);

const detectLanguage = (): SupportedLanguage => {
  for (const locale of getLocales()) {
    const code = locale.languageCode ?? '';
    if (isSupported(code)) return code;
  }
  return 'en';
};

void i18n.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
