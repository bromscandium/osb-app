import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { HELP_SECTIONS } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';

const HelpHubScreen = () => {
  const { t } = useTranslation();

  return (
    <Screen scroll title={t('settings.help')}>
      <HubList sections={HELP_SECTIONS} />
    </Screen>
  );
};

export default HelpHubScreen;
