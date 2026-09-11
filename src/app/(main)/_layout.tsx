import Drawer from 'expo-router/drawer';
import { useCallback, useMemo } from 'react';

import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { DrawerContent } from '@/components/navigation/DrawerContent';
import { EDGE_SWIPE_WIDTH } from '@/config/navigation';
import { useTheme } from '@/lib/theme';

const DrawerLayout = () => {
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
      swipeEnabled: true,
      swipeEdgeWidth: EDGE_SWIPE_WIDTH,
      swipeMinDistance: 12,
      drawerStatusBarAnimation: 'fade' as const,
    }),
    [theme.background, theme.card],
  );

  return (
    <Drawer
      backBehavior="initialRoute"
      drawerContent={renderContent}
      screenOptions={screenOptions}
    >
      <Drawer.Screen name="(dashboard)" />
    </Drawer>
  );
};

export default DrawerLayout;
