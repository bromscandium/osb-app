import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Text } from '@/components/ui/Text';
import { useTransactionPrefs } from '@/store/transaction-prefs';

const TransactionSettingsScreen = () => {
  const { t } = useTranslation();

  const suggestItems = useTransactionPrefs((state) => state.suggestItems);
  const fillsAmount = useTransactionPrefs((state) => state.fillsAmount);
  const fillsAccount = useTransactionPrefs((state) => state.fillsAccount);
  const fillsCategory = useTransactionPrefs((state) => state.fillsCategory);
  const change = useTransactionPrefs((state) => state.set);

  return (
    <Screen scroll back title={t('transactions.settings')}>
      <Stack>
        <Section
          title={t('transactions.addingTitle')}
          hint={t('transactions.addingHint')}
        >
          <ToggleRow
            label={t('transactions.suggestItems')}
            value={suggestItems}
            onValueChange={(value) => void change('suggestItems', value)}
          />

          <Text variant="caption" className="pt-1">
            {t('transactions.suggestItemsHint')}
          </Text>
        </Section>

        {suggestItems ? (
          <Section
            title={t('transactions.fillsTitle')}
            hint={t('transactions.fillsHint')}
          >
            <ToggleRow
              label={t('transactions.amount')}
              value={fillsAmount}
              onValueChange={(value) => void change('fillsAmount', value)}
            />

            <ToggleRow
              label={t('transactions.account')}
              value={fillsAccount}
              onValueChange={(value) => void change('fillsAccount', value)}
            />

            <ToggleRow
              label={t('transactions.category')}
              value={fillsCategory}
              onValueChange={(value) => void change('fillsCategory', value)}
            />
          </Section>
        ) : null}
      </Stack>
    </Screen>
  );
};

export default TransactionSettingsScreen;
