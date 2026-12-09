import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { PREFILL_FIELDS } from '@/features/transactions/domain/prefill-fields';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useAutoDraft } from '@/features/notifications/hooks/useAutoDraft';
import { RefreshSection } from '@/features/rates/components/RefreshSection';

const TransactionSettingsScreen = () => {
  const { t } = useTranslation();

  const prefs = useTransactionPrefs();
  const change = useTransactionPrefs((state) => state.set);
  const [autoDraft, setAutoDraft] = useAutoDraft();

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

          <ToggleRow
            label={t('transactions.scanReceipts')}
            value={prefs.scanReceipts}
            onValueChange={(value) => void change('scanReceipts', value)}
          />
        </Section>

        <RefreshSection />

        <Section title={t('transactions.incomingTitle')}>
          <ToggleRow
            label={t('transactions.bankDraftFirst')}
            value={prefs.bankDraftFirst}
            onValueChange={(value) => void change('bankDraftFirst', value)}
          />

          <ToggleRow
            label={t('notices.autoDraft')}
            value={autoDraft}
            onValueChange={(value) => void setAutoDraft(value)}
          />
        </Section>

        <Section title={t('transactions.itemsTitle')}>
          <ToggleRow
            label={t('transactions.separateItems')}
            value={prefs.separateItems}
            onValueChange={(value) => void change('separateItems', value)}
          />
        </Section>

        {prefs.suggestItems || prefs.fromLast ? (
          <Section title={t('transactions.fillsTitle')}>
            {PREFILL_FIELDS.map(({ pref, labelKey }) => (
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
