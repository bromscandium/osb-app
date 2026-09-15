import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { PREFILL_FIELDS } from '@/features/transactions/domain/prefill-fields';
import { useAutoDraft } from '@/features/notifications/hooks/useAutoDraft';
import { useTransactionPrefs } from '@/store/transaction-prefs';

const TransactionSettingsScreen = () => {
  const { t } = useTranslation();

  const router = useRouter();
  const [autoDraft, setAutoDraft] = useAutoDraft();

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

        <Section title={t('transactions.receiptTitle')}>
          <ToggleRow
            label={t('transactions.receiptButton')}
            value={prefs.receiptButton}
            onValueChange={(value) => void change('receiptButton', value)}
          />

          {prefs.receiptButton ? (
            <ToggleRow
              label={t('transactions.receiptAttach')}
              value={prefs.receiptAttach}
              onValueChange={(value) => void change('receiptAttach', value)}
            />
          ) : null}
        </Section>

        <Section title={t('transactions.itemsTitle')}>
          <ToggleRow
            label={t('transactions.separateItems')}
            value={prefs.separateItems}
            onValueChange={(value) => void change('separateItems', value)}
          />
        </Section>

        <Section title={t('connections.banksTitle')}>
          <ToggleRow
            label={t('transactions.bankDraftFirst')}
            value={prefs.bankDraftFirst}
            onValueChange={(value) => void change('bankDraftFirst', value)}
          />

          <ToggleRow
            label={t('notices.autoDraft')}
            hint={t('notices.autoDraftHint')}
            value={autoDraft}
            onValueChange={(value) => void setAutoDraft(value)}
          />

          <Button
            variant="outline"
            label={t('tabs.banks')}
            onPress={() => router.push('/banks')}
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
