import { postJson, textAt } from './call';
import type { AiVendor } from './types';

export const anthropic: AiVendor = {
  id: 'anthropic',
  displayName: 'Anthropic',
  keySlot: 'ai.anthropic',
  models: [
    'claude-haiku-4-5-20251001',
    'claude-sonnet-5',
    'claude-opus-5',
    'claude-fable-5',
  ],

  ask: async (key, model, request) => {
    const result = await postJson(
      'https://api.anthropic.com/v1/messages',
      {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      {
        model,
        max_tokens: request.maxTokens,
        system: request.system,
        messages: [
          {
            role: 'user',
            content: request.picture
              ? [
                  {
                    type: 'image',
                    source: {
                      type: 'base64',
                      media_type: request.picture.mime,
                      data: request.picture.base64,
                    },
                  },
                  { type: 'text', text: request.user },
                ]
              : request.user,
          },
        ],
      },
    );

    return result.ok ? textAt(result.value, ['content', 0, 'text']) : result;
  },
};
