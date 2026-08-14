import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BackHandler } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { useToast } from '@/components/overlays/Toast';
import { FROM_WIDGET } from '@/config/links';
import { useFormattingStore } from '@/store/formatting';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { setTransactionTags } from '@/lib/db/repositories/tags';
import { useRatesStore } from '@/store/rates';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import {
  createSplitTransaction,
  createTransaction,
  defaultOccurredAt,
} from '@/lib/db/repositories/transactions';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const watchBudgets = useBudgetWatch();
  const [tagIds, setTagIds] = useState<string[]>([]);

  const { from } = useLocalSearchParams<{ from?: string }>();
  const cameFromWidget = from === FROM_WIDGET;

  const leave = () => {
    toast(t('transactions.created'), 'success');
    if (cameFromWidget) BackHandler.exitApp();
    else router.back();
  };

  return (
    <Screen scroll back title={t('transactions.new')}>
      <TransactionForm
        submitLabel={t('common.save')}
        initial={{
          type: 'expense',
          amount: '',
          currency: baseCurrency,
          occurredAt: defaultOccurredAt(),
          accountId: null,
          counterAccountId: null,
          categoryId: null,
          payeeName: '',
          note: '',
          rate: '',
          baseRate: '',
          received: '',
        }}
        onSubmitSplit={async (values, payeeName, parts) => {
          await createSplitTransaction(
            values,
            payeeName,
            parts.map((part) => ({
              categoryId: part.categoryId,
              amount: partAmount(part),
              note: part.note,
            })),
            useRatesStore.getState().table,
            baseCurrency,
          );
          await watchBudgets();
          leave();
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, payeeName) => {
          const id = await createTransaction(
            values,
            payeeName,
            useRatesStore.getState().table,
            baseCurrency,
          );
          await setTransactionTags(id, tagIds);
          await watchBudgets();
          leave();
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
