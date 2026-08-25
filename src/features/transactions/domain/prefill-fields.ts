import type { TranslationKey } from '@/lib/i18n/keys';
import type { TransactionPref } from '@/store/transaction-prefs';

export interface PrefillField {
  pref: TransactionPref;
  labelKey: TranslationKey;
}

export const PREFILL_FIELDS: readonly PrefillField[] = [
  { pref: 'fillsAmount', labelKey: 'transactions.amount' },
  { pref: 'fillsCurrency', labelKey: 'transactions.currency' },
  { pref: 'fillsAccount', labelKey: 'transactions.account' },
  { pref: 'fillsCategory', labelKey: 'transactions.category' },
  { pref: 'fillsNote', labelKey: 'transactions.note' },
  { pref: 'fillsTags', labelKey: 'transactions.tags' },
];
