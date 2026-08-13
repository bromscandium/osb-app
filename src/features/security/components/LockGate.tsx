import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Keyboard, View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { BrandMark } from '@/components/navigation/BrandMark';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { minimumLength } from '../domain/policy';
import { pressed, readyToSubmit, type PadKey } from '../domain/keypad';
import { useLockState } from '../hooks/useLockState';
import { useScreenPrivacy } from '../hooks/useScreenPrivacy';
import { PinDots } from './PinDots';
import { PinPad } from './PinPad';
import { SlowWork } from './SlowWork';

interface Props {
  children: React.ReactNode;
}

export const LockGate = ({ children }: Props) => {
  const { t } = useTranslation();

  const { settings, locked, error, wait, share, tryBiometrics, unlock } =
    useLockState();

  const [secret, setSecret] = useState('');
  const [reveal] = useState(() => new Animated.Value(0));

  useScreenPrivacy();

  if (settings === null) return null;
  if (!locked) return <>{children}</>;

  const numeric = settings.kind === 'pin';
  const busy = share !== null;

  const submit = async (candidate: string) => {
    Keyboard.dismiss();
    if (await unlock(candidate)) setSecret('');
    else setSecret('');
  };

  const press = (key: PadKey) => {
    if (busy || wait > 0) return;

    if (key === 'biometrics') {
      void tryBiometrics();
      return;
    }

    const next = pressed(secret, key);
    setSecret(next);

    if (readyToSubmit(next, settings.length)) {
      void submit(next);
    }
  };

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

        <View className={`w-full items-center ${LAYOUT.fieldGap}`}>
          {numeric ? (
            <PinDots entered={secret.length} expected={settings.length} />
          ) : (
            <SecretField
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              value={secret}
              onChangeText={setSecret}
              placeholder={t('security.enterSecret')}
              autoFocus={!settings.biometricsEnabled}
            />
          )}

          {wait > 0 ? (
            <Text variant="caption" tone="destructive">
              {t('security.lockedOut', { seconds: wait })}
            </Text>
          ) : error ? (
            <Text variant="caption" tone="destructive">
              {t('security.wrongSecret')}
            </Text>
          ) : null}

          <SlowWork share={share} />

          {numeric ? (
            <>
              <PinPad
                biometrics={settings.biometricsEnabled}
                disabled={busy || wait > 0}
                eraseLabel={t('security.erase')}
                biometricsLabel={t('security.useBiometrics')}
                onKey={press}
              />

              {settings.length === null ? (
                <Button
                  label={t('security.unlock')}
                  disabled={
                    wait > 0 || busy || secret.length < minimumLength('pin')
                  }
                  onPress={() => void submit(secret)}
                />
              ) : null}
            </>
          ) : (
            <>
              <Button
                label={t('security.unlock')}
                disabled={wait > 0 || busy}
                onPress={() => void submit(secret)}
              />

              {settings.biometricsEnabled ? (
                <Button
                  variant="outline"
                  label={t('security.useBiometrics')}
                  onPress={() => void tryBiometrics()}
                />
              ) : null}
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
};
