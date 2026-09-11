import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { SETTINGS_ENTRIES } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';

const SettingsHubScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll title={t('settings.title')}>
      <HubList entries={SETTINGS_ENTRIES} />
    </Screen>
  );
};

export default SettingsHubScreen;
