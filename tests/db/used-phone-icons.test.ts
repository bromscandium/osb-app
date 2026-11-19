import { describe, expect, it } from 'bun:test';

import * as schema from '@/lib/db/schema';
import { mockLedger, seedMinimal } from './helpers';

const { db } = mockLedger();

const { usedPhoneIconFiles } =
  await import('@/lib/db/repositories/phone-icon-use');

describe('usedPhoneIconFiles', () => {
  it('names only the phone icons an account or category wears', async () => {
    await seedMinimal(db);
    await db.update(schema.accounts).set({ icon: 'app:com.bank' });
    await db.insert(schema.categories).values([
      { id: crypto.randomUUID(), name: 'Cafe', icon: 'app:com.cafe' },
      { id: crypto.randomUUID(), name: 'Food', icon: 'Wallet' },
    ]);

    expect([...(await usedPhoneIconFiles())].sort()).toEqual([
      'com.bank.png',
      'com.cafe.png',
    ]);
  });
});
