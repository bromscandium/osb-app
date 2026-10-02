import 'intl-pluralrules';

import { getLocales } from 'expo-localization';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';

export const supportedLanguages = [
  'el',
  'en',
  'ka',
  'be',
  'cs',
  'de',
  'es',
  'fr',
  'hi',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'nl',
  'pl',
  'pt',
  'ro',
  'sk',
  'sv',
  'tr',
  'uk',
  'vi',
  'zh',
] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

type Bundle = typeof en;

const spoken = (code: string): code is SupportedLanguage =>
  (supportedLanguages as readonly string[]).includes(code);

const bundleFor = (code: SupportedLanguage): Bundle => {
  switch (code) {
    case 'be':
      return require('./locales/be.json') as Bundle;
    case 'cs':
      return require('./locales/cs.json') as Bundle;
    case 'de':
      return require('./locales/de.json') as Bundle;
    case 'el':
      return require('./locales/el.json') as Bundle;
    case 'es':
      return require('./locales/es.json') as Bundle;
    case 'fr':
      return require('./locales/fr.json') as Bundle;
    case 'hi':
      return require('./locales/hi.json') as Bundle;
    case 'hu':
      return require('./locales/hu.json') as Bundle;
    case 'id':
      return require('./locales/id.json') as Bundle;
    case 'it':
      return require('./locales/it.json') as Bundle;
    case 'ja':
      return require('./locales/ja.json') as Bundle;
    case 'ka':
      return require('./locales/ka.json') as Bundle;
    case 'ko':
      return require('./locales/ko.json') as Bundle;
    case 'nl':
      return require('./locales/nl.json') as Bundle;
    case 'pl':
      return require('./locales/pl.json') as Bundle;
    case 'pt':
      return require('./locales/pt.json') as Bundle;
    case 'ro':
      return require('./locales/ro.json') as Bundle;
    case 'sk':
      return require('./locales/sk.json') as Bundle;
    case 'sv':
      return require('./locales/sv.json') as Bundle;
    case 'tr':
      return require('./locales/tr.json') as Bundle;
    case 'uk':
      return require('./locales/uk.json') as Bundle;
    case 'vi':
      return require('./locales/vi.json') as Bundle;
    case 'zh':
      return require('./locales/zh.json') as Bundle;
    default:
      return en;
  }
};

export const inEveryLanguage = (pick: (bundle: Bundle) => string): string[] => [
  ...new Set(supportedLanguages.map((code) => pick(bundleFor(code)))),
];

const equipped = new Set<SupportedLanguage>(['en']);

export const equipLanguage = (code: SupportedLanguage): void => {
  if (equipped.has(code)) return;

  equipped.add(code);
  i18next.addResourceBundle(code, 'translation', bundleFor(code), true, true);
};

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

  if (spoken(wanted)) return wanted;
  if (spoken(base)) return base;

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

  equipLanguage(resolved);

  await i18next.changeLanguage(resolved);
};

const spokenHere = detectLanguage();

equipped.add(spokenHere);

void i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    [spokenHere]: { translation: bundleFor(spokenHere) },
  },
  lng: spokenHere,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
  react: { useSuspense: false },
});
