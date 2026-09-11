import { Screen } from '@/components/layout/Screen';
import { ALL_SETTINGS_ENTRIES } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';
import { useHubFacts } from '@/features/hubs/hooks/useHubFacts';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';

const SettingsHubScreen = () => {
  const facts = useHubFacts();

  useFolderChrome(null);

  return (
    <Screen scroll edges={{ top: false }}>
      <HubList entries={ALL_SETTINGS_ENTRIES} facts={facts} />
    </Screen>
  );
};

export default SettingsHubScreen;
