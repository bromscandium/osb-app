import { useMigrations } from 'drizzle-orm/op-sqlite/migrator';
import { scanPhoneIcons } from '@/lib/phone-icons';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { ensureLookupData } from '@/lib/db';
import { armLedger, db, openLedger } from '@/lib/db/client';
import { syncBackgroundTask } from '@/features/background/register';
import { useTheme } from '@/lib/theme';
import { useAppearanceStore } from '@/store/appearance';
import { useFormattingStore } from '@/store/formatting';
import { useChatStore } from '@/store/chat';
import { useNoticeUi } from '@/store/notices';
import { useTransactionPrefs } from '@/store/transaction-prefs';
import { useNavigationStore } from '@/store/navigation';
import { useLaidOutStore } from '@/store/laid-out';
import { refreshSettingsMirror } from '@/lib/db/repositories/settings';
import { warmFirstPage } from '@/features/transactions/domain/warm-page';
import { useDraftReminder } from '@/features/notifications/hooks/useDraftReminder';
import { useNoticeChannels } from '@/features/notifications/hooks/useNoticeChannels';
import { useNoticeDrafts } from '@/features/notifications/hooks/useNoticeDrafts';
import { useOpenSweep } from '@/features/banks/hooks/useOpenSweep';
import { useWidgetAccent } from './useWidgetAccent';
import { errorName, logger } from '@/lib/log';
import { flushLog } from '@/lib/log/sink';
import { readsOtherApps } from '@/lib/platform';
import { useDailyDigestNotice } from '@/features/digest/hooks/useDailyDigestNotice';
import migrations from '../../drizzle/migrations';

const log = logger('db');

export interface AppBootstrap {
  ready: boolean;
  error: Error | undefined;
}

const CHROME_WAIT_MS = 1500;

export const useAppBootstrap = (): AppBootstrap => {
  const palette = useTheme();

  openLedger();

  const { success, error } = useMigrations(db, migrations);

  useWidgetAccent(success);
  useDraftReminder(success);

  const hydrateAppearance = useAppearanceStore((state) => state.hydrate);
  const hydrateFormatting = useFormattingStore((state) => state.hydrate);
  const hydrateNavigation = useNavigationStore((state) => state.hydrate);

  const appearanceReady = useAppearanceStore((state) => state.hydrated);
  const formattingReady = useFormattingStore((state) => state.hydrated);

  useDailyDigestNotice(success && formattingReady);
  const navigationReady = useNavigationStore((state) => state.hydrated);

  const hydrated = appearanceReady && formattingReady && navigationReady;

  const ready = success && hydrated;

  useNoticeChannels(ready);
  useNoticeDrafts(ready);
  useOpenSweep(ready);

  useEffect(() => {
    if (success) {
      log.info('migrations.applied', {
        known: migrations.journal.entries.length,
      });
    }
    if (error) log.error('migrations.failed', { error: errorName(error) });
  }, [success, error]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flushLog();
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!success) return;

    armLedger();

    void ensureLookupData()
      .then(() =>
        Promise.all([
          hydrateAppearance(),
          hydrateFormatting(),
          hydrateNavigation(),
          useChatStore.getState().hydrate(),
          useNoticeUi.getState().hydrate(),
          useTransactionPrefs.getState().hydrate(),
          refreshSettingsMirror(),
        ]),
      )
      .then(() => warmFirstPage())
      .then(() => syncBackgroundTask())
      .then(() => (readsOtherApps ? scanPhoneIcons() : undefined))
      .catch(() => undefined);
  }, [success, hydrateAppearance, hydrateFormatting, hydrateNavigation]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.background);
  }, [palette.background]);

  const laidOut = useLaidOutStore((state) => state.laidOut);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!ready) return;

    const timer = setTimeout(() => setWaited(true), CHROME_WAIT_MS);

    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (error || (ready && (laidOut || waited))) void SplashScreen.hideAsync();
  }, [ready, error, laidOut, waited]);

  return { ready, error };
};
