import { TopTabs } from 'expo-router/js-top-tabs';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AssistantButton } from '@/components/navigation/AssistantButton';
import { FolderChips } from '@/components/navigation/FolderChips';
import { ALL_TAB_NAMES, DASHBOARD_TITLE_KEY } from '@/config/tab-config';
import { useTheme } from '@/lib/theme';
import { useChromeStore } from '@/store/chrome';
import { useNavigationStore } from '@/store/navigation';

const FoldersLayout = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);
  const action = useChromeStore((state) => state.action);
  const below = useChromeStore((state) => state.below);

  const ordered = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScreenHeader
        leading={<AssistantButton />}
        title={t(DASHBOARD_TITLE_KEY)}
        action={action}
        below={
          <View className="gap-3">
            <FolderChips />
            {below}
          </View>
        }
      />

      <TopTabs
        tabBar={() => null}
        screenOptions={{
          sceneStyle: { backgroundColor: theme.background },
          swipeEnabled: true,
          lazy: true,
        }}
      >
        {ordered.map((name) => (
          <TopTabs.Screen key={name} name={name} />
        ))}
      </TopTabs>
    </View>
  );
};

export default FoldersLayout;
