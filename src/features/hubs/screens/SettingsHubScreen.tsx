import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { SETTINGS_SECTIONS } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';

const SettingsHubScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll title={t('settings.title')}>
      <HubList sections={SETTINGS_SECTIONS} />
    </Screen>
  );
};

export default SettingsHubScreen;
