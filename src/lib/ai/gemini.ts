import { firstTextIn, postJson } from './call';
import type { AiVendor } from './types';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const gemini: AiVendor = {
  id: 'gemini',
  displayName: 'Google Gemini',
  keySlot: 'ai.gemini',
  models: [
    'gemini-flash-latest',
    'gemini-flash-lite-latest',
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
      },
    );

    return result.ok
      ? firstTextIn(result.value, ['candidates', 0, 'content', 'parts'])
      : result;
  },
};
