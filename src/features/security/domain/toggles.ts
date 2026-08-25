import type { TranslationKey } from '@/lib/i18n/keys';
import type { LockSettings } from './lock';

export interface BiometricSupport {
  available: boolean;
  enrolled: boolean;
}

export interface SecurityToggle {
  key: 'biometrics' | 'widgetLock' | 'autoUnlock' | 'screenshots';
  sectionKey: TranslationKey;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  value: boolean;
  disabled: boolean;
}

export const securityToggles = (
  settings: LockSettings | undefined,
  biometrics: BiometricSupport | undefined,
): SecurityToggle[] => {
  const lockEnabled = settings?.lockEnabled ?? false;

  const biometricsHint: TranslationKey =
    biometrics?.available && !biometrics.enrolled
      ? 'security.biometricsNotEnrolled'
      : lockEnabled
        ? 'security.useBiometricsHint'
        : 'security.biometricsNeedsLock';

  return [
    {
      key: 'biometrics',
      sectionKey: 'security.biometrics',
      labelKey: 'security.useBiometrics',
      hintKey: biometricsHint,
      value: settings?.biometricsEnabled ?? false,
      disabled: !(biometrics?.available && biometrics.enrolled && lockEnabled),
    },
    {
      key: 'widgetLock',
      sectionKey: 'security.widgets',
      labelKey: 'security.widgetLock',
      hintKey: lockEnabled
        ? 'security.widgetLockHint'
        : 'security.widgetLockNeedsLock',
      value: settings?.widgetLock ?? false,
      disabled: !lockEnabled,
    },
    {
      key: 'autoUnlock',
      sectionKey: 'security.appLock',
      labelKey: 'security.autoUnlock',
      hintKey: 'security.autoUnlockHint',
      value: settings?.autoUnlock ?? false,
      disabled: !lockEnabled || settings?.kind !== 'pin',
    },
    {
      key: 'screenshots',
      sectionKey: 'security.screenshots',
      labelKey: 'security.allowScreenshots',
      hintKey: 'security.allowScreenshotsHint',
      value: settings?.screenshotsAllowed ?? true,
      disabled: false,
    },
  ];
};
