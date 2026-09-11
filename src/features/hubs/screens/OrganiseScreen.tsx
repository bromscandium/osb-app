import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { ORGANISE_ENTRIES } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';
import { useHubFacts } from '@/features/hubs/hooks/useHubFacts';

const OrganiseScreen = () => {
  const { t } = useTranslation();
  const facts = useHubFacts();

  return (
    <Screen scroll title={t('settings.organisation')}>
      <HubList entries={ORGANISE_ENTRIES} facts={facts} />
    </Screen>
  );
};

export default OrganiseScreen;
