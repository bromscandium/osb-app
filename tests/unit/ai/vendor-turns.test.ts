import { describe, expect, it } from 'bun:test';

import { anthropicStepOf } from '@/lib/ai/anthropic-turns';
import { openaiStepOf } from '@/lib/ai/openai-turns';

describe('reading an OpenAI step', () => {
  it('reads tool calls with their JSON arguments', () => {
    const step = openaiStepOf({
      choices: [
        {
          message: {
            role: 'assistant',
            tool_calls: [
              {
                id: 'c1',
                function: { name: 'budgetStatus', arguments: '{"x":1}' },
              },
            ],
          },
        },
      ],
    });

    expect(step.ok && step.value.kind === 'calls' && step.value.calls).toEqual([
      { id: 'c1', name: 'budgetStatus', args: { x: 1 } },
    ]);
  });

  it('reads a plain answer', () => {
    expect(
      openaiStepOf({ choices: [{ message: { content: ' Done. ' } }] }),
    ).toEqual({ ok: true, value: { kind: 'text', text: 'Done.' } });
  });
});

describe('reading an Anthropic step', () => {
  it('reads tool use blocks', () => {
    const step = anthropicStepOf({
      content: [
        { type: 'text', text: 'Let me look.' },
        {
          type: 'tool_use',
          id: 't1',
          name: 'spendingBy',
          input: { groupBy: 'tag' },
        },
      ],
    });

    expect(step.ok && step.value.kind === 'calls' && step.value.calls).toEqual([
      { id: 't1', name: 'spendingBy', args: { groupBy: 'tag' } },
    ]);
  });

  it('says why an empty reply ended', () => {
    expect(anthropicStepOf({ content: [], stop_reason: 'max_tokens' })).toEqual(
      {
        ok: false,
        error: { kind: 'malformed', detail: 'max_tokens' },
      },
    );
  });
});
