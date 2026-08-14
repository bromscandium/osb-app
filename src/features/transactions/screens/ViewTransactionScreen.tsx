import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Confirm } from '@/components/overlays/Confirm';
import { EmptyState } from '@/components/states/EmptyState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TransactionCard } from '@/features/transactions/components/TransactionCard';
import { useLiveData } from '@/hooks/useLiveData';
import {
  deleteTransaction,
  transactionQuery,
} from '@/lib/db/repositories/transactions';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { categoryListQuery } from '@/lib/db/repositories/categories';
import { microsFromRaw } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import { useFormattingStore } from '@/store/formatting';
import { useState } from 'react';

const ViewTransactionScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);

  const [removing, setRemoving] = useState(false);

  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
  );
  const { data: accounts } = useLiveData(() => accountListQuery, ['accounts']);
  const { data: categories } = useLiveData(
    () => categoryListQuery,
    ['categories'],
  );

  const row = rows?.[0] ?? null;

  if (rows === undefined) {
    return (
      <Screen back title={t('transactions.view')}>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );
  }

  if (!row) {
    return (
      <Screen back title={t('transactions.view')}>
        <EmptyState icon="Receipt" title={t('transactions.notFound')} />
      </Screen>
    );
  }

  const named = (accountId: string | null) =>
    (accounts ?? []).find((account) => account.id === accountId)?.name ?? null;

  const category = (categories ?? []).find(
    (entry) => entry.id === row.categoryId,
  );

  return (
    <Screen
      scroll
      back
      title={t('transactions.view')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.edit')}
          onPress={() => router.push(`/transaction/edit/${row.id}`)}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon name="Pencil" size={20} />
        </Pressable>
      }
    >
      <Confirm
        visible={removing}
        destructive
        title={t('transactions.deleted')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          void deleteTransaction(row.id).then(() => router.back());
        }}
      />

      <Stack>
        <Card>
          <TransactionCard
            locale={i18n.language}
            face={{
              type: row.type,
              title: category?.name ?? row.note ?? t('transactions.view'),
              categoryName: category?.name ?? null,
              categoryIcon: category?.icon ?? null,
              categoryColor: category?.color ?? null,
              accountName: named(row.accountId),
              counterAccountName: named(row.counterAccountId),
              amount: baseAmount(row, baseCurrency),
              currency: baseCurrency,
              ownAmount: microsFromRaw(row.amount),
              ownCurrency: row.currency,
              when: new Intl.DateTimeFormat(i18n.language, {
                dateStyle: 'full',
                timeStyle: 'short',
              }).format(new Date(row.occurredAt)),
              note: row.note,
            }}
          />
        </Card>

        <Button
          variant="destructive"
          label={t('common.delete')}
          onPress={() => setRemoving(true)}
        />
      </Stack>
    </Screen>
  );
};

export default ViewTransactionScreen;
