import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { ORGANISE_SECTIONS } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';

const OrganiseScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll title={t('settings.organisation')}>
      <HubList sections={ORGANISE_SECTIONS} />
    </Screen>
  );
};

export default OrganiseScreen;
