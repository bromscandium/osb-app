import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Keyboard, View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { minimumLength } from '../domain/policy';
import { pressed, readyToSubmit, type PadKey } from '../domain/keypad';
import { useLockState } from '../hooks/useLockState';
import { useScreenPrivacy } from '../hooks/useScreenPrivacy';
import { PinDots } from './PinDots';
import { PinPad } from './PinPad';

const PAD_WIDTH = 240;

interface Props {
  children: React.ReactNode;
}

export const LockGate = ({ children }: Props) => {
  const { t } = useTranslation();

  const { settings, locked, wait, share, tryBiometrics, unlock } =
    useLockState();

  const toast = useToast();
  const [secret, setSecret] = useState('');
  const [reveal] = useState(() => new Animated.Value(0));

  useScreenPrivacy();

  if (settings === null) return null;
  if (!locked) return <>{children}</>;

  const numeric = settings.kind === 'pin';
  const busy = share !== null;

  const submit = async (candidate: string) => {
    Keyboard.dismiss();
    toast(t('security.checking'), 'info');

    const opened = await unlock(candidate);
    setSecret('');

    if (!opened) toast(t('security.wrongSecret'), 'error');
  };

  const press = (key: PadKey) => {
    if (busy || wait > 0) return;

    if (key === 'biometrics') {
      void tryBiometrics();
      return;
    }

    const next = pressed(secret, key);
    setSecret(next);

    if (settings.autoUnlock && readyToSubmit(next, settings.length)) {
      void submit(next);
    }
  };

  return (
    <View className={`flex-1 bg-background ${LAYOUT.screenX}`}>
      <View className="flex-1 items-center justify-center">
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
          <View className={`w-full items-center ${LAYOUT.fieldGap}`}>
            {numeric ? (
              <PinDots entered={secret.length} />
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
            ) : null}

            {numeric ? (
              <>
                <PinPad
                  biometrics={settings.biometricsEnabled}
                  disabled={busy || wait > 0}
                  eraseLabel={t('security.erase')}
                  biometricsLabel={t('security.useBiometrics')}
                  onKey={press}
                />

                <View style={{ width: PAD_WIDTH }} className="pt-4">
                  <Button
                    size="lg"
                    label={t('security.logIn')}
                    disabled={
                      wait > 0 || busy || secret.length < minimumLength('pin')
                    }
                    onPress={() => void submit(secret)}
                  />
                </View>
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
    </View>
  );
};
