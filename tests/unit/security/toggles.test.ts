import { describe, expect, it } from 'bun:test';

import { securityToggles } from '@/features/security/domain/toggles';

const settings = (patch = {}) => ({
  lockEnabled: false,
  biometricsEnabled: false,
  widgetLock: false,
  hasSecret: false,
  kind: null,
  ...patch,
});

const support = (patch = {}) => ({
  available: true,
  enrolled: true,
  ...patch,
});

describe('securityToggles', () => {
  it('offers the same two switches whatever the state', () => {
    expect(securityToggles(undefined, undefined)).toHaveLength(2);
    expect(
      securityToggles(settings({ lockEnabled: true }), support()),
    ).toHaveLength(2);
  });

  it('disables everything until a lock exists', () => {
    for (const toggle of securityToggles(settings(), support())) {
      expect(toggle.disabled).toBe(true);
    }
  });

  it('enables both once the lock is on and biometrics are enrolled', () => {
    for (const toggle of securityToggles(
      settings({ lockEnabled: true }),
      support(),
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
