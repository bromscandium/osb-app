import { describe, expect, it } from 'bun:test';

import { readReply, toolRules, TOOLS } from '@/features/ai/domain/tools';

describe('reading what the model replied', () => {
  it('takes a plain sentence as the answer', () => {
    const reply = readReply('You spent 42 EUR on pizza.');

    expect(reply).toEqual({
      kind: 'answer',
      text: 'You spent 42 EUR on pizza.',
    });
  });

  it('takes a wrapped answer as the answer', () => {
    expect(readReply('{"answer": "42 EUR"}')).toEqual({
      kind: 'answer',
      text: '42 EUR',
    });
  });

  it('takes a bare zero as an answer, not as nothing said', () => {
    expect(readReply('{"answer": 0}')).toEqual({ kind: 'answer', text: '0' });
  });

  it('hears a request for data', () => {
    const reply = readReply('{"tool": "searchTransactions", "text": "pizza"}');

    expect(reply.kind).toBe('call');
    expect(reply.kind === 'call' && reply.call.tool).toBe('searchTransactions');
    expect(reply.kind === 'call' && reply.call.text).toBe('pizza');
  });

  it('digs the JSON out of whatever the model wrapped it in', () => {
    const reply = readReply(
      'Sure, let me look.\n```json\n{"tool": "accountBalances"}\n```',
    );

    expect(reply.kind).toBe('call');
  });

  it('keeps a date only when it looks like one', () => {
    const reply = readReply(
      '{"tool": "spendingBy", "from": "2026-08-01T00:00:00Z", "to": "soon"}',
    );

    expect(reply.kind === 'call' && reply.call.from).toBe('2026-08-01');
    expect(reply.kind === 'call' && reply.call.to).toBeNull();
  });

  it('refuses a tool nobody has rather than obeying it', () => {
    const reply = readReply('{"tool": "deleteEverything"}');

    expect(reply.kind).toBe('unreadable');
  });

  it('treats broken JSON as something it said, not something it asked', () => {
    expect(readReply('{"tool": ').kind).toBe('answer');
  });

  it('names every tool in the rules it hands the model', () => {
    const rules = toolRules();

    for (const tool of TOOLS) expect(rules).toContain(tool.name);
  });
});

describe('an account named in a call', () => {
  it('is carried through', () => {
    const reply = readReply('{"tool": "spendingBy", "account": "Monobank"}');

    expect(reply.kind === 'call' && reply.call.account).toBe('Monobank');
  });

  it('is absent when it was not named', () => {
    const reply = readReply('{"tool": "accountBalances"}');

    expect(reply.kind === 'call' && reply.call.account).toBeNull();
  });
});

describe('the word a request is wrapped in', () => {
  it('is ask, which Gemini does not mistake for a function call', () => {
    expect(toolRules()).toContain('"ask"');
    expect(toolRules()).not.toContain('"tool"');
  });

  it('still understands the older word', () => {
    const reply = readReply('{"tool": "accountBalances"}');

    expect(reply.kind).toBe('call');
  });

  it('understands the new one', () => {
    const reply = readReply('{"ask": "accountBalances"}');

    expect(reply.kind).toBe('call');
  });
});
