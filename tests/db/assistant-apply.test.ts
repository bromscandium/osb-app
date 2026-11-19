import { describe, expect, it, mock } from 'bun:test';
import { eq } from 'drizzle-orm';

import * as schema from '@/lib/db/schema';
import type { Proposal } from '@/features/ai/domain/proposal';
import type { ToolCall } from '@/features/ai/domain/tools';
import { fromMicros, microsFromRaw, toMicros } from '@/lib/money';
import {
  mockLedger,
  mockSecrets,
  mockSettingsMirror,
  seedMinimal,
} from './helpers';

const { db } = mockLedger();
mockSettingsMirror();
mockSecrets();

void mock.module('@modules/osb-icons', () => ({
  wearIcon: () => 'MainActivityIconDefault',
  hasIconSwitch: true,
}));

const { applyProposal } = await import('@/features/ai/domain/apply-proposal');
const { useAppearanceStore } = await import('@/store/appearance');

const { typeId, accountId } = await seedMinimal(db);

await db.insert(schema.currencies).values({ code: 'USD', name: 'Dollar' });

const cashId = crypto.randomUUID();
await db.insert(schema.accounts).values({
  id: cashId,
  name: 'Cash USD',
  typeId,
  currency: 'USD',
});

const foodId = crypto.randomUUID();
await db
  .insert(schema.categories)
  .values({ id: foodId, name: 'Food', kind: 'expense' });

const homeId = crypto.randomUUID();
await db
  .insert(schema.categories)
  .values({ id: homeId, name: 'Home', kind: 'expense' });

const lookups = {
  categories: [
    { id: foodId, name: 'Food' },
    { id: homeId, name: 'Home' },
  ],
  accounts: [
    { id: accountId, name: 'Test account', currency: 'UAH' },
    { id: cashId, name: 'Cash USD', currency: 'USD' },
  ],
  tags: [] as { id: string; name: string }[],
  baseCurrency: 'UAH',
  today: '2026-11-19',
  table: null,
};

const call = (over: Partial<ToolCall>): ToolCall => ({
  tool: 'setBudget',
  text: null,
  account: null,
  category: null,
  amount: null,
  groupBy: 'category',
  days: null,
  from: null,
  to: null,
  args: {},
  ...over,
});

const proposal = (
  over: Partial<ToolCall>,
  targets?: readonly string[],
): Proposal => {
  const made = call(over);

  return {
    id: crypto.randomUUID(),
    tool: made.tool,
    call: made,
    title: '',
    changes: [],
    state: 'open',
    ...(targets ? { targets } : {}),
  };
};

const spend = async (amount: number, note: string | null = null) => {
  const id = crypto.randomUUID();
  await db.insert(schema.transactions).values({
    id,
    type: 'expense',
    amount: toMicros(-amount),
    currency: 'UAH',
    occurredAt: '2026-11-10T10:00:00.000Z',
    accountId,
    categoryId: foodId,
    note,
  });

  return id;
};

const rowOf = async (id: string) => {
  const [row] = await db
    .select()
    .from(schema.transactions)
    .where(eq(schema.transactions.id, id));

  return row;
};

describe('budgets from the assistant', () => {
  it('creates a weekly budget that carries over, then changes only its limit', async () => {
    expect(
      await applyProposal(
        proposal({
          category: 'food',
          amount: 3000,
          args: { period: 'weekly', rollover: true, account: 'Test account' },
        }),
        lookups,
      ),
    ).toBe(true);

    expect(
      await applyProposal(
        proposal({ category: 'Food', amount: 4000 }),
        lookups,
      ),
    ).toBe(true);

    const [budget] = await db
      .select()
      .from(schema.budgets)
      .where(eq(schema.budgets.categoryId, foodId));

    expect(budget?.period).toBe('weekly');
    expect(budget?.rollover).toBe(true);
    expect(budget?.accountId).toBe(accountId);
    expect(fromMicros(microsFromRaw(budget?.amount ?? 0))).toBe(4000);
  });

  it('refuses a new budget with no amount or an unknown category', async () => {
    expect(await applyProposal(proposal({ category: 'Home' }), lookups)).toBe(
      false,
    );
    expect(
      await applyProposal(proposal({ category: 'Nope', amount: 5 }), lookups),
    ).toBe(false);
  });
});

