import Drawer from 'expo-router/drawer';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';

import { useDailyRates } from '@/features/rates/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/useDueRecurrences';
import { DrawerContent } from '@/components/navigation/DrawerContent';
import { DRAWER_GROUPS } from '@/features/navigation/drawer-items';
import { EDGE_SWIPE_WIDTH } from '@/features/navigation/drawer-swipe';
import { useNavigationStore } from '@/store/navigation';
import { useTheme } from '@/lib/theme';

const DrawerLayout = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const atFirstTab = useNavigationStore((store) => store.atFirstTab);

  useDailyRates(true);
  useDueRecurrences();

  const renderContent = useCallback(
    (props: React.ComponentProps<typeof DrawerContent>) => (
      <DrawerContent {...props} />
    ),
    [],
  );

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      sceneStyle: { backgroundColor: theme.background },
      drawerStyle: { backgroundColor: theme.card },
      drawerType: 'slide' as const,
      swipeEdgeWidth: width,
      swipeMinDistance: 20,
      drawerStatusBarAnimation: 'fade' as const,
    }),
    [theme.background, theme.card, width],
  );

  const tabsOptions = useMemo(
    () => ({
      headerShown: false,
      swipeEdgeWidth: atFirstTab ? width : EDGE_SWIPE_WIDTH,
    }),
    [atFirstTab, width],
  );

  return (
    <Drawer drawerContent={renderContent} screenOptions={screenOptions}>
      <Drawer.Screen name="(tabs)" options={tabsOptions} />
      {DRAWER_GROUPS.flatMap((group) => group.entries)
        .filter((entry) => entry.name !== '(tabs)' && !entry.href)
        .map((entry) => (
          <Drawer.Screen
            key={entry.name}
            name={entry.name}
            options={{ title: t(entry.labelKey) }}
          />
        ))}
    </Drawer>
  );
};

export default DrawerLayout;
