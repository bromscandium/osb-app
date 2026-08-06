import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { usePreferencesStore } from '@/store/preferences';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { partAmount } from '@/features/transactions/domain/split';
import { setTransactionTags } from '@/lib/db/repositories/tags';
import {
  createSplitTransaction,
  createTransaction,
  defaultOccurredAt,
} from '@/lib/db/repositories/transactions';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const baseCurrency = usePreferencesStore((state) => state.baseCurrency);
  const [tagIds, setTagIds] = useState<string[]>([]);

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
          );
          router.back();
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, payeeName) => {
          const id = await createTransaction(values, payeeName);
          await setTransactionTags(id, tagIds);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