describe('recurring payments from the assistant', () => {
  it('creates one, then changes its amount and keeps the rest', async () => {
    expect(
      await applyProposal(
        proposal({
          tool: 'newRecurring',
          args: {
            name: 'Netflix',
            amount: 349,
            frequency: 'monthly',
            category: 'Home',
            startsOn: '2026-12-13',
          },
        }),
        lookups,
      ),
    ).toBe(true);

    const [made] = await db.select().from(schema.recurrences);
    expect(made?.startsOn).toBe('2026-12-13');

    expect(
      await applyProposal(
        proposal(
          {
            tool: 'editRecurring',
            args: { name: 'Netflix', amount: 399, type: 'expense' },
          },
          [made?.id ?? ''],
        ),
        lookups,
      ),
    ).toBe(true);

    const [held] = await db.select().from(schema.recurrences);
    const template = held?.template as { amount: number; categoryId: string };

    expect(fromMicros(microsFromRaw(template.amount))).toBe(-399);
    expect(template.categoryId).toBe(homeId);
    expect(held?.frequency).toBe('monthly');
  });

  it('refuses to edit what is gone or to create with no account', async () => {
    expect(
      await applyProposal(
        proposal({ tool: 'editRecurring', args: { amount: 1 } }, ['missing']),
        lookups,
      ),
    ).toBe(false);
    expect(
      await applyProposal(proposal({ tool: 'editRecurring' }), lookups),
    ).toBe(false);
    expect(
      await applyProposal(
        proposal({ tool: 'newRecurring', args: { name: 'X', amount: 1 } }),
        { ...lookups, accounts: [] },
      ),
    ).toBe(false);
  });
});

describe('transaction edits from the assistant', () => {
  it('changes amount, account, category and day', async () => {
    const id = await spend(240);

    expect(
      await applyProposal(
        proposal(
          {
            tool: 'editTransaction',
            args: {
              amount: 260,
              account: 'cash usd',
              category: 'Home',
              date: '2026-11-18',
            },
          },
          [id],
        ),
        lookups,
      ),
    ).toBe(true);

    const row = await rowOf(id);
    expect(fromMicros(microsFromRaw(row?.amount ?? 0))).toBe(-260);
    expect(row?.accountId).toBe(cashId);
    expect(row?.categoryId).toBe(homeId);
    expect(row?.occurredAt.startsWith('2026-11-18')).toBe(true);
  });

  it('keeps what is not named and refuses a missing target', async () => {
    const id = await spend(50);

    expect(
      await applyProposal(
        proposal({ tool: 'editTransaction', args: {} }, [id]),
        lookups,
      ),
    ).toBe(true);
    expect(fromMicros(microsFromRaw((await rowOf(id))?.amount ?? 0))).toBe(-50);
    expect(
      await applyProposal(proposal({ tool: 'editTransaction' }), lookups),
    ).toBe(false);
    expect(
      await applyProposal(
        proposal({ tool: 'editTransaction' }, ['missing']),
        lookups,
      ),
    ).toBe(false);
  });

  it('writes a note, posts drafts and moves a category', async () => {
    const id = await spend(10);

    expect(
      await applyProposal(
        proposal({ tool: 'addNote', args: { note: 'for mum' } }, [id]),
        lookups,
      ),
    ).toBe(true);
    expect((await rowOf(id))?.note).toBe('for mum');

    await db
      .update(schema.transactions)
      .set({ status: 'draft' })
      .where(eq(schema.transactions.id, id));
    expect(
      await applyProposal(proposal({ tool: 'postDrafts' }, [id]), lookups),
    ).toBe(true);
    expect((await rowOf(id))?.status).toBe('accepted');

    expect(
      await applyProposal(
        proposal({ tool: 'categorise', category: 'Home' }, [id]),
        lookups,
      ),
    ).toBe(true);
    expect((await rowOf(id))?.categoryId).toBe(homeId);
  });

  it('splits a transaction into parts', async () => {
    const id = await spend(612, 'Silpo');

    expect(
      await applyProposal(
        proposal(
          {
            tool: 'splitItems',
            args: {
              parts: [
                { category: 'Food', amount: 400 },
                { category: 'Home', amount: 212 },
              ],
            },
          },
          [id],
        ),
        lookups,
      ),
    ).toBe(true);

    expect(await rowOf(id)).toBeUndefined();
  });
});

