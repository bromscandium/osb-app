import { postJson, textAt } from './call';
import type { AiVendor } from './types';

export const openrouter: AiVendor = {
  id: 'openrouter',
  displayName: 'OpenRouter',
  keySlot: 'ai.openrouter',
  models: [
    'anthropic/claude-haiku-4.5',
    'openai/gpt-5-mini',
    'google/gemini-2.5-flash',
    'meta-llama/llama-3.3-70b-instruct',
  ],

  ask: async (key, model, request) => {
    const result = await postJson(
      'https://openrouter.ai/api/v1/chat/completions',
      { Authorization: `Bearer ${key}` },
      {
        model,
        max_tokens: request.maxTokens,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.user },
        ],
      },
    );

    return result.ok
      ? textAt(result.value, ['choices', 0, 'message', 'content'])
      : result;
  },
};
