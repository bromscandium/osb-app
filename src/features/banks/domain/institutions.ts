import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export const accessKinds = ['api', 'notifications', 'manual'] as const;
export type Access = (typeof accessKinds)[number];

export const holdingKinds = ['bank', 'crypto'] as const;
export type Holding = (typeof holdingKinds)[number];

export interface Institution {
  id: string;
  name: string;
  country: string;
  holds: Holding;
  access: Access;
  providerId: string | null;
  icon: IconName;
  hintKey: TranslationKey;
}

const reads = (
  id: string,
  name: string,
  country: string,
  holds: Holding = 'bank',
): Institution => ({
  id,
  name,
  country,
  holds,
  access: 'notifications',
  providerId: null,
  icon: holds === 'crypto' ? 'Bitcoin' : 'Landmark',
  hintKey: 'connections.hintNotifications',
});

export const institutions: readonly Institution[] = [
  {
    id: 'monobank',
    name: 'Monobank',
    country: 'UA',
    holds: 'bank',
    access: 'api',
    providerId: 'monobank',
    icon: 'Monobank',
    hintKey: 'connections.hintMonobank',
  },
  reads('privatbank', 'PrivatBank', 'UA'),
  reads('abank', 'A-Bank', 'UA'),
  reads('oschadbank', 'Oschadbank', 'UA'),
  reads('pumb', 'PUMB', 'UA'),
  reads('izibank', 'izibank', 'UA'),
  reads('sensebank', 'Sense Bank', 'UA'),
  reads('raiffeisen', 'Raiffeisen Bank', 'UA'),
  reads('ukrsibbank', 'UKRSIBBANK', 'UA'),
  reads('csob', 'ČSOB', 'CZ'),
  reads('airbank', 'Air Bank', 'CZ'),
  reads('moneta', 'MONETA', 'CZ'),
  reads('komercni', 'Komerční banka', 'CZ'),
  reads('raiffeisencz', 'Raiffeisenbank', 'CZ'),
  reads('unicredit', 'UniCredit', 'EU'),
  reads('slsp', 'Slovenská sporiteľňa', 'SK'),
  reads('vub', 'VÚB banka', 'SK'),
  reads('tatrabanka', 'Tatra banka', 'SK'),
  reads('erste', 'Erste Bank', 'AT'),
  {
    id: 'revolut',
    name: 'Revolut',
    country: 'EU',
    holds: 'bank',
    access: 'notifications',
    providerId: null,
    icon: 'Revolut',
    hintKey: 'connections.hintNotifications',
  },
  { ...reads('wise', 'Wise', 'EU'), icon: 'Wise' as const },
  { ...reads('n26', 'N26', 'EU'), icon: 'N26' as const },
  { ...reads('paypal', 'PayPal', 'EU'), icon: 'PayPal' as const },
  {
    id: 'binance',
    name: 'Binance',
    country: 'XX',
    holds: 'crypto',
    access: 'api',
    providerId: 'binance',
    icon: 'Binance',
    hintKey: 'connections.hintBinance',
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    country: 'XX',
    holds: 'crypto',
    access: 'manual',
    providerId: null,
    icon: 'Coinbase',
    hintKey: 'connections.hintCoinbase',
  },
  reads('cryptocom', 'Crypto.com', 'XX', 'crypto'),
];

export const ACCESS_LABELS: Record<Access, TranslationKey> = {
  api: 'connections.accessApi',
  notifications: 'connections.accessNotifications',
  manual: 'connections.accessManual',
};

export const institutionById = (id: string): Institution | null =>
  institutions.find((entry) => entry.id === id) ?? null;

export const connectableNow = (institution: Institution): boolean =>
  institution.access === 'api' && institution.providerId !== null;

export const holdingOf = (institutionId: string | null): Holding =>
  institutions.find((entry) => entry.id === institutionId)?.holds ?? 'bank';
