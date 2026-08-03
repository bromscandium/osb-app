import { Target } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';

const BudgetsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen title={t('budgets.title')}>
      <EmptyState
        icon={Target}
        title={t('budgets.empty')}
        hint={t('budgets.emptyHint')}
      />
    </Screen>
  );
};

export default BudgetsScreen;
