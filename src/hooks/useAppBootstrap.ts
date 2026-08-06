import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';

import { db, ensureLookupData } from '@/lib/db';
import { useTheme } from '@/lib/theme';
import { usePreferencesStore } from '@/store/preferences';
import migrations from '../../drizzle/migrations';

export interface AppBootstrap {
  ready: boolean;
  error: Error | undefined;
}

export const useAppBootstrap = (): AppBootstrap => {
  const palette = useTheme();
  const { success, error } = useMigrations(db, migrations);
  const hydrate = usePreferencesStore((state) => state.hydrate);
  const hydrated = usePreferencesStore((state) => state.hydrated);

  const ready = success && hydrated;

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

  return { ready, error };
};
