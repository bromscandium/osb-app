import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, View } from 'react-native';

import { SecretField } from '@/components/fields/SecretField';
import { BrandMark } from '@/components/navigation/BrandMark';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { useLockState } from '../hooks/useLockState';
import { SlowWork } from './SlowWork';
import { useScreenPrivacy } from '../hooks/useScreenPrivacy';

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

  const submit = async () => {
    if (await unlock(secret)) setSecret('');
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

        <View className={`w-full ${LAYOUT.fieldGap}`}>
          <SecretField
            revealLabel={t('security.reveal')}
            hideLabel={t('security.hide')}
            value={secret}
            onChangeText={setSecret}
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

          <SlowWork share={share} />

          <Button
            label={t('security.unlock')}
            disabled={wait > 0 || share !== null}
            onPress={() => void submit()}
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
