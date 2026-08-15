import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { useToast } from '@/components/overlays/Toast';
import {
  setTransactionTags,
  tagIdsForTransaction,
} from '@/lib/db/repositories/tags';
import { EmptyState } from '@/components/states/EmptyState';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import {
  duplicateTransaction,
  transactionQuery,
  transactionSummaryQuery,
  updateTransaction,
} from '@/lib/db/repositories/transactions';
import { fromMicros, microsFromRaw } from '@/lib/money';
import { useRatesStore } from '@/store/rates';
import { useLiveData } from '@/hooks/useLiveData';
import { useTheme } from '@/lib/theme';
import { useFormattingStore } from '@/store/formatting';
import { useBudgetWatch } from '@/features/budgets/hooks/useBudgetWatch';
import { AttachmentStrip } from '@/features/attachments/components/AttachmentStrip';
import { useAttachments } from '@/features/attachments/hooks/useAttachments';
import {
  appliedRate,
  rateText,
} from '@/features/transactions/domain/rate-fields';

const EditTransactionScreen = () => {
  const { t } = useTranslation();
  const submitRef = useRef<(() => Promise<void>) | null>(null);
  const router = useRouter();
  const toast = useToast();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const watchBudgets = useBudgetWatch();
  const photos = useAttachments(id);

  const [tagIds, setTagIds] = useState<string[]>([]);
  const { data: past } = useLiveData(
    () => transactionSummaryQuery(),
    ['transactions'],
  );

  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
  );
  const data = rows?.[0] ?? null;

  useEffect(() => {
    void tagIdsForTransaction(id).then(setTagIds);
  }, [id]);

  if (rows === undefined) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Loader />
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
    <Screen
      scroll
      back
      title={t('transactions.edit')}
      action={
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('transactions.duplicate')}
            onPress={() => {
              void duplicateTransaction(
                data.id,
                t('transactions.duplicateMark'),
              ).then((copy) => {
                toast(t('transactions.duplicated'), 'success');
                router.replace(`/transaction/${copy}`);
              });
            }}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Copy" size={20} color={theme.mutedForeground} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.save')}
            onPress={() => void submitRef.current?.()}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Check" size={22} color={theme.primary} />
          </Pressable>
        </View>
      }
    >
      <TransactionForm
        past={past ?? []}
        bindSubmit={(run) => {
          submitRef.current = run;
        }}
        onAttach={photos.add}
        initial={{
          type: data.type,
          amount: Math.abs(fromMicros(microsFromRaw(data.amount))).toFixed(2),
          currency: data.currency,
          occurredAt: data.occurredAt,
          accountId: data.accountId,
          counterAccountId: data.counterAccountId,
          categoryId: data.categoryId,
          payeeName: data.payeeName ?? '',
          note: data.note ?? '',
          rate:
            data.accountAmount === null || data.accountAmount === data.amount
              ? ''
              : rateText(appliedRate(data.amount, data.accountAmount)),
          baseRate: data.fxRate === 1 ? '' : rateText(data.fxRate),
          received:
            data.counterAmount === null
              ? ''
              : String(fromMicros(microsFromRaw(data.counterAmount))),
        }}
        tagIds={tagIds}
        onTagsChange={setTagIds}
        below={
          <AttachmentStrip
            photos={photos.photos}
            onAdd={photos.add}
            onRemove={photos.remove}
          />
        }
        onSubmit={async (values, payeeName) => {
          await updateTransaction(
            data.id,
            values,
            payeeName,
            useRatesStore.getState().table,
            baseCurrency,
          );
          await watchBudgets();
          await setTransactionTags(data.id, tagIds);
          toast(t('transactions.updated'), 'success');
          router.back();
        }}
      />
    </Screen>
  );
};

export default EditTransactionScreen;
