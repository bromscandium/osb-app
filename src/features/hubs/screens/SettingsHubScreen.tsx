import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { SETTINGS_GROUPS } from '@/config/hub-config';
import { HubList } from '@/features/hubs/components/HubList';
import { useFolderChrome } from '@/features/navigation/hooks/useFolderChrome';

const SettingsHubScreen = () => {
  const { t } = useTranslation();

  useFolderChrome(null);

  return (
    <Screen scroll edges={{ top: false }}>
      <View className="gap-5">
        {SETTINGS_GROUPS.map((group) => (
          <View key={group.key} className="gap-2">
            <Text variant="label" tone="muted" className="uppercase">
              {t(group.titleKey)}
            </Text>

            <HubList entries={group.entries} />
          </View>
        ))}
      </View>
    </Screen>
  );
};

export default SettingsHubScreen;
