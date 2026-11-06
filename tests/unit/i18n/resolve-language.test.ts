import { describe, expect, it, mock } from 'bun:test';

void mock.module('expo-localization', () => ({
  getLocales: () => [
    { languageTag: 'xx-YY', languageCode: 'xx' },
    { languageTag: 'pt-BR', languageCode: 'pt' },
  ],
}));

const { applyLanguage, detectLanguage, resolveLanguage } =
  await import('@/lib/i18n');
const { default: i18next } = await import('i18next');

describe('resolveLanguage', () => {
  it.each([
    ['de', 'de'],
    [' DE ', 'de'],
    ['de-AT', 'de'],
    ['zh_Hant', 'zh'],
    ['ua', 'uk'],
    ['ua-UA', 'uk'],
  ] as const)('reads %p as %p', (code, language) => {
    expect(resolveLanguage(code)).toBe(language);
  });

  it.each([null, undefined, '', '   ', 'xx', 'xx-YY'])(
    'has no language for %p',
    (code) => {
      expect(resolveLanguage(code)).toBeNull();
    },
  );
});

describe('detectLanguage', () => {
  it('takes the first device locale the app speaks', () => {
    expect(detectLanguage()).toBe('pt');
  });
});

describe('applyLanguage', () => {
  it('switches to a spoken language and ignores an unknown one', async () => {
    await applyLanguage('uk-UA');
    expect(i18next.language).toBe('uk');

    await applyLanguage('xx');
    expect(i18next.language).toBe('uk');

    await applyLanguage('uk');
    expect(i18next.language).toBe('uk');

    await applyLanguage('en');
    expect(i18next.language).toBe('en');
  });
});
