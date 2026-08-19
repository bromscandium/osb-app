import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export const accessKinds = ['api', 'notifications', 'manual'] as const;
export type Access = (typeof accessKinds)[number];

export interface Institution {
  id: string;
  name: string;
  country: string;
  access: Access;
  providerId: string | null;
  icon: IconName;
  hintKey: TranslationKey;
}

export const institutions: readonly Institution[] = [
  {
    id: 'monobank',
    name: 'Monobank',
    country: 'UA',
    access: 'api',
    providerId: 'monobank',
    icon: 'Monobank',
    hintKey: 'connections.hintMonobank',
  },
  {
    id: 'privatbank',
    name: 'PrivatBank',
    country: 'UA',
    access: 'notifications',
    providerId: null,
    icon: 'Landmark',
    hintKey: 'connections.hintNotifications',
  },
  {
    id: 'abank',
    name: 'A-Bank',
    country: 'UA',
    access: 'notifications',
    providerId: null,
    icon: 'Landmark',
    hintKey: 'connections.hintNotifications',
  },
  {
    id: 'revolut',
    name: 'Revolut',
    country: 'EU',
    access: 'notifications',
    providerId: null,
    icon: 'CreditCard',
    hintKey: 'connections.hintNotifications',
  },
  {
    id: 'tatrabanka',
    name: 'Tatra banka',
    country: 'SK',
    access: 'notifications',
    providerId: null,
    icon: 'Landmark',
    hintKey: 'connections.hintNotifications',
  },
  {
    id: 'unicredit',
    name: 'UniCredit',
    country: 'EU',
    access: 'notifications',
    providerId: null,
    icon: 'Landmark',
    hintKey: 'connections.hintNotifications',
  },
  {
    id: 'binance',
    name: 'Binance',
    country: 'XX',
    access: 'api',
    providerId: 'binance',
    icon: 'Binance',
    hintKey: 'connections.hintBinance',
  },
  {
    id: 'coinbase',
    name: 'Coinbase',
    country: 'XX',
    access: 'manual',
    providerId: null,
    icon: 'Bitcoin',
    hintKey: 'connections.hintCoinbase',
  },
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
