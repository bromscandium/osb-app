import { describe, expect, it } from 'bun:test';

import { thisMonthUnlessSet } from '@/features/ai/domain/tool-answers';
import type { ToolCall } from '@/features/ai/domain/tools';

const call: ToolCall = {
  tool: 'searchTransactions',
  text: null,
  account: null,
  category: null,
  amount: null,
  groupBy: 'category',
  days: null,
  from: null,
  to: null,
  args: {},
};

describe('a search with no period', () => {
  it('covers the current month up to today', () => {
    expect(thisMonthUnlessSet(call, '2026-11-15')).toMatchObject({
      from: '2026-11-01',
      to: '2026-11-15',
    });
  });

  it('keeps a period the model gave', () => {
    const given = { ...call, from: '2026-10-01' };

    expect(thisMonthUnlessSet(given, '2026-11-15')).toBe(given);
  });
});
