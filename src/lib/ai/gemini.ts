import { dig, firstTextIn, postJson } from './call';
import { failed, succeeded } from '@/lib/providers/types';
import type { AiVendor } from './types';
import { geminiTurns } from './gemini-turns';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const HEARING =
  'Write out what is said in this recording, word for word, in the language it is spoken. Answer with the words alone and nothing else. If there is no speech, answer with an empty line.';

const PARAMETERS = {
  type: 'object',
  properties: {
    text: { type: 'string' },
    account: { type: 'string' },
    category: { type: 'string' },
    groupBy: { type: 'string' },
    days: { type: 'number' },
    amount: { type: 'number' },
    from: { type: 'string' },
    to: { type: 'string' },
  },
} as const;

const at = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null && key in value
    ? (value as Record<string, unknown>)[key]
    : undefined;

const reasonOf = (value: unknown): string | undefined =>
  typeof value === 'string' ? value : undefined;

const callIn = (payload: unknown): string | null => {
  const parts = at(at(at(at(payload, 'candidates'), '0'), 'content'), 'parts');

  if (!Array.isArray(parts)) return null;

  for (const part of parts) {
    const call = at(part, 'functionCall');
    const name = at(call, 'name');

    if (typeof name === 'string') {
      const args = at(call, 'args');

      return JSON.stringify({
        ask: name,
        ...(typeof args === 'object' && args !== null ? args : {}),
      });
    }
  }

  return null;
};

export const gemini: AiVendor = {
  id: 'gemini',
  displayName: 'Google Gemini',
  keySlot: 'ai.gemini',
  fallback: 'gemini-3.8-flash',
  models: [
    'gemini-4-hydrogen',
    'gemini-4-argon',
    'gemini-3.8-flash',
    'gemini-3.7-flash',
  ],

  ask: async (key, model, request) => {
    const result = await postJson(
      `${BASE}/${model}:generateContent`,
      { 'x-goog-api-key': key },
      {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [
          {
            role: 'user',
            parts: request.picture
              ? [
                  {
                    inline_data: {
                      mime_type: request.picture.mime,
                      data: request.picture.base64,
                    },
                  },
                  { text: request.user },
                ]
              : [{ text: request.user }],
          },
        ],
        generationConfig: { maxOutputTokens: request.maxTokens },
        ...(request.tools && request.tools.length > 0
          ? {
              tools: [
                {
                  functionDeclarations: request.tools.map((tool) => ({
                    name: tool.name,
                    description: tool.purpose,
                    parameters: PARAMETERS,
                  })),
                },
              ],
            }
          : {}),
      },
    );

    if (!result.ok) return result;

    const called = callIn(result.value);
    if (called !== null) return succeeded(called);

    const text = firstTextIn(result.value, [
      'candidates',
      0,
      'content',
      'parts',
    ]);
    if (text.ok) return text;

    return failed(
      'malformed',
      reasonOf(dig(result.value, ['candidates', 0, 'finishReason'])),
    );
  },

  converse: (key, model, request) =>
    geminiTurns(`${BASE}/${model}:generateContent`, key, request, PARAMETERS),

  hear: async (key, model, sound) => {
    const result = await postJson(
      `${BASE}/${model}:generateContent`,
      { 'x-goog-api-key': key },
      {
        systemInstruction: { parts: [{ text: HEARING }] },
        contents: [
          {
            role: 'user',
            parts: [
              { text: HEARING },
              { inlineData: { mimeType: sound.mime, data: sound.base64 } },
            ],
          },
        ],
        generationConfig: { maxOutputTokens: 400 },
      },
    );

    if (!result.ok) return result;

    const said = firstTextIn(result.value, [
      'candidates',
      0,
      'content',
      'parts',
    ]);

    return said.ok ? said : succeeded('');
  },
};
