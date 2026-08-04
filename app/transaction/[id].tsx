import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { CustomLoader } from '@/components/customs/CustomLoader';
import { Screen } from '@/components/layout/screen';
import {
  setTransactionTags,
  tagIdsForTransaction,
} from '@/features/tags/queries';
import { EmptyState } from '@/components/states/empty-state';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import {
  deleteTransaction,
  findTransaction,
  updateTransaction,
} from '@/features/transactions/queries';
import { fromMicros, microsFromRaw } from '@/lib/money';

const TransactionDetailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [tagIds, setTagIds] = useState<string[]>([]);

  const { data, isPending } = useQuery({
    queryKey: ['transaction', id],
    queryFn: () => findTransaction(id),
  });

  useEffect(() => {
    void tagIdsForTransaction(id).then(setTagIds);
  }, [id]);

  if (isPending) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <CustomLoader />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen back title={t('transactions.edit')}>
        <EmptyState icon="Receipt" title={t('transactions.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen scroll back title={t('transactions.edit')} className="px-4">
      <TransactionForm
        submitLabel={t('common.save')}
        initial={{
          type: data.type,
          amount: Math.abs(fromMicros(microsFromRaw(data.amount))).toFixed(2),
          currency: data.currency,
          occurredAt: data.occurredAt,
          accountId: data.accountId,
          counterAccountId: data.counterAccountId,
          categoryId: data.categoryId,
          payeeName: '',
          note: data.note ?? '',
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        onSubmit={async (values, payeeName) => {
          await updateTransaction(data.id, values, payeeName);
          await setTransactionTags(data.id, tagIds);
          router.back();
        }}
        onDelete={async () => {
          await deleteTransaction(data.id);
          router.back();
        }}
      />
    </Screen>
  );
};

export default TransactionDetailScreen;
