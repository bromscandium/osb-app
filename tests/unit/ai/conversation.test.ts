import { describe, expect, it } from 'bun:test';

import { converse, MOST_ROUNDS } from '@/features/ai/domain/conversation';

const asker = (replies: string[], ran: string[] = []) => {
  let at = 0;

  return {
    ran,
    ask: (user: string) => {
      ran.push(user);
      return Promise.resolve(replies[at++] ?? null);
    },
    run: () => 'Found 2, totalling -37.00 EUR',
  };
};

describe('a conversation with tools', () => {
  it('answers straight away when it can', async () => {
    expect(await converse('how much?', asker(['42 EUR']))).toBe('42 EUR');
  });

  it('asks for what it needs, then answers', async () => {
    const answer = await converse(
      'how much on pizza?',
      asker([
        '{"tool": "searchTransactions", "text": "pizza"}',
        '{"answer": "37 EUR on pizza"}',
      ]),
    );

    expect(answer).toBe('37 EUR on pizza');
  });

  it('stops without another round once a change waits on a card', async () => {
    const spy = asker([
      '{"tool": "setBudget", "category": "Food", "amount": 400}',
      '{"answer": "never asked"}',
    ]);

    const answer = await converse('limit food to 400', {
      ...spy,
      settled: () => 'Check the card',
    });

    expect(answer).toBe('Check the card');
    expect(spy.ran).toHaveLength(1);
  });

  it('hands the tool result back with the question', async () => {
    const spy = asker([
      '{"tool": "searchTransactions", "text": "pizza"}',
      '{"answer": "done"}',
    ]);

    await converse('how much on pizza?', spy);

    expect(spy.ran[1]).toContain('how much on pizza?');
    expect(spy.ran[1]).toContain('Found 2');
  });

  it('gives up rather than asking forever', async () => {
    const forever = Array.from(
      { length: 10 },
      () => '{"tool": "accountBalances"}',
    );
    const spy = asker(forever);

    expect(await converse('and now?', spy)).toBeNull();
    expect(spy.ran).toHaveLength(MOST_ROUNDS);
  });

  it('stops when the vendor says nothing', async () => {
    expect(await converse('hello?', asker([]))).toBeNull();
  });
});

describe('what it says it is doing', () => {
  it('reports thinking before every round', async () => {
    const steps: string[] = [];
    const spy = {
      ...asker(['{"answer": "42"}']),
      onStep: (step: string) => steps.push(step),
    };

    await converse('how much?', spy);

    expect(steps).toEqual(['thinking']);
  });

  it('stays on looking while it reads what it asked for', async () => {
    const steps: string[] = [];
    const spy = {
      ...asker(['{"tool": "accountBalances"}', '{"answer": "done"}']),
      onStep: (step: string) => steps.push(step),
    };

    await converse('what do I have?', spy);

    expect(steps).toEqual(['thinking', 'looking']);
  });
});
