import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { BackButton } from '@/components/navigation/BackButton';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import { partAmount } from '@/features/transactions/split';
import {
  createSplitTransaction,
  createTransaction,
  defaultOccurredAt,
} from '@/features/transactions/queries';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen
      scroll
      leading={<BackButton label={t('common.back')} />}
      title={t('transactions.new')}
      className="px-4"
    >
      <TransactionForm
        submitLabel={t('common.save')}
        initial={{
          type: 'expense',
          amount: '',
          currency: 'UAH',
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
        onSubmit={async (values, payeeName) => {
          await createTransaction(values, payeeName);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
