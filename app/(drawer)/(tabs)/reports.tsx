import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { DrawerButton } from '@/components/navigation/DrawerButton';
import { EmptyState } from '@/components/states/empty-state';

const ReportsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen
      edges={{ bottom: false }}
      leading={<DrawerButton label={t('common.menu')} />}
      title={t('tabs.dashboard')}
    >
      <EmptyState
        icon="ChartPie"
        title={t('reports.empty')}
        hint={t('reports.emptyHint')}
      />
    </Screen>
  );
};

export default ReportsScreen;
