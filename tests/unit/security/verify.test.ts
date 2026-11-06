import { beforeEach, describe, expect, it, mock } from 'bun:test';

const vault = new Map<string, string>();

void mock.module('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: (_: string, value: string) => Promise.resolve(value),
  randomUUID: () => 'salt',
}));

void mock.module('expo-local-authentication', () => ({}));

void mock.module('@/lib/secrets', () => ({
  readSecret: (key: string) => Promise.resolve(vault.get(key) ?? null),
  putSecret: (key: string, value: string) => {
    vault.set(key, value);
    return Promise.resolve();
  },
  dropSecret: (key: string) => {
    vault.delete(key);
    return Promise.resolve();
  },
  wipeKeys: () => {
    vault.clear();
    return Promise.resolve();
  },
}));

const lock = await import('@/features/security/domain/lock');

describe('proving the current secret', () => {
  beforeEach(() => {
    vault.clear();
    vault.set('security.secretSalt', 'salt');
    vault.set('security.secretHash', 'salt:1234');
  });

  it('counts a wrong guess as a failed attempt', async () => {
    expect(await lock.verifySecret('0000')).toBe(false);
    expect((await lock.readAttempts()).failures).toBe(1);
  });

  it('wipes once the failures reach the limit when wiping is on', async () => {
    vault.set('security.wipeOnFailures', 'true');
    vault.set('security.wipeAfter', '3');
    vault.set('security.failedAttempts', '2');

    expect(await lock.verifySecret('0000')).toBe(false);
    expect(vault.size).toBe(0);
  });

  it('accepts the right secret and clears the count', async () => {
    vault.set('security.failedAttempts', '2');

    expect(await lock.verifySecret('1234')).toBe(true);
    expect((await lock.readAttempts()).failures).toBe(0);
  });
});
