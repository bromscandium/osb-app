import type { TranslationKey } from '@/lib/i18n/keys';
import type { LockSettings } from './lock';

export interface BiometricSupport {
  available: boolean;
  enrolled: boolean;
}

export interface SecurityToggle {
  key: 'biometrics' | 'widgetLock' | 'screenshots';
  sectionKey: TranslationKey;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  value: boolean;
  disabled: boolean;
}

const biometricsHintFor = (
  biometrics: BiometricSupport | undefined,
  lockEnabled: boolean,
): TranslationKey => {
  if (biometrics?.available && !biometrics.enrolled) {
    return 'security.biometricsNotEnrolled';
  }

  return lockEnabled
    ? 'security.useBiometricsHint'
    : 'security.biometricsNeedsLock';
};

const biometricsUsable = (
  biometrics: BiometricSupport | undefined,
  lockEnabled: boolean,
): boolean =>
  Boolean(biometrics?.available && biometrics.enrolled && lockEnabled);

const settingsFlags = (settings: LockSettings | undefined) => ({
  lockEnabled: settings?.lockEnabled ?? false,
  biometricsEnabled: settings?.biometricsEnabled ?? false,
  widgetLock: settings?.widgetLock ?? false,
  screenshotsAllowed: settings?.screenshotsAllowed ?? true,
});

export const securityToggles = (
  settings: LockSettings | undefined,
  biometrics: BiometricSupport | undefined,
): SecurityToggle[] => {
  const flags = settingsFlags(settings);
  const { lockEnabled } = flags;

  return [
    {
      key: 'biometrics',
      sectionKey: 'security.biometrics',
      labelKey: 'security.useBiometrics',
      hintKey: biometricsHintFor(biometrics, lockEnabled),
      value: flags.biometricsEnabled,
      disabled: !biometricsUsable(biometrics, lockEnabled),
    },
    {
      key: 'widgetLock',
      sectionKey: 'security.widgets',
      labelKey: 'security.widgetLock',
      hintKey: lockEnabled
        ? 'security.widgetLockHint'
        : 'security.widgetLockNeedsLock',
      value: flags.widgetLock,
      disabled: !lockEnabled,
    },
    {
      key: 'screenshots',
      sectionKey: 'security.screenshots',
      labelKey: 'security.allowScreenshots',
      hintKey: 'security.allowScreenshotsHint',
      value: flags.screenshotsAllowed,
      disabled: false,
    },
  ];
};
