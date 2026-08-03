import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import {
  getBiometricSupport,
  getLockSettings,
  setBiometricsEnabled,
  setLockEnabled,
} from '@/features/security/lock';

const SecurityScreen = () => {
  const { t } = useTranslation();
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
    queryClient.invalidateQueries({ queryKey: ['security', 'settings'] });

  const biometricsUsable = Boolean(
    biometrics?.available && biometrics.enrolled && settings?.lockEnabled,
  );

  return (
    <>
      <Stack.Screen options={{ title: t('settings.appLock') }} />
      <ScrollView contentContainerClassName="gap-4 px-4 py-4">
        <Card>
          <Text variant="label" tone="muted">
            {t('security.appLock')}
          </Text>
          <CustomToggleRow
            label={t('security.requirePin')}
            hint={t('security.requirePinHint')}
            value={settings?.lockEnabled ?? false}
            onValueChange={(value) => {
              void setLockEnabled(value).then(invalidate);
            }}
          />
          <CustomToggleRow
            label={t('security.useBiometrics')}
            hint={
              biometrics?.available && !biometrics.enrolled
                ? t('security.biometricsNotEnrolled')
                : t('security.useBiometricsHint')
            }
            value={settings?.biometricsEnabled ?? false}
            disabled={!biometricsUsable}
            onValueChange={(value) => {
              void setBiometricsEnabled(value).then(invalidate);
            }}
          />
        </Card>

        <Card>
          <Text variant="label" tone="muted">
            {t('security.backupEncryption')}
          </Text>
          <Text variant="caption">{t('security.backupEncryptionHint')}</Text>
        </Card>
      </ScrollView>
    </>
  );
};

export default SecurityScreen;
