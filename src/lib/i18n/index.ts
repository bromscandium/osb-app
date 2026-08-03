import { getLocales } from 'expo-localization';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import ua from './locales/ua.json';

export const resources = {
  en: { translation: en },
  ua: { translation: ua },
} as const;

export const supportedLanguages = ['en', 'ua'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

// The device reports Ukrainian as ISO 639-1 'uk'; the app names it 'ua'.
const LANGUAGE_ALIASES: Record<string, SupportedLanguage> = { uk: 'ua' };

const resolve = (code: string): SupportedLanguage | null => {
  if ((supportedLanguages as readonly string[]).includes(code)) {
    return code as SupportedLanguage;
  }
  return LANGUAGE_ALIASES[code] ?? null;
};

const detectLanguage = (): SupportedLanguage => {
  for (const locale of getLocales()) {
    const resolved = resolve(locale.languageCode ?? '');
    if (resolved) return resolved;
  }
  return 'en';
};

void i18next.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18next;
