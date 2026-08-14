import 'intl-pluralrules';

import { getLocales } from 'expo-localization';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import el from './locales/el.json';
import en from './locales/en.json';
import be from './locales/be.json';
import cs from './locales/cs.json';
import de from './locales/de.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import hi from './locales/hi.json';
import hu from './locales/hu.json';
import id from './locales/id.json';
import it from './locales/it.json';
import ja from './locales/ja.json';
import ka from './locales/ka.json';
import ko from './locales/ko.json';
import nl from './locales/nl.json';
import pl from './locales/pl.json';
import pt from './locales/pt.json';
import ro from './locales/ro.json';
import sk from './locales/sk.json';
import sv from './locales/sv.json';
import tr from './locales/tr.json';
import uk from './locales/uk.json';

import vi from './locales/vi.json';
import zh from './locales/zh.json';

export const resources = {
  el: { translation: el },
  en: { translation: en },
  ka: { translation: ka },
  be: { translation: be },
  cs: { translation: cs },
  de: { translation: de },
  es: { translation: es },
  fr: { translation: fr },
  hi: { translation: hi },
  hu: { translation: hu },
  id: { translation: id },
  it: { translation: it },
  ja: { translation: ja },
  ko: { translation: ko },
  nl: { translation: nl },
  pl: { translation: pl },
  pt: { translation: pt },
  ro: { translation: ro },
  sk: { translation: sk },
  sv: { translation: sv },
  tr: { translation: tr },
  uk: { translation: uk },
  vi: { translation: vi },
  zh: { translation: zh },
} as const;

export const supportedLanguages = Object.keys(
  resources,
) as (keyof typeof resources)[];

export type SupportedLanguage = (typeof supportedLanguages)[number];

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  el: 'Ελληνικά',
  en: 'English',
  ka: 'ქართული',
  be: 'Беларуская',
  cs: 'Čeština',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  hi: 'हिन्दी',
  hu: 'Magyar',
  id: 'Bahasa Indonesia',
  it: 'Italiano',
  ja: '日本語',
  ko: '한국어',
  nl: 'Nederlands',
  pl: 'Polski',
  pt: 'Português',
  ro: 'Română',
  sk: 'Slovenčina',
  sv: 'Svenska',
  tr: 'Türkçe',
  uk: 'Українська',
  vi: 'Tiếng Việt',
  zh: '中文',
};

export const languageLabel = (code: string): string =>
  LANGUAGE_LABELS[code as SupportedLanguage] ?? code;

const LANGUAGE_ALIASES: Record<string, SupportedLanguage> = { ua: 'uk' };

export const resolveLanguage = (
  code: string | null | undefined,
): SupportedLanguage | null => {
  const wanted = code?.trim().toLowerCase();
  if (!wanted) return null;

  const base = wanted.split(/[-_]/)[0] ?? wanted;

  if (wanted in resources) return wanted as SupportedLanguage;
  if (base in resources) return base as SupportedLanguage;

  return LANGUAGE_ALIASES[wanted] ?? LANGUAGE_ALIASES[base] ?? null;
};

export const detectLanguage = (): SupportedLanguage => {
  for (const locale of getLocales()) {
    const resolved =
      resolveLanguage(locale.languageTag) ??
      resolveLanguage(locale.languageCode);

    if (resolved) return resolved;
  }

  return 'en';
};

export const applyLanguage = async (code: string): Promise<void> => {
  const resolved = resolveLanguage(code);
  if (!resolved || resolved === i18next.language) return;

  await i18next.changeLanguage(resolved);
};

void i18next.use(initReactI18next).init({
  resources,
  lng: detectLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
  react: { useSuspense: false },
});
