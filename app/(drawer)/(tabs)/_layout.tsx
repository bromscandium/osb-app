import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { TopTabs } from 'expo-router/js-top-tabs';

import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { TAB_ENTRIES } from '@/features/navigation/tab-items';
import { useTheme } from '@/lib/theme';

const TabsLayout = () => {
  const theme = useTheme();

  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props: MaterialTopTabBarProps) => <BottomTabBar {...props} />}
      screenOptions={{
        sceneStyle: { backgroundColor: theme.background },
        swipeEnabled: true,
      }}
    >
      {TAB_ENTRIES.map((entry) => (
        <TopTabs.Screen key={entry.name} name={entry.name} />
      ))}
    </TopTabs>
  );
};

export default TabsLayout;
