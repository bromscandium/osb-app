import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';

const BudgetsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.dashboard')}
    >
      <EmptyState
        icon="Target"
        title={t('budgets.empty')}
        hint={t('budgets.emptyHint')}
      />
    </Screen>
  );
};

export default BudgetsScreen;
