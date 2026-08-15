import { firstTextIn, postJson } from './call';
import { succeeded } from '@/lib/providers/types';
import type { AiVendor } from './types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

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
  models: [
    'gemini-flash-lite-latest',
    'gemini-flash-latest',
    'gemini-pro-latest',
  ],

  ask: async (key, model, request) => {
    const result = await postJson(
      `${BASE}/${model}:generateContent`,
      { 'x-goog-api-key': key },
      {
        systemInstruction: { parts: [{ text: request.system }] },
        contents: [{ role: 'user', parts: [{ text: request.user }] }],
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

    return firstTextIn(result.value, ['candidates', 0, 'content', 'parts']);
  },
};
