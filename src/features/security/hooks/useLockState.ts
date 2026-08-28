import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  authenticate,
  getLockSettings,
  readAttempts,
  rememberSecretLength,
  verifySecret,
  type LockSettings,
} from '../domain/lock';
import {
  guardedAtLaunch,
  openedByWidget,
  remainingLockout,
} from '../domain/policy';
import { getInitialURL } from 'expo-linking';
import { Linking } from 'react-native';

const GRACE_MS = 30_000;

let openedInThisRun = false;

export interface LockState {
  settings: LockSettings | null;
  locked: boolean;
  error: boolean;
  wait: number;
  share: number | null;
  tryBiometrics: () => Promise<void>;
  unlock: (secret: string) => Promise<boolean>;
}

const secondsLeft = (failures: number, lastFailureAt: number | null): number =>
  Math.ceil(remainingLockout(failures, lastFailureAt, Date.now()) / 1000);

export const useLockState = (): LockState => {
  const { t } = useTranslation();

  const [settings, setSettings] = useState<LockSettings | null>(null);
  const [locked, setLocked] = useState(true);
  const [error, setError] = useState(false);
  const [wait, setWait] = useState(0);
  const [share, setShare] = useState<number | null>(null);

  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    const launchUrl = async (): Promise<string | null> => {
      try {
        return await getInitialURL();
      } catch {
        return null;
      }
    };

    void Promise.all([getLockSettings(), launchUrl()]).then(
      ([value, url]) => {
        const guarded =
          !openedInThisRun &&
          guardedAtLaunch(
            value.lockEnabled,
            value.hasSecret,
            value.widgetLock,
            openedByWidget(url),
          );

        setSettings(value);
        setLocked(guarded);

        if (guarded && value.biometricsEnabled) {
          void authenticate(t('security.unlockReason')).then((passed) => {
            if (!passed) return;

            openedInThisRun = true;
            setLocked(false);
          });
        }
      },
      () => {
        setSettings(null);
        setLocked(false);
      },
    );
  }, [t]);

  const tryBiometrics = useCallback(async () => {
    if (!settings?.biometricsEnabled) return;

    if (await authenticate(t('security.unlockReason'))) {
      openedInThisRun = true;
      setLocked(false);
    }
  }, [settings?.biometricsEnabled, t]);

  useEffect(() => {
    if (!settings?.lockEnabled || !settings.hasSecret || !settings.widgetLock) {
      return;
    }

    const watch = Linking.addEventListener('url', ({ url }) => {
      if (!openedByWidget(url)) return;

      openedInThisRun = false;
      setLocked(true);
    });

    return () => watch.remove();
  }, [settings?.lockEnabled, settings?.hasSecret, settings?.widgetLock]);

  useEffect(() => {
    const onChange = (state: AppStateStatus) => {
      if (state === 'background') {
        backgroundedAt.current = Date.now();
        return;
      }

      if (state !== 'active' || !settings?.lockEnabled || !settings.hasSecret) {
        return;
      }

      const since = backgroundedAt.current;
      if (since === null || Date.now() - since <= GRACE_MS) return;

      openedInThisRun = false;
      setLocked(true);
    };

    const subscription = AppState.addEventListener('change', onChange);

    return () => subscription.remove();
  }, [settings?.lockEnabled, settings?.hasSecret]);

  const unlock = useCallback(async (secret: string) => {
    const attempts = await readAttempts();
    const waiting = secondsLeft(attempts.failures, attempts.lastFailureAt);

    if (waiting > 0) {
      setWait(waiting);
      return false;
    }

    setShare(0);
    const accepted = await verifySecret(secret, setShare);
    setShare(null);

    if (accepted) {
      await rememberSecretLength(secret.length);

      openedInThisRun = true;
      setError(false);
      setWait(0);
      setLocked(false);
      return true;
    }

    const next = await readAttempts();

    setError(true);
    setWait(secondsLeft(next.failures, next.lastFailureAt));

    return false;
  }, []);

  return { settings, locked, error, wait, share, tryBiometrics, unlock };
};
