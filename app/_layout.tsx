import '@/lib/i18n';
import '../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { db } from '@/lib/db';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import {
  navigationDarkTheme,
  navigationLightTheme,
} from '@/lib/theme/navigation';
import { usePreferencesStore } from '@/store/preferences';
import migrations from '../drizzle/migrations';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 60_000 } },
});

const RootLayout = () => {
  const scheme = useResolvedScheme();
  const theme = useTheme();
  const isDark = scheme === 'dark';
  const { success, error } = useMigrations(db, migrations);
  const hydrate = usePreferencesStore((state) => state.hydrate);

  useEffect(() => {
    if (!success) return;
    void hydrate();
  }, [success, hydrate]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: theme.background }}
      className={isDark ? 'dark' : ''}
    >
      <SafeAreaProvider>
        <ThemeProvider
          value={isDark ? navigationDarkTheme : navigationLightTheme}
        >
          <QueryClientProvider client={queryClient}>
            <StatusBar style={isDark ? 'light' : 'dark'} />
            {error ? (
              <View className="flex-1 items-center justify-center bg-background px-8">
                <Text variant="heading" tone="destructive">
                  Database migration failed
                </Text>
                <Text variant="caption" className="mt-2 w-full text-center">
                  {error.message}
                </Text>
              </View>
            ) : !success ? (
              <View className="flex-1 items-center justify-center bg-background">
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : (
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.background },
                  animation: 'fade',
                }}
              >
                <Stack.Screen name="(drawer)" />
                <Stack.Screen
                  name="transaction/new"
                  options={{ presentation: 'modal' }}
                />
              </Stack>
            )}
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
