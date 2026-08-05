import '@/lib/i18n';
import '../../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack, ThemeProvider } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { vars } from 'nativewind';
import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { db, ensureLookupData } from '@/lib/db';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { buildNavigationTheme } from '@/lib/theme/navigation';
import { paletteToVars } from '@/lib/theme/vars';
import { CustomLoader } from '@/components/customs/CustomLoader';
import { ToastProvider } from '@/components/customs/CustomToast';
import { LockGate } from '@/features/security/LockGate';
import { usePreferencesStore } from '@/store/preferences';
import migrations from '../../drizzle/migrations';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 60_000 } },
});

void SplashScreen.preventAutoHideAsync();

const RootLayout = () => {
  const { t } = useTranslation();
  const scheme = useResolvedScheme();
  const palette = useTheme();
  const isDark = scheme === 'dark';
  const { success, error } = useMigrations(db, migrations);
  const hydrate = usePreferencesStore((state) => state.hydrate);
  const hydrated = usePreferencesStore((state) => state.hydrated);

  const ready = success && hydrated;

  const themeVars = useMemo(() => vars(paletteToVars(palette)), [palette]);
  const navigationTheme = useMemo(
    () => buildNavigationTheme(scheme, palette),
    [scheme, palette],
  );

  useEffect(() => {
    if (!success) return;
    void ensureLookupData().then(hydrate);
  }, [success, hydrate]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.background);
  }, [palette.background]);

  useEffect(() => {
    if (!ready && !error) return;
    void SplashScreen.hideAsync();
  }, [ready, error]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View
        style={[{ flex: 1, backgroundColor: palette.background }, themeVars]}
        className={isDark ? 'dark' : ''}
      >
        <SafeAreaProvider>
          <ThemeProvider value={navigationTheme}>
            <QueryClientProvider client={queryClient}>
              <ToastProvider>
                <LockGate>
                  <StatusBar style={isDark ? 'light' : 'dark'} />
                  {error ? (
                    <View className="flex-1 items-center justify-center bg-background px-8">
                      <Text variant="heading" tone="destructive">
                        {t('errors.migrationFailed')}
                      </Text>
                      <Text
                        variant="caption"
                        className="mt-2 w-full text-center"
                      >
                        {error.message}
                      </Text>
                    </View>
                  ) : !ready ? (
                    <View className="flex-1 items-center justify-center bg-background">
                      <CustomLoader size={56} />
                    </View>
                  ) : (
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: palette.background },
                      }}
                    >
                      <Stack.Screen name="(drawer)" />
                      <Stack.Screen
                        name="transaction/new"
                        options={{ presentation: 'modal' }}
                      />
                      <Stack.Screen
                        name="pin"
                        options={{ presentation: 'modal' }}
                      />
                    </Stack>
                  )}
                </LockGate>
              </ToastProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
