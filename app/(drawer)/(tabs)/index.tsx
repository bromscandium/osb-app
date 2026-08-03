import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/lib/theme';

const TransactionsScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  return (
    <Screen
      edges={{ top: true, bottom: false }}
      title={t('transactions.title')}
      action={
        <Button
          size="icon"
          accessibilityLabel={t('transactions.new')}
          onPress={() => router.push('/transaction/new')}
        >
          <Plus color={theme.background} size={20} />
        </Button>
      }
    >
      <EmptyState
        icon="Receipt"
        title={t('transactions.empty')}
        hint={t('transactions.emptyHint')}
      />
    </Screen>
  );
};

export default TransactionsScreen;
