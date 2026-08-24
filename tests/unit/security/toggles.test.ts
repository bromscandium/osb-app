import { describe, expect, it } from 'bun:test';

import { securityToggles } from '@/features/security/domain/toggles';

const settings = (patch = {}) => ({
  lockEnabled: false,
  biometricsEnabled: false,
  widgetLock: false,
  autoUnlock: false,
  hasSecret: false,
  kind: null,
  length: null,
  screenshots: 'auto' as const,
  screenshotsAllowed: true,
  ...patch,
});

const support = (patch = {}) => ({
  available: true,
  enrolled: true,
  ...patch,
});

describe('securityToggles', () => {
  const lockBound = (toggles: ReturnType<typeof securityToggles>) =>
    toggles.filter((toggle) => toggle.key !== 'screenshots');

  it('offers the same four switches whatever the state', () => {
    expect(securityToggles(undefined, undefined)).toHaveLength(4);
    expect(
      securityToggles(settings({ lockEnabled: true }), support()),
    ).toHaveLength(4);
  });

  it('disables what needs a lock until a lock exists', () => {
    for (const toggle of lockBound(securityToggles(settings(), support()))) {
      expect(toggle.disabled).toBe(true);
    }
  });

  it('leaves screenshots answerable with no lock at all', () => {
    const [screenshots] = securityToggles(settings(), support()).filter(
      (toggle) => toggle.key === 'screenshots',
    );

    expect(screenshots?.disabled).toBe(false);
    expect(screenshots?.value).toBe(true);
  });

  it('enables both once the lock is on and biometrics are enrolled', () => {
    for (const toggle of lockBound(
      securityToggles(settings({ lockEnabled: true, kind: 'pin' }), support()),
    )) {
      expect(toggle.disabled).toBe(false);
    }
  });

  it('explains an unenrolled sensor rather than blaming the lock', () => {
    const [biometrics] = securityToggles(
      settings({ lockEnabled: true }),
      support({ enrolled: false }),
    );

    expect(biometrics?.hintKey).toBe('security.biometricsNotEnrolled');
    expect(biometrics?.disabled).toBe(true);
  });

  it('keeps the widget switch off while there is no lock to demand', () => {
    const [, widget] = securityToggles(settings(), support());

    expect(widget?.hintKey).toBe('security.widgetLockNeedsLock');
    expect(widget?.disabled).toBe(true);
  });
});

describe('unlocking as soon as the code is complete', () => {
  const auto = (patch = {}) =>
    securityToggles(settings(patch), support()).find(
      (toggle) => toggle.key === 'autoUnlock',
    );

  it('is offered once a PIN guards the app', () => {
    expect(auto({ lockEnabled: true, kind: 'pin' })?.disabled).toBe(false);
  });

  it('is not offered for a password, which has no length to reach', () => {
    expect(auto({ lockEnabled: true, kind: 'password' })?.disabled).toBe(true);
  });

  it('is not offered while nothing guards the app', () => {
    expect(auto({ kind: 'pin' })?.disabled).toBe(true);
  });

  it('is off until it is asked for', () => {
    expect(auto({ lockEnabled: true, kind: 'pin' })?.value).toBe(false);
  });
});
