import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import {
  createTransaction,
  defaultOccurredAt,
} from '@/features/transactions/queries';

const NewTransactionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen
      scroll
      title={t('transactions.new')}
      edges={{ top: true }}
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
        onSubmit={async (values, payeeName) => {
          await createTransaction(values, payeeName);
          router.back();
        }}
      />
    </Screen>
  );
};

export default NewTransactionScreen;
