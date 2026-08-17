import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BackHandler, Pressable } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Screen } from '@/components/layout/Screen';
import { useToast } from '@/components/overlays/Toast';
import { FROM_WIDGET } from '@/config/links';
import { useFormattingStore } from '@/store/formatting';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { readPrefill } from '@/features/transactions/domain/prefill';
import { setTransactionTags } from '@/lib/db/repositories/tags';
import { useRatesStore } from '@/store/rates';
import { useLiveData } from '@/hooks/useLiveData';
import {
  transactionSummaryQuery,
  createSplitTransaction,
  createTransaction,
  defaultOccurredAt,
} from '@/lib/db/repositories/transactions';
import { useTheme } from '@/lib/theme';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const watchBudgets = useBudgetWatch();
  const [tagIds, setTagIds] = useState<string[]>([]);
  const { data: past } = useLiveData(
    () => transactionSummaryQuery(),
    ['transactions'],
  );
  const theme = useTheme();
  const submitRef = useRef<(() => Promise<void>) | null>(null);

  const params = useLocalSearchParams();
  const cameFromWidget = params.from === FROM_WIDGET;
  const prefill = readPrefill(params);

  const leave = () => {
    toast(t('transactions.created'), 'success');
    if (cameFromWidget) BackHandler.exitApp();
    else router.back();
  };

  return (
    <Screen
      scroll
      back
      title={t('transactions.new')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          onPress={() => void submitRef.current?.()}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon name="Check" size={22} color={theme.primary} />
        </Pressable>
      }
    >
      <TransactionForm
        past={past ?? []}
        startsFromLast
        bindSubmit={(run) => {
          submitRef.current = run;
        }}
        initial={{
          type: prefill.type,
          amount: prefill.amount,
          currency: prefill.currency ?? baseCurrency,
          occurredAt: prefill.occurredAt ?? defaultOccurredAt(),
          accountId: null,
          counterAccountId: null,
          categoryId: null,
          payeeName: prefill.payeeName,
          note: prefill.note,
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
              accountId: part.accountId,
              amount: partAmount(part),
              note: part.note,
              income: part.income,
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
