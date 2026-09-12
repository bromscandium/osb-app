import { describe, expect, it } from 'bun:test';
import { remainingLockout } from '@/features/security/domain/policy';
import {
  asLockDelay,
  lockedAfter,
} from '@/features/security/domain/lock-delay';

import { securityToggles } from '@/features/security/domain/toggles';

const settings = (patch = {}) => ({
  lockEnabled: false,
  biometricsEnabled: false,
  widgetLock: false,
  hasSecret: false,
  kind: null,
  length: null,
  screenshots: 'auto' as const,
  screenshotsAllowed: true,
  lockAfter: 30 as const,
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

  it('offers the same three switches whatever the state', () => {
    expect(securityToggles(undefined, undefined)).toHaveLength(3);
    expect(
      securityToggles(settings({ lockEnabled: true }), support()),
    ).toHaveLength(3);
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

describe('when the lock comes back', () => {
  it('stays open while nobody has left', () => {
    expect(lockedAfter(null, 1_000, 0)).toBe(false);
  });

  it('locks at once when no time is granted', () => {
    expect(lockedAfter(1_000, 1_000, 0)).toBe(true);
  });

  it('holds off until the granted time has passed', () => {
    expect(lockedAfter(1_000, 21_000, 30)).toBe(false);
    expect(lockedAfter(1_000, 31_000, 30)).toBe(true);
  });

  it('falls back to half a minute for anything it cannot read', () => {
    expect(asLockDelay(null)).toBe(30);
    expect(asLockDelay('nonsense')).toBe(30);
    expect(asLockDelay('900')).toBe(900);
  });
});

describe('what a lockout blocks', () => {
  it('holds a backoff open for the whole wait', () => {
    expect(remainingLockout(6, 1_000, 1_500)).toBeGreaterThan(0);
  });

  it('lets go once the wait is spent', () => {
    expect(remainingLockout(6, 1_000, 1_000 + 60_001)).toBe(0);
  });

  it('never holds while the free attempts remain', () => {
    expect(remainingLockout(5, 1_000, 1_100)).toBe(0);
  });
});
