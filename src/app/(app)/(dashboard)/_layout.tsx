import { TopTabs } from 'expo-router/js-top-tabs';
import { useMemo } from 'react';
import type { MaterialTopTabBarProps } from 'expo-router/js-top-tabs';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabBar } from '@/components/navigation/BottomTabBar';
import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { BottomSpaceProvider } from '@/components/navigation/BottomSpace';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import { tabBarHeight } from '@/config/layout';
import { FONT_SIZES, LINE_HEIGHT_RATIO } from '@/lib/theme/typography';
import { useTheme } from '@/lib/theme';
import { useAppearanceStore } from '@/store/appearance';
import { useNavigationStore } from '@/store/navigation';

const TabsLayout = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const fontScale = useAppearanceStore((state) => state.fontScale);
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);

  useDailyRates(true);
  useDueRecurrences();

  const ordered = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  return (
    <BottomSpaceProvider
      extra={
        tabBarHeight(fontScale, FONT_SIZES.caption * LINE_HEIGHT_RATIO) +
        insets.bottom
      }
    >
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
    </BottomSpaceProvider>
  );
};

export default TabsLayout;
