import { TopTabs } from 'expo-router/js-top-tabs';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSpaceProvider } from '@/components/navigation/BottomSpace';
import { TabChrome } from '@/components/navigation/TabChrome';
import { ISLAND_GAP, tabBarHeight } from '@/config/layout';
import { ASSISTANT_NODE, SETTINGS_NODE } from '@/config/hub-config';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import {
  useNodeBack,
  type NodeNavigation,
  type NodeState,
} from '@/features/navigation/hooks/useNodeBack';
import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';
import { useTheme } from '@/lib/theme';
import { useNavigationStore } from '@/store/navigation';

export const unstable_settings = { initialRouteName: 'index' };

interface ChromeProps {
  folders: readonly string[];
  state: NodeState;
  navigation: NodeNavigation;
}

const Chrome = ({ folders, state, navigation }: ChromeProps) => {
  useNodeBack(state, navigation, folders);

  return <TabChrome folders={folders} state={state} navigation={navigation} />;
};

const TabsLayout = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const fontScale = useAppearanceStore((state) => state.fontScale);
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);

  useDailyRates(true);
  useDueRecurrences();

  const folders = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  const order = useMemo(
    () => [ASSISTANT_NODE, ...folders, SETTINGS_NODE],
    [folders],
  );

  return (
    <BottomSpaceProvider
      extra={
        tabBarHeight(fontScale, FONT_SIZES.caption * LINE_HEIGHT_RATIO) +
        insets.bottom +
        ISLAND_GAP
      }
    >
      <TopTabs
        tabBarPosition="top"
        tabBar={(props: MaterialTopTabBarProps) => (
          <Chrome folders={folders} {...props} />
        )}
        screenOptions={{
          sceneStyle: { backgroundColor: theme.background },
          swipeEnabled: true,
          lazy: true,
        }}
      >
        {order.map((name) => (
          <TopTabs.Screen key={name} name={name} />
        ))}
      </TopTabs>
    </BottomSpaceProvider>
  );
};

export default TabsLayout;
