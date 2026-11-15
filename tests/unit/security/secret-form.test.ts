import { describe, expect, it } from 'bun:test';

import {
  lockFormReady,
  lockMode,
  passwordFormReady,
  pinKeyboard,
} from '@/features/security/domain/secret-form';

describe('lockMode', () => {
  it('sets a first secret with the default keyboard when nothing is stored', () => {
    expect(lockMode(undefined)).toEqual({
      changing: false,
      byFinger: false,
      currentKeyboard: 'default',
    });
  });

  it('changes a PIN, by finger when biometrics are on', () => {
    expect(
      lockMode({ hasSecret: true, biometricsEnabled: true, kind: 'pin' }),
    ).toEqual({
      changing: true,
      byFinger: true,
      currentKeyboard: 'number-pad',
    });
  });

  it('never offers the finger without a stored secret', () => {
    expect(
      lockMode({ hasSecret: false, biometricsEnabled: true, kind: 'password' }),
    ).toEqual({ changing: false, byFinger: false, currentKeyboard: 'default' });
    expect(
      lockMode({ hasSecret: true, biometricsEnabled: false, kind: null }),
    ).toEqual({ changing: true, byFinger: false, currentKeyboard: 'default' });
  });
});

describe('lockFormReady', () => {
  const ready = {
    problem: null,
    secret: '1234',
    confirmation: '1234',
    changing: true,
    byFinger: false,
    current: '0000',
    share: null,
  };

  it('is ready when matched, proven and not sharing', () => {
    expect(lockFormReady(ready)).toBe(true);
    expect(lockFormReady({ ...ready, current: '', byFinger: true })).toBe(true);
    expect(lockFormReady({ ...ready, current: '', changing: false })).toBe(
      true,
    );
  });

  it('waits on a problem, a mismatch, an unproven change or a share', () => {
    expect(lockFormReady({ ...ready, problem: 'short' })).toBe(false);
    expect(lockFormReady({ ...ready, confirmation: '9' })).toBe(false);
    expect(lockFormReady({ ...ready, current: '' })).toBe(false);
    expect(lockFormReady({ ...ready, share: 1 })).toBe(false);
  });
});

describe('passwordFormReady', () => {
  const ready = {
    valid: true,
    kind: 'pin',
    secret: '1234',
    changing: false,
    current: '',
    busy: false,
  };

  it('takes digits for a PIN and anything for a password', () => {
    expect(passwordFormReady(ready)).toBe(true);
    expect(passwordFormReady({ ...ready, secret: '12a' })).toBe(false);
    expect(
      passwordFormReady({ ...ready, kind: 'password', secret: '12a' }),
    ).toBe(true);
  });

  it('waits while invalid, busy or missing the current secret', () => {
    expect(passwordFormReady({ ...ready, valid: false })).toBe(false);
    expect(passwordFormReady({ ...ready, busy: true })).toBe(false);
    expect(passwordFormReady({ ...ready, changing: true })).toBe(false);
    expect(passwordFormReady({ ...ready, changing: true, current: '1' })).toBe(
      true,
    );
  });
});

describe('pinKeyboard', () => {
  it('uses a short number pad for a PIN', () => {
    expect(pinKeyboard('pin')).toEqual({
      keyboardType: 'number-pad',
      maxLength: 12,
    });
    expect(pinKeyboard('password')).toEqual({
      keyboardType: 'default',
      maxLength: 64,
    });
  });
});
