import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import type { TranslationKey } from '@/lib/i18n/keys';
import {
  useTransactionPrefs,
  type TransactionPref,
} from '@/store/transaction-prefs';

const FILLS: { pref: TransactionPref; labelKey: TranslationKey }[] = [
  { pref: 'fillsAmount', labelKey: 'transactions.amount' },
  { pref: 'fillsCurrency', labelKey: 'transactions.currency' },
  { pref: 'fillsAccount', labelKey: 'transactions.account' },
  { pref: 'fillsCategory', labelKey: 'transactions.category' },
  { pref: 'fillsNote', labelKey: 'transactions.note' },
  { pref: 'fillsTags', labelKey: 'transactions.tags' },
];

const TransactionSettingsScreen = () => {
  const { t } = useTranslation();

  const prefs = useTransactionPrefs();
  const change = useTransactionPrefs((state) => state.set);

  return (
    <DrawerScreen scroll title={t('transactions.settings')}>
      <Stack>
        <Section title={t('transactions.addingTitle')}>
          <ToggleRow
            label={t('transactions.suggestItems')}
            value={prefs.suggestItems}
            onValueChange={(value) => void change('suggestItems', value)}
          />

          <ToggleRow
            label={t('transactions.fromLast')}
            value={prefs.fromLast}
            onValueChange={(value) => void change('fromLast', value)}
          />
        </Section>

        <Section title={t('transactions.assistantTitle')}>
          <ToggleRow
            label={t('transactions.assistantButton')}
            value={prefs.assistantButton}
            onValueChange={(value) => void change('assistantButton', value)}
          />

          {prefs.assistantButton ? (
            <ToggleRow
              label={t('transactions.assistantVoiceFirst')}
              value={prefs.assistantVoiceFirst}
              onValueChange={(value) =>
                void change('assistantVoiceFirst', value)
              }
            />
          ) : null}

          <ToggleRow
            label={t('transactions.assistantAutoSave')}
            value={prefs.assistantAutoSave}
            onValueChange={(value) => void change('assistantAutoSave', value)}
          />
        </Section>

        {prefs.suggestItems || prefs.fromLast ? (
          <Section title={t('transactions.fillsTitle')}>
            {FILLS.map(({ pref, labelKey }) => (
              <ToggleRow
                key={pref}
                label={t(labelKey)}
                value={prefs[pref]}
                onValueChange={(value) => void change(pref, value)}
              />
            ))}
          </Section>
        ) : null}
      </Stack>
    </DrawerScreen>
  );
};

export default TransactionSettingsScreen;
