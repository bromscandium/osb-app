import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { HELP_ENTRIES } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';

const HelpHubScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll title={t('settings.help')}>
      <HubList entries={HELP_ENTRIES} />
    </Screen>
  );
};

export default HelpHubScreen;
