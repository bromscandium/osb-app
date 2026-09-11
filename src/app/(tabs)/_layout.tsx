import { TopTabs } from 'expo-router/js-top-tabs';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { BottomSpaceProvider } from '@/components/navigation/BottomSpace';
import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { NODES } from '@/config/hub-config';
import {
  useNodeBack,
  type NodeNavigation,
  type NodeState,
} from '@/features/navigation/hooks/useNodeBack';
import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ISLAND_GAP, tabBarHeight } from '@/config/layout';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';
import { useTheme } from '@/lib/theme';

interface BarProps {
  state: NodeState;
  navigation: NodeNavigation;
}

const NodeBar = ({ state, navigation }: BarProps) => {
  useNodeBack(state, navigation);

  return <BottomTabBar entries={NODES} state={state} navigation={navigation} />;
};

export const unstable_settings = { initialRouteName: '(dashboard)' };

const TabsLayout = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const fontScale = useAppearanceStore((state) => state.fontScale);

  useDailyRates(true);
  useDueRecurrences();

  return (
    <BottomSpaceProvider
      extra={
        tabBarHeight(fontScale, FONT_SIZES.caption * LINE_HEIGHT_RATIO) +
        insets.bottom +
        ISLAND_GAP
      }
    >
      <TopTabs
        tabBarPosition="bottom"
        tabBar={(props: MaterialTopTabBarProps) => <NodeBar {...props} />}
        screenOptions={{
          sceneStyle: { backgroundColor: theme.background },
          swipeEnabled: true,
          lazy: true,
        }}
      >
        {NODES.map((node) => (
          <TopTabs.Screen key={node.name} name={node.name} />
        ))}
      </TopTabs>
    </BottomSpaceProvider>
  );
};

export default TabsLayout;
