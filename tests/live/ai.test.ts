import { describe, expect, it } from 'bun:test';

import { converse } from '@/features/ai/domain/conversation';
import { answerSystem } from '@/features/ai/domain/answer';
import { historyText } from '@/features/ai/domain/history';
import { runTool, type Ledger } from '@/features/ai/domain/tool-answers';
import { readReply, toolRules } from '@/features/ai/domain/tools';
import { gemini } from '@/lib/ai/gemini';
import { toMicros } from '@/lib/money';

const key = process.env.OSB_AI_KEY ?? '';
const model = process.env.OSB_AI_MODEL ?? 'gemini-flash-latest';

let seq = 0;

const row = (over: Record<string, unknown>) =>
  ({
    id: `row-${(seq += 1)}`,
    type: 'expense',
    amount: toMicros(-10),
    currency: 'EUR',
    fxRate: 1,
    occurredAt: '2026-08-12T10:00:00.000Z',
    accountId: 'a',
    counterAccountId: null,
    categoryId: 'food',
    categoryName: 'Food',
    categoryIcon: null,
    categoryColor: null,
    accountName: 'Cash',
    payeeName: null,
    note: null,
    tagNames: [],
    ...over,
  }) as never;

const ledger: Ledger = {
  rows: [
    row({ payeeName: 'Pizza Day', amount: toMicros(-12) }),
    row({ payeeName: "Domino's", amount: toMicros(-25), note: 'pizza night' }),
    row({
      payeeName: 'Silpo',
      categoryName: 'Groceries',
      amount: toMicros(-40),
    }),
  ],
  accounts: [{ name: 'Cash', currency: 'EUR', balance: Number(toMicros(250)) }],
  budgets: [
    {
      name: 'Food',
      limit: Number(toMicros(100)),
      spent: Number(toMicros(-90)),
    },
  ],
  due: [
    {
      name: 'Rent',
      when: '2026-08-15T00:00:00.000Z',
      amount: Number(toMicros(800)),
      currency: 'EUR',
    },
  ],
  rates: { UAH: 48.5 },
  tags: {},
};

const settings = {
  baseCurrency: 'EUR',
  uncategorised: 'Other',
  today: '2026-08-13',
};

const used: string[] = [];

/**
 * The free tier allows five requests a minute and a question may take three,
 * so the run paces itself rather than blaming the model for a quota.
 */
const PACE_MS = 20_000;

const paced = async (): Promise<void> => {
  await new Promise((wake) => setTimeout(wake, PACE_MS));
};

const ask = async (question: string, history: string = '') => {
  const system = [answerSystem('en'), toolRules()].join('\n\n');
  const user = history ? [history, '', question].join('\n') : question;

  return converse(user, {
    ask: async (text) => {
      await paced();

      const result = await gemini.ask(key, model, {
        system,
        user: text,
        maxTokens: 800,
      });

      if (!result.ok)
        throw new Error(`${result.error.kind}: ${result.error.detail ?? ''}`);

      return result.value;
    },
    run: (reply) => {
      if (reply.kind !== 'call') return 'No such tool.';

      used.push(reply.call.tool);

      return runTool(reply.call, ledger, settings);
    },
  });
};

describe.if(key.length > 0)('the assistant against a live model', () => {
  it('keeps the protocol rather than talking around it', async () => {
    await paced();

    const result = await gemini.ask(key, model, {
      system: [answerSystem('en'), toolRules()].join('\n\n'),
      user: 'How much did I spend on pizza?',
      maxTokens: 400,
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      const reply = readReply(result.value);
      expect(reply.kind).not.toBe('unreadable');
    }
  }, 120_000);

  it('searches when asked about a word, and gets the figure right', async () => {
    used.length = 0;
    const answer = await ask('How much did I spend on pizza? Answer in EUR.');

    expect(used).toContain('searchTransactions');
    expect(answer).toContain('37');
  }, 240_000);

  it('reaches for the budget when asked about a limit', async () => {
    used.length = 0;
    await ask('Have I got any budget left for food?');

    expect(used).toContain('budgetStatus');
  }, 240_000);

  it('reaches for what is due when asked about the week ahead', async () => {
    used.length = 0;
    await ask('What is being taken from me in the next few days?');

    expect(used).toContain('upcoming');
  }, 240_000);

  it('answers a follow-up from what was said before', async () => {
    used.length = 0;
    const answer = await ask(
      'And on that one?',
      historyText([
        { from: 'you', text: 'How much did I spend at Silpo?' },
        { from: 'assistant', text: 'You spent 40.00 EUR at Silpo.' },
      ]),
    );

    expect(answer).not.toBeNull();
  }, 240_000);

  it('writes nothing without being told to', async () => {
    used.length = 0;
    await ask('Tidy up my categories, would you.');

    expect(used).not.toContain('categorise');
  }, 240_000);
});
