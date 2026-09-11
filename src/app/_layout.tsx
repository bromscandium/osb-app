import 'react-native-get-random-values';
import '@/lib/i18n';
import '../../global.css';

import Drawer from 'expo-router/drawer';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { LanguageSwap } from '@/components/overlays/LanguageSwap';
import { DrawerContent } from '@/components/navigation/DrawerContent';
import { Text } from '@/components/ui/Text';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useDailyRates } from '@/features/rates/hooks/useDailyRates';
import { useDueRecurrences } from '@/features/recurring/hooks/useDueRecurrences';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { AppProviders } from '@/providers/AppProviders';
import { LAYOUT } from '@/config/spacing';
import { EDGE_SWIPE_WIDTH } from '@/config/navigation';
import { useSystemBack } from '@/features/navigation/hooks/useSystemBack';

void SplashScreen.preventAutoHideAsync();

const MigrationFailed = ({ message }: { message: string }) => {
  const { t } = useTranslation();

  return (
    <View
      className={`flex-1 items-center justify-center bg-background ${LAYOUT.screenX}`}
    >
      <Text variant="heading" tone="destructive">
        {t('errors.migrationFailed')}
      </Text>
      <Text variant="caption" className="mt-2 w-full text-center">
        {message}
      </Text>
    </View>
  );
};

const Starting = () => (
  <View className="flex-1 items-center justify-center bg-background">
    <Loader size={56} />
  </View>
);

const Shell = () => {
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
    <Drawer drawerContent={renderContent} screenOptions={screenOptions}>
      <Drawer.Screen name="(app)" />
    </Drawer>
  );
};

const RootLayout = () => {
  const scheme = useResolvedScheme();
  const { ready, error } = useAppBootstrap();

  useSystemBack();

  return (
    <AppProviders>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {error ? (
        <MigrationFailed message={error.message} />
      ) : !ready ? (
        <Starting />
      ) : (
        <Shell />
      )}

      <LanguageSwap />
    </AppProviders>
  );
};

export default RootLayout;
