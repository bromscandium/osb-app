import Drawer from 'expo-router/drawer';
import { useTranslation } from 'react-i18next';

import { DrawerContent } from '@/components/navigation/DrawerContent';
import { DRAWER_GROUPS } from '@/features/navigation/drawer-items';
import { useTheme } from '@/lib/theme';

const DrawerLayout = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Drawer
      drawerContent={(props) => <DrawerContent {...props} />}
      screenOptions={{
        // Drawer screens draw the app's own ScreenHeader, as tab and stack
        // screens do. Leaving the native header on gave those pages a second,
        // differently styled one.
        headerShown: false,
        sceneStyle: { backgroundColor: theme.background },
        drawerStyle: { backgroundColor: theme.card },
        drawerType: 'slide',
        swipeEdgeWidth: 80,
        swipeMinDistance: 20,
        drawerStatusBarAnimation: 'fade',
      }}
    >
      <Drawer.Screen name="(tabs)" options={{ headerShown: false }} />
      {DRAWER_GROUPS.flatMap((group) => group.entries)
        .filter((entry) => entry.name !== '(tabs)')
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
