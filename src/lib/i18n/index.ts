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

const BUNDLES: Record<SupportedLanguage, () => Bundle> = {
  be: () => require('./locales/be.json') as Bundle,
  cs: () => require('./locales/cs.json') as Bundle,
  de: () => require('./locales/de.json') as Bundle,
  el: () => require('./locales/el.json') as Bundle,
  en: () => en,
  es: () => require('./locales/es.json') as Bundle,
  fr: () => require('./locales/fr.json') as Bundle,
  hi: () => require('./locales/hi.json') as Bundle,
  hu: () => require('./locales/hu.json') as Bundle,
  id: () => require('./locales/id.json') as Bundle,
  it: () => require('./locales/it.json') as Bundle,
  ja: () => require('./locales/ja.json') as Bundle,
  ka: () => require('./locales/ka.json') as Bundle,
  ko: () => require('./locales/ko.json') as Bundle,
  nl: () => require('./locales/nl.json') as Bundle,
  pl: () => require('./locales/pl.json') as Bundle,
  pt: () => require('./locales/pt.json') as Bundle,
  ro: () => require('./locales/ro.json') as Bundle,
  sk: () => require('./locales/sk.json') as Bundle,
  sv: () => require('./locales/sv.json') as Bundle,
  tr: () => require('./locales/tr.json') as Bundle,
  uk: () => require('./locales/uk.json') as Bundle,
  vi: () => require('./locales/vi.json') as Bundle,
  zh: () => require('./locales/zh.json') as Bundle,
};

const bundleFor = (code: SupportedLanguage): Bundle => BUNDLES[code]();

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
