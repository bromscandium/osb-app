import { describe, expect, it } from 'bun:test';

import { converseInTurns } from '@/features/ai/domain/conversation';
import { stepOf } from '@/lib/ai/gemini-turns';
import type { AiStep, AiTurn } from '@/lib/ai/types';

const payload = (parts: unknown[], finishReason = 'STOP') => ({
  candidates: [{ content: { role: 'model', parts }, finishReason }],
});

describe('reading a Gemini step', () => {
  it('collects every function call with its arguments', () => {
    const step = stepOf(
      payload([
        { functionCall: { name: 'budgetStatus', args: {}, id: 'a' } },
        { functionCall: { name: 'spendingBy', args: { groupBy: 'tag' } } },
      ]),
    );

    expect(step.ok && step.value.kind).toBe('calls');
    expect(step.ok && step.value.kind === 'calls' && step.value.calls).toEqual([
      { id: 'a', name: 'budgetStatus', args: {} },
      { id: null, name: 'spendingBy', args: { groupBy: 'tag' } },
    ]);
  });

  it('joins the answer text and leaves thoughts out', () => {
    const step = stepOf(
      payload([{ text: 'planning', thought: true }, { text: 'Spent 40 EUR.' }]),
    );

    expect(step).toEqual({
      ok: true,
      value: { kind: 'text', text: 'Spent 40 EUR.' },
    });
  });

  it('reports why an empty reply ended', () => {
    expect(stepOf(payload([], 'MAX_TOKENS'))).toEqual({
      ok: false,
      error: { kind: 'malformed', detail: 'MAX_TOKENS' },
    });
  });
});

describe('a conversation in turns', () => {
  it('runs the calls, hands back the results and returns the answer', async () => {
    const seen: (readonly AiTurn[])[] = [];
    const steps: AiStep[] = [
      {
        kind: 'calls',
        calls: [{ id: null, name: 'budgetStatus', args: {} }],
        raw: { role: 'model' },
      },
      { kind: 'text', text: 'All within budget.' },
    ];

    const answer = await converseInTurns('how are my budgets?', {
      step: (turns) => {
        seen.push([...turns]);
        return Promise.resolve(steps.shift() ?? null);
      },
      run: () => 'Every budget is under its limit.',
    });

    expect(answer).toBe('All within budget.');
    expect(seen[1]?.at(-1)).toMatchObject({
      role: 'tools',
      results: [{ text: 'Every budget is under its limit.' }],
    });
  });
});
