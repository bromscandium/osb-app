import { describe, expect, it } from 'bun:test';

import { mockLedger, mockSecrets } from './helpers';

mockLedger();
const held = mockSecrets();

const { createConnection } = await import('@/lib/db/repositories/connections');
const { wipeKeys } = await import('@/lib/secrets/wipe');

describe('wipeKeys', () => {
  it('drops the AI keys, own rate sources and bank tokens', async () => {
    const id = await createConnection({
      providerId: 'monobank',
      institutionId: 'monobank',
      label: 'Monobank',
    });

    for (const key of [
      'ai.gemini',
      'ai.openai',
      'ai.anthropic',
      'rates.own.fiat',
      'rates.fiat',
      `connection.${id}`,
      'banking.monobank',
    ]) {
      held.set(key, 'secret');
    }

    await wipeKeys();

    expect([...held.keys()]).toEqual([]);
  });
});
