import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import {
  clearSecret,
  getBiometricSupport,
  getLockSettings,
  setBiometricsEnabled,
} from '@/features/security/lock';

const SecurityScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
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
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.security')}
    >
      <View className="gap-4">
        <CustomSection title={t('security.appLock')}>
          <CustomToggleRow
            label={t('security.requirePin')}
            hint={
              settings?.kind
                ? t(`security.currentMethod.${settings.kind}`)
                : t('security.requirePinHint')
            }
            value={lockEnabled}
            onValueChange={(value) => {
              if (value) {
                router.push('/pin');
                return;
              }
              void clearSecret().then(invalidate);
            }}
          />

          {lockEnabled ? (
            <Button
              variant="outline"
              label={t('security.changeSecret')}
              onPress={() => router.push('/pin')}
            />
          ) : null}
        </CustomSection>

        <CustomSection title={t('security.biometrics')}>
          <CustomToggleRow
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
        </CustomSection>

        <CustomSection
          title={t('security.backupEncryption')}
          hint={t('security.backupEncryptionHint')}
        >
          <></>
        </CustomSection>
      </View>
    </DrawerScreen>
  );
};

export default SecurityScreen;
