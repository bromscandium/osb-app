import { afterEach, describe, expect, it } from 'bun:test';

import { failureFor, firstTextIn, postJson, textAt } from '@/lib/ai/call';
import { gemini } from '@/lib/ai/gemini';

const realFetch = globalThis.fetch;

const answerWith = (respond: () => Promise<Response>): Request[] => {
  const seen: Request[] = [];

  globalThis.fetch = Object.assign(
    (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push(new Request(input, init));
      return respond();
    },
    { preconnect: realFetch.preconnect },
  );

  return seen;
};

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('failureFor', () => {
  it.each([
    [401, 'credentials'],
    [403, 'credentials'],
    [429, 'rateLimited'],
    [404, 'unsupported'],
    [400, 'unsupported'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ] as const)('maps %d to %s', (status, kind) => {
    expect(failureFor(status, 'why')).toEqual({
      ok: false,
      error: { kind, detail: 'why' },
    });
  });

  it('names the status when a network failure has no reason', () => {
    expect(failureFor(418)).toEqual({
      ok: false,
      error: { kind: 'network', detail: '418' },
    });
  });
});

describe('postJson', () => {
  it('posts JSON with the given headers and returns the parsed body', async () => {
    const seen = answerWith(() =>
      Promise.resolve(Response.json({ answer: 1 })),
    );

    expect(await postJson('https://x.test/a', { k: 'v' }, { q: 2 })).toEqual({
      ok: true,
      value: { answer: 1 },
    });
    expect(seen[0]?.method).toBe('POST');
    expect(seen[0]?.headers.get('k')).toBe('v');
    expect(seen[0]?.headers.get('content-type')).toBe('application/json');
    expect(await seen[0]?.json()).toEqual({ q: 2 });
  });

  it('reports a thrown fetch as a network failure with its message', async () => {
    answerWith(() => Promise.reject(new Error('offline')));

    expect(await postJson('https://x.test', {}, {})).toEqual({
      ok: false,
      error: { kind: 'network', detail: 'offline' },
    });
  });

  it('reports a thrown non-error without detail', async () => {
    answerWith(() =>
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      Promise.reject('plain'),
    );

    expect(await postJson('https://x.test', {}, {})).toEqual({
      ok: false,
      error: { kind: 'network', detail: undefined },
    });
  });

  it('maps an error status with the reason from the body', async () => {
    answerWith(() =>
      Promise.resolve(
        Response.json({ error: { message: 'bad key' } }, { status: 401 }),
      ),
    );

    expect(await postJson('https://x.test', {}, {})).toEqual({
      ok: false,
      error: { kind: 'credentials', detail: 'bad key' },
    });
  });

  it('reports a body that is not JSON as malformed', async () => {
    answerWith(() => Promise.resolve(new Response('not json')));

    expect(await postJson('https://x.test', {}, {})).toEqual({
      ok: false,
      error: { kind: 'malformed', detail: undefined },
    });
  });
});

describe('textAt and firstTextIn', () => {
  const payload = {
    parts: [{ text: '  ' }, { other: 'x' }, { text: 'hello' }, 'loose'],
  };

  it('finds the first non-blank text in a list', () => {
    expect(firstTextIn(payload, ['parts'])).toEqual({
      ok: true,
      value: 'hello',
    });
  });

  it('reads another key when asked', () => {
    expect(firstTextIn({ parts: [{ say: 'hi' }] }, ['parts'], 'say')).toEqual({
      ok: true,
      value: 'hi',
    });
  });

  it('is malformed when the path is not a list or holds no text', () => {
    expect(firstTextIn({ parts: 'x' }, ['parts']).ok).toBe(false);
    expect(firstTextIn({ parts: [{ text: ' ' }] }, ['parts']).ok).toBe(false);
    expect(firstTextIn(null, ['parts', 0]).ok).toBe(false);
  });

  it('reads text at a mixed path', () => {
    expect(textAt({ a: [{ b: 'yes' }] }, ['a', 0, 'b'])).toEqual({
      ok: true,
      value: 'yes',
    });
    expect(textAt({ a: { 0: 'no' } }, ['a', 0]).ok).toBe(false);
  });
});

describe('gemini', () => {
  const request = { system: 'sys', user: 'hi', maxTokens: 50 };

  it('returns a function call as JSON with its arguments', async () => {
    const seen = answerWith(() =>
      Promise.resolve(
        Response.json({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'ignored' },
                  { functionCall: { name: 'spent', args: { days: 7 } } },
                ],
              },
            },
          ],
        }),
      ),
    );

    const result = await gemini.ask('key', 'model-a', {
      ...request,
      tools: [
        {
          name: 'spent',
          purpose: 'how much',
          parameters: { type: 'object', properties: {} },
        },
      ],
      picture: { base64: 'AAA', mime: 'image/png' },
    });

    expect(result).toEqual({
      ok: true,
      value: JSON.stringify({ ask: 'spent', days: 7 }),
    });
    expect(seen[0]?.url).toContain('model-a:generateContent');
    expect(seen[0]?.headers.get('x-goog-api-key')).toBe('key');

    const body = (await seen[0]?.json()) as {
      tools: {
        functionDeclarations: { name: string; parameters?: unknown }[];
      }[];
      contents: { parts: unknown[] }[];
    };
    expect(body.tools[0]?.functionDeclarations[0]?.name).toBe('spent');
    expect('parameters' in (body.tools[0]?.functionDeclarations[0] ?? {})).toBe(
      false,
    );
    expect(body.contents[0]?.parts).toHaveLength(2);
  });

  it('returns a call without arguments as its name alone', async () => {
    answerWith(() =>
      Promise.resolve(
        Response.json({
          candidates: [
            { content: { parts: [{ functionCall: { name: 'today' } }] } },
          ],
        }),
      ),
    );

    expect(await gemini.ask('k', 'm', request)).toEqual({
      ok: true,
      value: JSON.stringify({ ask: 'today' }),
    });
  });

  it('falls back to the text when nothing is called', async () => {
    const seen = answerWith(() =>
      Promise.resolve(
        Response.json({
          candidates: [{ content: { parts: [{ text: 'plain answer' }] } }],
        }),
      ),
    );

    expect(await gemini.ask('k', 'm', request)).toEqual({
      ok: true,
      value: 'plain answer',
    });

    const body = (await seen[0]?.json()) as Record<string, unknown>;
    expect('tools' in body).toBe(false);
  });

  it('is malformed when the reply has no parts', async () => {
    answerWith(() => Promise.resolve(Response.json({ candidates: [] })));

    expect((await gemini.ask('k', 'm', request)).ok).toBe(false);
  });

  it('passes a failed request through', async () => {
    answerWith(() => Promise.resolve(new Response('', { status: 429 })));

    const result = await gemini.ask('k', 'm', request);
    expect(result.ok ? null : result.error.kind).toBe('rateLimited');
  });

  it('hears speech, and silence as an empty line', async () => {
    const sound = { base64: 'BBB', mime: 'audio/mp4' };

    const hear = (key: string, model: string, said: typeof sound) => {
      if (!gemini.hear) throw new Error('gemini hears');
      return gemini.hear(key, model, said);
    };

    answerWith(() =>
      Promise.resolve(
        Response.json({
          candidates: [{ content: { parts: [{ text: 'said this' }] } }],
        }),
      ),
    );
    expect(await hear('k', 'm', sound)).toEqual({
      ok: true,
      value: 'said this',
    });

    answerWith(() => Promise.resolve(Response.json({ candidates: [] })));
    expect(await hear('k', 'm', sound)).toEqual({ ok: true, value: '' });

    answerWith(() => Promise.resolve(new Response('', { status: 403 })));
    expect((await hear('k', 'm', sound)).ok).toBe(false);
  });
});
