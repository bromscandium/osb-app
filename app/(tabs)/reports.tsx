import { ChartPie } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';

const ReportsScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen title={t('reports.title')}>
      <EmptyState
        icon={ChartPie}
        title={t('reports.empty')}
        hint={t('reports.emptyHint')}
      />
    </Screen>
  );
};

export default ReportsScreen;
