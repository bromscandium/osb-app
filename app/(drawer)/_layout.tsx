import Drawer from 'expo-router/drawer';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useDailyRates } from '@/features/rates/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/useDueRecurrences';
import { DrawerContent } from '@/components/navigation/DrawerContent';
import { DRAWER_GROUPS } from '@/features/navigation/drawer-items';
import { useTheme } from '@/lib/theme';

const DrawerLayout = () => {
  const { t } = useTranslation();
  const theme = useTheme();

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
      swipeEdgeWidth: 80,
      swipeMinDistance: 20,
      drawerStatusBarAnimation: 'fade' as const,
    }),
    [theme.background, theme.card],
  );

  return (
    <Drawer drawerContent={renderContent} screenOptions={screenOptions}>
      <Drawer.Screen name="(tabs)" options={{ headerShown: false }} />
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
