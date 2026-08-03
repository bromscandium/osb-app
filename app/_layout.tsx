import '@/lib/i18n';
import '../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import migrations from '../drizzle/migrations';
import { db, seedIfEmpty } from '@/lib/db';
import { useTheme } from '@/lib/theme';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 60_000 } },
});

const RootLayout = () => {
  const scheme = useColorScheme();
  const theme = useTheme();
  const { success, error } = useMigrations(db, migrations);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (!success) return;
    void seedIfEmpty().then(() => setSeeded(true));
  }, [success]);

  return (
    <GestureHandlerRootView
      style={{ flex: 1 }}
      className={scheme === 'dark' ? 'dark' : ''}
    >
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          {error ? (
            <View className="flex-1 items-center justify-center bg-background px-8">
              <Text variant="heading" tone="destructive">
                Database migration failed
              </Text>
              <Text variant="caption" className="mt-2 text-center">
                {error.message}
              </Text>
            </View>
          ) : !success || !seeded ? (
            <View className="flex-1 items-center justify-center bg-background">
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : (
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen
                name="transaction/new"
                options={{ presentation: 'modal' }}
              />
            </Stack>
          )}
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
