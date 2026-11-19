import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Field } from '@/components/fields/Field';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { OptionList } from '@/components/choice/OptionList';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Text } from '@/components/ui/Text';
import {
  getBiometricSupport,
  getLockSettings,
  getWipeAfter,
  getWipeOnFailures,
  setLockAfter,
  lockDelays,
  LOCK_DELAY_LABELS,
  type LockDelay,
  type LockSettings,
  setBiometricsEnabled,
  setScreenshots,
  setWidgetLock,
  setWipeAfter,
  setWipeOnFailures,
} from '@/features/security/domain/lock';
import { clampWipeAfter } from '@/features/security/domain/policy';
import {
  securityToggles,
  type SecurityToggle,
} from '@/features/security/domain/toggles';
import { readsOtherApps } from '@/lib/platform';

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
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: getLockSettings,
  });

  const { data: biometrics } = useQuery({
    queryKey: ['security', 'biometrics'],
    queryFn: getBiometricSupport,
  });

  const [attempts, setAttempts] = useState('');
  const [wipeOn, setWipeOn] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [after, on] = await Promise.all([
        getWipeAfter(),
        getWipeOnFailures(),
      ]);

      setAttempts(String(after));
      setWipeOn(on);
    };

    void load();
  }, []);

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

  const lockEnabled = settings?.lockEnabled ?? false;
  const toggles = securityToggles(settings, biometrics);
  const biometricToggle = toggles.find((toggle) => toggle.key === 'biometrics');
  const others = toggles.filter(
    (toggle) =>
      toggle !== biometricToggle &&
      (readsOtherApps || toggle.key !== 'widgetLock'),
  );

  return (
    <DrawerScreen scroll title={t('settings.security')}>
      <Stack>
        <Section title={t('security.appLock')}>
          <ToggleRow
            label={t('security.requirePin')}
            value={lockEnabled}
            onValueChange={() => router.push('/lock')}
          />

          {biometricToggle ? (
            <ToggleRow
              label={t(biometricToggle.labelKey)}
              value={biometricToggle.value}
              disabled={biometricToggle.disabled}
              onValueChange={(value) => flip(biometricToggle.key, value)}
            />
          ) : null}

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

              <ToggleRow
                label={t('apiKeys.eraseAfter')}
                value={wipeOn}
                onValueChange={(value) => {
                  setWipeOn(value);
                  void setWipeOnFailures(value);
                }}
              />

              {wipeOn ? (
                <Field
                  label={t('apiKeys.attempts')}
                  value={attempts}
                  keyboardType="number-pad"
                  onChangeText={setAttempts}
                  onBlur={() => {
                    const value = clampWipeAfter(Number(attempts));
                    setAttempts(String(value));
                    void setWipeAfter(value);
                  }}
                />
              ) : null}
            </>
          ) : null}
        </Section>

        {others.map((toggle) => (
          <Section key={toggle.key} title={t(toggle.sectionKey)}>
            <ToggleRow
              label={t(toggle.labelKey)}
              value={toggle.value}
              disabled={toggle.disabled}
              onValueChange={(value) => flip(toggle.key, value)}
            />
          </Section>
        ))}
      </Stack>
    </DrawerScreen>
  );
};

export default SecurityScreen;
