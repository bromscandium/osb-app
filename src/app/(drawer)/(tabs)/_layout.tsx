import { TopTabs } from 'expo-router/js-top-tabs';
import { useMemo } from 'react';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { BottomChromeProvider } from '@/components/navigation/bottom-chrome';
import { ALL_TAB_NAMES } from '@/features/navigation/tab-config';
import { useTheme } from '@/lib/theme';
import { usePreferencesStore } from '@/store/preferences';

const TabsLayout = () => {
  const theme = useTheme();
  const visibleTabs = usePreferencesStore((state) => state.visibleTabs);

  const ordered = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  return (
    <BottomChromeProvider>
      <TopTabs
        tabBarPosition="bottom"
        tabBar={(props: MaterialTopTabBarProps) => <BottomTabBar {...props} />}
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
    </BottomChromeProvider>
  );
};

export default TabsLayout;
