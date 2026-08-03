import { TopTabs } from 'expo-router/js-top-tabs';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { ALL_TAB_NAMES } from '@/features/navigation/tab-config';
import { useTheme } from '@/lib/theme';
import { usePreferencesStore } from '@/store/preferences';

const TabsLayout = () => {
  const theme = useTheme();
  const visibleTabs = usePreferencesStore((state) => state.visibleTabs);

  // Every route is registered so it stays navigable; hidden ones simply have
  // no button in the bar.
  const ordered = [
    ...visibleTabs,
    ...ALL_TAB_NAMES.filter((name) => !visibleTabs.includes(name)),
  ];

  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props: MaterialTopTabBarProps) => <BottomTabBar {...props} />}
      screenOptions={{
        sceneStyle: { backgroundColor: theme.background },
        swipeEnabled: true,
      }}
    >
      {ordered.map((name) => (
        <TopTabs.Screen key={name} name={name} />
      ))}
    </TopTabs>
  );
};

export default TabsLayout;
