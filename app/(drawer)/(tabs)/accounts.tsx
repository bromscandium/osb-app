import { Wallet } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';

const AccountsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen title={t('accounts.title')}>
      <EmptyState
        icon={Wallet}
        title={t('accounts.empty')}
        hint={t('accounts.emptyHint')}
      />
    </Screen>
  );
};

export default AccountsScreen;
