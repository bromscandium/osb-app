import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { NotImplementedBanner } from '@/components/states/NotImplementedBanner';
import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Button } from '@/components/ui/Button';
import {
  clearSecret,
  getBiometricSupport,
  getLockSettings,
  setBiometricsEnabled,
  setWidgetLock,
} from '@/features/security/domain/lock';

const SecurityScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const { data: biometrics } = useQuery({
    queryKey: ['security', 'biometrics'],
    queryFn: getBiometricSupport,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['security'] });

  const lockEnabled = settings?.lockEnabled ?? false;
  const biometricsUsable = Boolean(
    biometrics?.available && biometrics.enrolled && lockEnabled,
  );

  return (
    <DrawerScreen scroll title={t('settings.security')}>
      <SecretPrompt
        visible={removing}
        title={t('security.removeTitle')}
        hint={t('security.removeHint')}
        confirmLabel={t('security.remove')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          await clearSecret();
          await invalidate();

          setRemoving(false);
        }}
      />

      <View className="gap-4">
        <Section title={t('security.appLock')}>
          <ToggleRow
            label={t('security.requirePin')}
            hint={
              settings?.kind
                ? t(`security.currentMethod.${settings.kind}`)
                : t('security.requirePinHint')
            }
            value={lockEnabled}
            onValueChange={(value) => {
              if (value) {
                router.push('/lock');
                return;
              }
              setRemoving(true);
            }}
          />

          {lockEnabled ? (
            <Button
              variant="outline"
              label={t('security.changeSecret')}
              onPress={() => router.push('/lock')}
            />
          ) : null}
        </Section>

        <Section title={t('security.biometrics')}>
          <ToggleRow
            label={t('security.useBiometrics')}
            hint={
              biometrics?.available && !biometrics.enrolled
                ? t('security.biometricsNotEnrolled')
                : lockEnabled
                  ? t('security.useBiometricsHint')
                  : t('security.biometricsNeedsLock')
            }
            value={settings?.biometricsEnabled ?? false}
            disabled={!biometricsUsable}
            onValueChange={(value) => {
              void setBiometricsEnabled(value).then(invalidate);
            }}
          />
        </Section>

        <Section title={t('security.widgets')}>
          <ToggleRow
            label={t('security.widgetLock')}
            hint={
              lockEnabled
                ? t('security.widgetLockHint')
                : t('security.widgetLockNeedsLock')
            }
            value={settings?.widgetLock ?? false}
            disabled={!lockEnabled}
            onValueChange={(value) => {
              void setWidgetLock(value).then(invalidate);
            }}
          />
        </Section>

        <Section title={t('security.backupEncryption')}>
          <NotImplementedBanner hint={t('security.backupEncryptionHint')} />
        </Section>
      </View>
    </DrawerScreen>
  );
};

export default SecurityScreen;
