import { describe, expect, it } from 'bun:test';

import {
  backlogKey,
  hull,
  planReads,
  readBacklog,
} from '@/features/banks/domain/backlog';

const fresh = {
  from: '2026-11-01T00:00:00.000Z',
  to: '2026-11-05T00:00:00.000Z',
};

describe('bank sync backlog', () => {
  it('reads a stored backlog and ignores junk', () => {
    expect(readBacklog('{"a":{"from":"x","to":"y"},"b":3}')).toEqual({
      a: { from: 'x', to: 'y' },
    });
    expect(readBacklog('nope')).toEqual({});
    expect(readBacklog(null)).toEqual({});
  });

  it('widens a held range to cover the fresh one', () => {
    expect(
      hull(
        { from: '2026-10-20T00:00:00.000Z', to: '2026-10-25T00:00:00.000Z' },
        fresh,
      ),
    ).toEqual({ from: '2026-10-20T00:00:00.000Z', to: fresh.to });
    expect(hull(undefined, { from: fresh.to, to: fresh.to })).toBeNull();
  });

  it('reads the account left behind first, so a second card is not starved', () => {
    const plans = planReads(
      [
        { externalId: 'first', currency: 'UAH' },
        { externalId: 'second', currency: 'USD' },
        { externalId: null, currency: 'UAH' },
      ],
      {
        second: {
          from: '2026-10-01T00:00:00.000Z',
          to: '2026-10-02T00:00:00.000Z',
        },
      },
      fresh,
    );

    expect(plans.map((plan) => plan.externalId)).toEqual(['second', 'first']);
    expect(plans[0]!.want).toEqual({
      from: '2026-10-01T00:00:00.000Z',
      to: fresh.to,
    });
  });

  it("keys each connection's backlog apart", () => {
    expect(backlogKey('c1')).toBe('bank.backlog.c1');
  });

  it('keeps only entries holding a string from and a string to', () => {
    expect(
      readBacklog(
        JSON.stringify({
          ok: { from: 'x', to: 'y' },
          nil: null,
          text: 'range',
          noFrom: { to: 'y' },
          noTo: { from: 'x' },
          numFrom: { from: 1, to: 'y' },
          numTo: { from: 'x', to: 2 },
        }),
      ),
    ).toEqual({ ok: { from: 'x', to: 'y' } });
  });

  it('plans no read for an account with nothing to fetch', () => {
    expect(
      planReads([{ externalId: 'idle' }], {}, { from: fresh.to, to: fresh.to }),
    ).toEqual([]);
  });
});
