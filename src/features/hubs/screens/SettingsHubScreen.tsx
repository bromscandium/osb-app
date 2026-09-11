import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { ALL_SETTINGS_ENTRIES } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';
import { useHubFacts } from '@/features/hubs/hooks/useHubFacts';

const SettingsHubScreen = () => {
  const { t } = useTranslation();
  const facts = useHubFacts();

  return (
    <Screen scroll title={t('settings.title')}>
      <HubList entries={ALL_SETTINGS_ENTRIES} facts={facts} />
    </Screen>
  );
};

export default SettingsHubScreen;
