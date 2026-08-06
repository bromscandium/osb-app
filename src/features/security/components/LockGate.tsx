import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  AppState,
  Easing,
  View,
  type AppStateStatus,
} from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { BrandMark } from '@/components/navigation/BrandMark';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  authenticate,
  getLockSettings,
  readAttempts,
  verifySecret,
  type LockSettings,
} from '../domain/lock';
import { remainingLockout } from '../domain/policy';
import { useScreenPrivacy } from '../domain/useScreenPrivacy';

interface Props {
  children: React.ReactNode;
}

const GRACE_MS = 30_000;

export const LockGate = ({ children }: Props) => {
  const { t } = useTranslation();

  const [settings, setSettings] = useState<LockSettings | null>(null);
  const [locked, setLocked] = useState(true);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState(false);
  const [wait, setWait] = useState(0);

  const backgroundedAt = useRef<number | null>(null);

  useScreenPrivacy();
  const [reveal] = useState(() => new Animated.Value(0));

  useEffect(() => {
    void getLockSettings().then((value) => {
      setSettings(value);
      setLocked(value.lockEnabled && value.hasSecret);

      if (value.lockEnabled && value.hasSecret && value.biometricsEnabled) {
        void authenticate(t('security.unlockReason')).then((passed) => {
          if (passed) setLocked(false);
        });
      }
    });
  }, [t]);

  const tryBiometrics = useCallback(async () => {
    if (!settings?.biometricsEnabled) return;

    const passed = await authenticate(t('security.unlockReason'));
    if (passed) setLocked(false);
  }, [settings?.biometricsEnabled, t]);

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
      if (since !== null && Date.now() - since > GRACE_MS) setLocked(true);
    };

    const subscription = AppState.addEventListener('change', onChange);

    return () => subscription.remove();
  }, [settings?.lockEnabled, settings?.hasSecret]);

  const unlock = async () => {
    const attempts = await readAttempts();
    const waitMs = remainingLockout(
      attempts.failures,
      attempts.lastFailureAt,
      Date.now(),
    );

    if (waitMs > 0) {
      setWait(Math.ceil(waitMs / 1000));
      return;
    }

    if (await verifySecret(secret)) {
      setSecret('');
      setError(false);
      setWait(0);
      setLocked(false);
      return;
    }

    const next = await readAttempts();

    setError(true);
    setWait(
      Math.ceil(
        remainingLockout(next.failures, next.lastFailureAt, Date.now()) / 1000,
      ),
    );
  };

  if (settings === null) return null;
  if (!locked) return <>{children}</>;

  return (
    <View
      className={`flex-1 items-center justify-center bg-background ${LAYOUT.screenX}`}
    >
      <Animated.View
        onLayout={() =>
          Animated.timing(reveal, {
            toValue: 1,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start()
        }
        style={{
          opacity: reveal,
          transform: [
            {
              translateY: reveal.interpolate({
                inputRange: [0, 1],
                outputRange: [16, 0],
              }),
            },
          ],
        }}
        className={`w-full max-w-sm items-center ${LAYOUT.sectionGap}`}
      >
        <BrandMark size={56} />

        <Text variant="heading">{t('security.locked')}</Text>

        <View className={`w-full ${LAYOUT.fieldGap}`}>
          <SecretField
            revealLabel={t('security.reveal')}
            hideLabel={t('security.hide')}
            value={secret}
            onChangeText={(value) => {
              setSecret(value);
              setError(false);
            }}
            placeholder={t('security.enterSecret')}
            keyboardType={settings.kind === 'pin' ? 'number-pad' : 'default'}
            autoFocus
          />

          {wait > 0 ? (
            <Text variant="caption" tone="destructive">
              {t('security.lockedOut', { seconds: wait })}
            </Text>
          ) : error ? (
            <Text variant="caption" tone="destructive">
              {t('security.wrongSecret')}
            </Text>
          ) : null}

          <Button
            label={t('security.unlock')}
            disabled={wait > 0}
            onPress={() => void unlock()}
          />

          {settings.biometricsEnabled ? (
            <Button
              variant="outline"
              label={t('security.useBiometrics')}
              onPress={() => void tryBiometrics()}
            />
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
};
