import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { BackButton } from '@/components/navigation/BackButton';
import { EmptyState } from '@/components/states/empty-state';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import {
  deleteTransaction,
  findTransaction,
  updateTransaction,
} from '@/features/transactions/queries';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';

const TransactionDetailScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, isPending } = useQuery({
    queryKey: ['transaction', id],
    queryFn: () => findTransaction(id),
  });

  if (isPending) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={theme.primary} />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen
        leading={<BackButton label={t('common.back')} />}
        title={t('transactions.edit')}
      >
        <EmptyState icon="Receipt" title={t('transactions.notFound')} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      leading={<BackButton label={t('common.back')} />}
      title={t('transactions.edit')}
      className="px-4"
    >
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
        onSubmit={async (values, payeeName) => {
          await updateTransaction(data.id, values, payeeName);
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
