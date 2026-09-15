import { postJson, textAt } from './call';
import type { AiVendor } from './types';

export const openrouter: AiVendor = {
  id: 'openrouter',
  displayName: 'OpenRouter',
  keySlot: 'ai.openrouter',
  models: [
    'anthropic/claude-haiku-4.5',
    'anthropic/claude-sonnet-5',
    'openai/gpt-5.2-mini',
    'google/gemini-flash-latest',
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
          {
            role: 'user',
            content: request.picture
              ? [
                  { type: 'text', text: request.user },
                  {
                    type: 'image_url',
                    image_url: {
                      url: `data:${request.picture.mime};base64,${request.picture.base64}`,
                    },
                  },
                ]
              : request.user,
          },
        ],
      },
    );

    return result.ok
      ? textAt(result.value, ['choices', 0, 'message', 'content'])
      : result;
  },
};
