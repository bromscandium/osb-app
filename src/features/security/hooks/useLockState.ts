import { useCallback, useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  authenticate,
  getLockSettings,
  readAttempts,
  readWidgetPass,
  rememberSecretLength,
  verifySecret,
  type LockSettings,
} from '../domain/lock';
import {
  guardedAtLaunch,
  openedByWidget,
  remainingLockout,
} from '../domain/policy';
import { lockedAfter } from '../domain/lock-delay';
import { getInitialURL } from 'expo-linking';
import { Linking } from 'react-native';

let openedInThisRun = false;
let leftAt: number | null = null;
let prompting: Promise<boolean> | null = null;

const promptOnce = (reason: string): Promise<boolean> => {
  prompting ??= authenticate(reason).finally(() => {
    prompting = null;
  });

  return prompting;
};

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
  const [pass, setPass] = useState<string | null>(null);
  const [locked, setLocked] = useState(true);
  const [error, setError] = useState(false);
  const [wait, setWait] = useState(0);
  const [share, setShare] = useState<number | null>(null);

  useEffect(() => {
    const launchUrl = async (): Promise<string | null> => {
      try {
        return await getInitialURL();
      } catch {
        return null;
      }
    };

    void Promise.all([getLockSettings(), launchUrl(), readWidgetPass()]).then(
      ([value, url, minted]) => {
        setPass(minted);

        const stale =
          !openedInThisRun || lockedAfter(leftAt, Date.now(), value.lockAfter);

        const guarded =
          stale &&
          guardedAtLaunch(
            value.lockEnabled,
            value.hasSecret,
            value.widgetLock,
            openedByWidget(url, minted),
          );

        if (guarded) openedInThisRun = false;

        setSettings(value);
        setLocked(guarded);

        if (guarded && value.biometricsEnabled) {
          void promptOnce(t('security.unlockReason')).then((passed) => {
            if (!passed) return;

            leftAt = null;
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

    if (await promptOnce(t('security.unlockReason'))) {
      leftAt = null;
      openedInThisRun = true;
      setLocked(false);
    }
  }, [settings?.biometricsEnabled, t]);

  useEffect(() => {
    if (!settings?.lockEnabled || !settings.hasSecret || !settings.widgetLock) {
      return;
    }

    const watch = Linking.addEventListener('url', ({ url }) => {
      if (!openedByWidget(url, pass)) return;

      openedInThisRun = false;
      setLocked(true);
    });

    return () => watch.remove();
  }, [pass, settings?.lockEnabled, settings?.hasSecret, settings?.widgetLock]);

  useEffect(() => {
    const onChange = (state: AppStateStatus) => {
      if (prompting) return;

      if (state === 'background') {
        leftAt = Date.now();
        return;
      }

      if (state !== 'active') return;

      const awaySince = leftAt;
      leftAt = null;

      if (!settings?.lockEnabled || !settings.hasSecret) return;

      if (!lockedAfter(awaySince, Date.now(), settings.lockAfter)) return;

      openedInThisRun = false;
      setLocked(true);

      if (!settings.biometricsEnabled) return;

      void promptOnce(t('security.unlockReason')).then((passed) => {
        if (!passed) return;

        leftAt = null;
        openedInThisRun = true;
        setLocked(false);
      });
    };

    const subscription = AppState.addEventListener('change', onChange);

    return () => subscription.remove();
  }, [
    settings?.lockEnabled,
    settings?.hasSecret,
    settings?.lockAfter,
    settings?.biometricsEnabled,
    t,
  ]);

  useEffect(() => {
    if (!locked) return;

    void getLockSettings().then(
      (value) => setSettings(value),
      () => undefined,
    );
  }, [locked]);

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

      leftAt = null;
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
