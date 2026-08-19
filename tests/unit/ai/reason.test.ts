import { describe, expect, it } from 'bun:test';

import { reasonIn } from '@/lib/ai/reason';

describe('what the vendor said went wrong', () => {
  it('reads the sentence Google puts in the body', () => {
    const body = JSON.stringify({
      error: {
        code: 429,
        message:
          'You exceeded your current quota.\n* Quota exceeded for metric: requests, limit: 5',
      },
    });

    expect(reasonIn(body)).toBe('You exceeded your current quota.');
  });

  it('reads the shape OpenAI uses', () => {
    expect(
      reasonIn(JSON.stringify({ error: { message: 'Incorrect API key' } })),
    ).toBe('Incorrect API key');
  });

  it('falls back to the type when there is no message', () => {
    expect(
      reasonIn(JSON.stringify({ error: { type: 'invalid_request_error' } })),
    ).toBe('invalid_request_error');
  });

  it('keeps plain text that is not JSON at all', () => {
    expect(reasonIn('Bad Gateway')).toBe('Bad Gateway');
  });

  it('says nothing about an empty body', () => {
    expect(reasonIn('')).toBeUndefined();
    expect(reasonIn('{}')).toBeUndefined();
  });

  it('never returns something too long to show', () => {
    const long = JSON.stringify({ error: { message: 'x'.repeat(1000) } });

    expect((reasonIn(long) ?? '').length).toBeLessThanOrEqual(160);
  });
});
