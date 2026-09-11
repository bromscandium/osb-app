import { View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { SETTINGS_GROUPS } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';
import { useHubFacts } from '@/features/hubs/hooks/useHubFacts';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';

const SettingsHubScreen = () => {
  const facts = useHubFacts();

  useFolderChrome(null);

  return (
    <Screen scroll edges={{ top: false }}>
      <View className="gap-4">
        {SETTINGS_GROUPS.map((group) => (
          <HubList key={group.key} entries={group.entries} facts={facts} />
        ))}
      </View>
    </Screen>
  );
};

export default SettingsHubScreen;
