import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { SecretPrompt } from '@/features/security/components/SecretPrompt';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { OptionList } from '@/components/choice/OptionList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  authenticate,
  clearSecret,
  getBiometricSupport,
  getLockSettings,
  setLockAfter,
  lockDelays,
  LOCK_DELAY_LABELS,
  type LockDelay,
  type LockSettings,
  setBiometricsEnabled,
  setScreenshots,
  setWidgetLock,
} from '@/features/security/domain/lock';
import {
  securityToggles,
  type SecurityToggle,
} from '@/features/security/domain/toggles';
import {
  forgetPassword,
  heldPassword,
} from '@/features/data/domain/backup-password';
import { sealsBackups, setSealsBackups } from '@/features/data/domain/sealing';

const SETTERS = {
  biometrics: setBiometricsEnabled,
  widgetLock: setWidgetLock,
  screenshots: (value: boolean) => setScreenshots(value ? 'allow' : 'block'),
} as const;

const FIELDS = {
  biometrics: 'biometricsEnabled',
  widgetLock: 'widgetLock',
  screenshots: 'screenshotsAllowed',
} as const;

const SETTINGS_KEY = ['security', 'settings'];

const SecurityScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const [dropping, setDropping] = useState(false);
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: SETTINGS_KEY,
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

  const flip = (key: SecurityToggle['key'], value: boolean) => {
    const before = queryClient.getQueryData<LockSettings>(SETTINGS_KEY);

    if (before) {
      queryClient.setQueryData<LockSettings>(SETTINGS_KEY, {
        ...before,
        [FIELDS[key]]: value,
      });
    }

    void SETTERS[key](value).then(invalidate, () => {
      if (before) queryClient.setQueryData<LockSettings>(SETTINGS_KEY, before);
    });
  };

  const delayTo = (delay: LockDelay) => {
    const before = queryClient.getQueryData<LockSettings>(SETTINGS_KEY);

    if (before) {
      queryClient.setQueryData<LockSettings>(SETTINGS_KEY, {
        ...before,
        lockAfter: delay,
      });
    }

    void setLockAfter(delay).then(invalidate, () => {
      if (before) queryClient.setQueryData<LockSettings>(SETTINGS_KEY, before);
    });
  };

  const drop = async () => {
    if (dropping) return;

    setDropping(true);

    try {
      const byFinger =
        (settings?.biometricsEnabled ?? false) &&
        (biometrics?.available ?? false) &&
        (biometrics?.enrolled ?? false);

      if (byFinger && (await authenticate(t('security.removeReason')))) {
        await clearSecret();
        await invalidate();

        toast(t('security.lockRemoved'), 'success');

        return;
      }

      setRemoving(true);
    } catch {
      setRemoving(true);
    } finally {
      setDropping(false);
    }
  };

  const lockEnabled = settings?.lockEnabled ?? false;
  const toggles = securityToggles(settings, biometrics);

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

      <Stack>
        <Section title={t('security.appLock')}>
          <ToggleRow
            label={t('security.requirePin')}
            hint={
              settings?.kind
                ? t(`security.currentMethod.${settings.kind}`)
                : t('security.requirePinHint')
            }
            disabled={dropping}
            value={lockEnabled}
            onValueChange={(value) => {
              if (value) {
                router.push('/lock');
                return;
              }

              void drop();
            }}
          />

          {lockEnabled ? (
            <>
              <Text variant="label" tone="muted">
                {t('security.lockAfterTitle')}
              </Text>

              <OptionList
                options={lockDelays.map((delay) => ({
                  value: String(delay),
                  label: t(LOCK_DELAY_LABELS[delay]),
                }))}
                selected={String(settings?.lockAfter ?? 30)}
                onSelect={(value) => delayTo(Number(value) as LockDelay)}
              />

              <Button
                variant="outline"
                label={t('security.changeSecret')}
                onPress={() => router.push('/lock')}
              />
            </>
          ) : null}
        </Section>

        {toggles.map((toggle) => (
          <Section key={toggle.key} title={t(toggle.sectionKey)}>
            <ToggleRow
              label={t(toggle.labelKey)}
              hint={t(toggle.hintKey)}
              value={toggle.value}
              disabled={toggle.disabled}
              onValueChange={(value) => flip(toggle.key, value)}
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