describe('transfers from the assistant', () => {
  it('records what left and what arrived, with a fee', async () => {
    expect(
      await applyProposal(
        proposal({
          tool: 'addTransfer',
          amount: 8300,
          args: { from: 'Test account', to: 'Cash USD', rate: 0.025, fee: 50 },
        }),
        lookups,
      ),
    ).toBe(true);

    const [row] = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.type, 'transfer'));

    expect(row?.counterAccountId).toBe(cashId);
    expect(fromMicros(microsFromRaw(row?.fee ?? 0))).toBe(50);
  });

  it('refuses a transfer to the same account', async () => {
    expect(
      await applyProposal(
        proposal({
          tool: 'addTransfer',
          amount: 5,
          args: { from: 'Test account', to: 'Test account' },
        }),
        lookups,
      ),
    ).toBe(false);
  });
});

describe('names from the assistant', () => {
  it('renames an account, creates and renames a category', async () => {
    expect(
      await applyProposal(
        proposal({
          tool: 'editAccount',
          args: { name: 'Cash USD', newName: 'Dollars' },
        }),
        lookups,
      ),
    ).toBe(true);
    expect(
      await applyProposal(
        proposal({
          tool: 'editCategory',
          args: { name: 'Pets', kind: 'income' },
        }),
        lookups,
      ),
    ).toBe(true);
    expect(
      await applyProposal(
        proposal({
          tool: 'editCategory',
          args: { name: 'Home', newName: 'House' },
        }),
        lookups,
      ),
    ).toBe(true);

    const names = (await db.select().from(schema.categories)).map(
      (row) => row.name,
    );
    expect(names).toContain('Pets');
    expect(names).toContain('House');
    expect(
      await applyProposal(
        proposal({ tool: 'editCategory', args: { name: 'Home' } }),
        lookups,
      ),
    ).toBe(false);
    expect(
      await applyProposal(proposal({ tool: 'editCategory' }), lookups),
    ).toBe(false);
    expect(
      await applyProposal(proposal({ tool: 'editAccount' }), lookups),
    ).toBe(false);
  });

  it('creates a tag on matching transactions, then renames it', async () => {
    const id = await spend(5);

    expect(
      await applyProposal(
        proposal({ tool: 'editTag', args: { name: 'Trip' } }, [id]),
        lookups,
      ),
    ).toBe(true);

    const [tag] = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.name, 'Trip'));

    expect(
      await applyProposal(
        proposal({
          tool: 'editTag',
          args: { name: 'Trip', newName: 'Travel' },
        }),
        { ...lookups, tags: [{ id: tag?.id ?? '', name: 'Trip' }] },
      ),
    ).toBe(true);
    expect(await applyProposal(proposal({ tool: 'editTag' }), lookups)).toBe(
      false,
    );

    const [renamed] = await db
      .select()
      .from(schema.tags)
      .where(eq(schema.tags.id, tag?.id ?? ''));
    expect(renamed?.name).toBe('Travel');
  });
});

describe('the look from the assistant', () => {
  it('changes only what it names', async () => {
    expect(
      await applyProposal(
        proposal({
          tool: 'setAppearance',
          args: {
            theme: 'dark',
            accent: 'violet',
            saturation: 'muted',
            surface: 'monochrome',
          },
        }),
        lookups,
      ),
    ).toBe(true);

    const held = useAppearanceStore.getState();
    expect(held.themeMode).toBe('dark');
    expect(held.accent).toBe('violet');
    expect(held.saturation).toBe('muted');
    expect(held.surfaceMode).toBe('monochrome');

    expect(
      await applyProposal(proposal({ tool: 'setAppearance' }), lookups),
    ).toBe(true);
  });

  it('a tool with no applier changes nothing', async () => {
    expect(
      await applyProposal(proposal({ tool: 'accountBalances' }), lookups),
    ).toBe(false);
  });
});
