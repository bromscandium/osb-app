import { useEffect, useState } from 'react';
import { useLockUi } from '@/store/lock-ui';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Keyboard, View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { pressed, readyToSubmit, type PadKey } from '../domain/keypad';
import { useLockState } from '../hooks/useLockState';
import { useScreenPrivacy } from '../hooks/useScreenPrivacy';
import { PinPad } from './PinPad';

const OPEN_MS = 260;

interface Props {
  children: React.ReactNode;
}

interface ControlsProps {
  numeric: boolean;
  biometrics: boolean;
  disabled: boolean;
  onKey: (key: PadKey) => void;
  onBiometrics: () => void;
}

const LockControls = ({
  numeric,
  biometrics,
  disabled,
  onKey,
  onBiometrics,
}: ControlsProps) => {
  const { t } = useTranslation();

  if (numeric) {
    return (
      <PinPad
        biometrics={biometrics}
        disabled={disabled}
        eraseLabel={t('security.erase')}
        biometricsLabel={t('security.useBiometrics')}
        onKey={onKey}
      />
    );
  }

  if (!biometrics) return null;

  return (
    <Button
      variant="outline"
      label={t('security.useBiometrics')}
      onPress={onBiometrics}
    />
  );
};

export const LockGate = ({ children }: Props) => {
  const { t } = useTranslation();

  const { settings, locked, wait, share, tryBiometrics, unlock } =
    useLockState();

  const toast = useToast();
  const [secret, setSecret] = useState('');
  const [reveal] = useState(() => new Animated.Value(0));
  const [open] = useState(() => new Animated.Value(0));

  useScreenPrivacy();

  useEffect(() => {
    useLockUi.getState().hold(locked);
  }, [locked]);

  useEffect(() => {
    if (locked) {
      open.setValue(0);
      return;
    }

    const run = Animated.timing(open, {
      toValue: 1,
      duration: OPEN_MS,
      easing: Easing.out((value) => Easing.cubic(value)),
      useNativeDriver: true,
    });

    let settling = requestAnimationFrame(() => {
      settling = requestAnimationFrame(() => run.start());
    });

    return () => {
      cancelAnimationFrame(settling);
      run.stop();
    };
  }, [locked, open]);

  if (settings === null) return null;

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

    if (readyToSubmit(next, settings.length)) {
      void submit(next);
    }
  };

  return (
    <View className="flex-1">
      <View
        pointerEvents={locked ? 'none' : 'auto'}
        accessibilityElementsHidden={locked}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
        className="flex-1"
      >
        {children}
      </View>

      <Animated.View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 top-0 bg-background"
        style={{
          opacity: locked
            ? 1
            : open.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        }}
      />

      {!locked ? null : (
        <View
          className={`absolute bottom-0 left-0 right-0 top-0 bg-background ${LAYOUT.screenX}`}
        >
          <View className="flex-1 items-center justify-center">
            <Animated.View
              onLayout={() =>
                Animated.timing(reveal, {
                  toValue: 1,
                  duration: 260,
                  easing: Easing.out((value) => Easing.cubic(value)),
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
                {numeric ? null : (
                  <SecretField
                    revealLabel={t('security.reveal')}
                    hideLabel={t('security.hide')}
                    value={secret}
                    onChangeText={setSecret}
                    placeholder={t('security.enterSecret')}
                    autoFocus={!settings.biometricsEnabled}
                    returnKeyType="go"
                    onSubmitEditing={() => void submit(secret)}
                  />
                )}

                {wait > 0 ? (
                  <Text variant="caption" tone="destructive">
                    {t('security.lockedOut', { seconds: wait })}
                  </Text>
                ) : null}

                <LockControls
                  numeric={numeric}
                  biometrics={settings.biometricsEnabled}
                  disabled={busy || wait > 0}
                  onKey={press}
                  onBiometrics={() => void tryBiometrics()}
                />
              </View>
            </Animated.View>
          </View>
        </View>
      )}
    </View>
  );
};
