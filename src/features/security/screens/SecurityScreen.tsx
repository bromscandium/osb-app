import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HelpButton } from '@/features/help/components/HelpButton';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  clearSecret,
  getBiometricSupport,
  getLockSettings,
  setBiometricsEnabled,
  setScreenshots,
  setAutoUnlock,
  setWidgetLock,
} from '@/features/security/domain/lock';
import { securityToggles } from '@/features/security/domain/toggles';
import {
  forgetPassword,
  heldPassword,
} from '@/features/data/domain/backup-password';
import { sealsBackups, setSealsBackups } from '@/features/data/domain/sealing';

const SETTERS = {
  biometrics: setBiometricsEnabled,
  widgetLock: setWidgetLock,
  autoUnlock: setAutoUnlock,
  screenshots: (value: boolean) => setScreenshots(value ? 'allow' : 'block'),
} as const;

const SecurityScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['security', 'settings'],
    queryFn: getLockSettings,
  });

  const { data: sealing } = useQuery({
    queryKey: ['backup', 'sealing'],
    queryFn: sealsBackups,
  });

  const { data: held } = useQuery({
    queryKey: ['backup', 'password'],
    queryFn: heldPassword,
  });

  const { data: biometrics } = useQuery({
    queryKey: ['security', 'biometrics'],
    queryFn: getBiometricSupport,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['security'] });

  const lockEnabled = settings?.lockEnabled ?? false;
  const toggles = securityToggles(settings, biometrics);

  return (
    <DrawerScreen
      scroll
      title={t('settings.security')}
      action={<HelpButton section="security" from="/security" />}
    >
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

      <Stack>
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

        {toggles.map((toggle) => (
          <Section key={toggle.key} title={t(toggle.sectionKey)}>
            <ToggleRow
              label={t(toggle.labelKey)}
              hint={t(toggle.hintKey)}
              value={toggle.value}
              disabled={toggle.disabled}
              onValueChange={(value) => {
                void SETTERS[toggle.key](value).then(invalidate);
              }}
            />
          </Section>
        ))}

        <Section title={t('settings.apiKeys')} hint={t('settings.apiKeysHint')}>
          <Button
            variant="outline"
            label={t('settings.apiKeys')}
            onPress={() => router.push('/api-keys')}
          />
        </Section>

        <Section title={t('security.backupEncryption')}>
          <Stack gap="field">
            <ToggleRow
              label={t('security.backupSealing')}
              hint={t('security.backupSealingHint')}
              value={sealing ?? false}
              onValueChange={(value) => {
                void setSealsBackups(value).then(() =>
                  queryClient.invalidateQueries({ queryKey: ['backup'] }),
                );
              }}
            />

            <Text variant="caption">
              {held ? t('data.passwordHint') : t('data.passwordMissing')}
            </Text>

            {held ? (
              <Button
                variant="ghost"
                label={t('data.passwordForget')}
                onPress={() => {
                  void forgetPassword().then(() =>
                    queryClient.invalidateQueries({ queryKey: ['backup'] }),
                  );
                }}
              />
            ) : null}

            <Button
              variant="outline"
              label={t('data.title')}
              onPress={() => router.push('/storage')}
            />
          </Stack>
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default SecurityScreen;
