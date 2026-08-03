import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { CustomFab } from '@/components/customs/CustomFab';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';

const TransactionsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen
      edges={{ top: true, bottom: false }}
      title={t('transactions.title')}
    >
      <EmptyState
        icon="Receipt"
        title={t('transactions.empty')}
        hint={t('transactions.emptyHint')}
      />
      <CustomFab
        icon="Plus"
        label={t('transactions.new')}
        onPress={() => router.push('/transaction/new')}
      />
    </Screen>
  );
};

export default TransactionsScreen;
