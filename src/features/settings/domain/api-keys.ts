import type { TranslationKey } from '@/lib/i18n/keys';

export const keySections = ['banking', 'ai', 'rates', 'metals'] as const;
export type KeySection = (typeof keySections)[number];

export interface KeySlot {
  id: string;
  section: KeySection;
  name: string;
  hintKey: TranslationKey;
  url: string;
}

export const SECTION_TITLES: Record<KeySection, TranslationKey> = {
  banking: 'apiKeys.banking',
  ai: 'apiKeys.ai',
  rates: 'apiKeys.rates',
  metals: 'apiKeys.metals',
};

export const SECTION_HINTS: Record<KeySection, TranslationKey> = {
  banking: 'apiKeys.bankingHint',
  ai: 'apiKeys.aiHint',
  rates: 'apiKeys.ratesHint',
  metals: 'apiKeys.metalsHint',
};

export const KEY_SLOTS: KeySlot[] = [
  {
    id: 'banking.monobank',
    section: 'banking',
    name: 'Monobank',
    hintKey: 'apiKeys.monobankHint',
    url: 'https://api.monobank.ua/',
  },
  {
    id: 'ai.gemini',
    section: 'ai',
    name: 'Google Gemini',
    hintKey: 'apiKeys.providerHint',
    url: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'ai.openai',
    section: 'ai',
    name: 'OpenAI',
    hintKey: 'apiKeys.providerHint',
    url: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'ai.anthropic',
    section: 'ai',
    name: 'Anthropic',
    hintKey: 'apiKeys.providerHint',
    url: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'ai.openrouter',
    section: 'ai',
    name: 'OpenRouter',
    hintKey: 'apiKeys.providerHint',
    url: 'https://openrouter.ai/keys',
  },
  {
    id: 'rates.fiat',
    section: 'rates',
    name: 'Exchange rates',
    hintKey: 'apiKeys.fiatHint',
    url: 'https://www.exchangerate-api.com/',
  },
  {
    id: 'rates.crypto',
    section: 'rates',
    name: 'CoinGecko',
    hintKey: 'apiKeys.cryptoHint',
    url: 'https://www.coingecko.com/en/api',
  },
  {
    id: 'rates.metalsApiKey',
    section: 'metals',
    name: 'Metals-API',
    hintKey: 'apiKeys.metalsHint',
    url: 'https://metals-api.com/',
  },
];

export const slotsIn = (section: KeySection): KeySlot[] =>
  KEY_SLOTS.filter((slot) => slot.section === section);
