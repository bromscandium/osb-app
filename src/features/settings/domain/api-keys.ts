import type { TranslationKey } from '@/lib/i18n/keys';

export const keyTabs = ['currencies', 'banking'] as const;
export type KeyTab = (typeof keyTabs)[number];

export const keySections = ['rates', 'metals'] as const;
export type KeySection = (typeof keySections)[number];

export interface KeySlot {
  id: string;
  section: KeySection;
  name: string;
  hintKey: TranslationKey;
}

const TAB_SECTIONS: Record<KeyTab, KeySection[]> = {
  currencies: ['rates', 'metals'],
  banking: [],
};

export const TAB_TITLES: Record<KeyTab, TranslationKey> = {
  currencies: 'apiKeys.currencies',
  banking: 'apiKeys.banking',
};

export const sectionsIn = (tab: KeyTab): KeySection[] => TAB_SECTIONS[tab];

export const SECTION_TITLES: Record<KeySection, TranslationKey> = {
  rates: 'apiKeys.rates',
  metals: 'apiKeys.metals',
};

export const SECTION_HINTS: Record<KeySection, TranslationKey> = {
  rates: 'apiKeys.ratesHint',
  metals: 'apiKeys.metalsHint',
};

export const KEY_SLOTS: KeySlot[] = [
  {
    id: 'rates.fiat',
    section: 'rates',
    name: 'Exchange rates',
    hintKey: 'apiKeys.fiatHint',
  },
  {
    id: 'rates.crypto',
    section: 'rates',
    name: 'CoinGecko',
    hintKey: 'apiKeys.cryptoHint',
  },
  {
    id: 'rates.metalsApiKey',
    section: 'metals',
    name: 'Metals-API',
    hintKey: 'apiKeys.metalsHint',
  },
];

export const slotsIn = (section: KeySection): KeySlot[] =>
  KEY_SLOTS.filter((slot) => slot.section === section);
