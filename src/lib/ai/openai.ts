import { postJson, textAt } from './call';
import type { AiVendor } from './types';
import { openaiTurns } from './openai-turns';

export const openai: AiVendor = {
  id: 'openai',
  displayName: 'OpenAI',
  keySlot: 'ai.openai',
  models: ['gpt-6-luna', 'gpt-6.1-terra', 'gpt-6-sol', 'gpt-5.6-luna'],
  fallback: 'gpt-5.6-luna',
  converse: openaiTurns,

  ask: async (key, model, request) => {
    const result = await postJson(
      'https://api.openai.com/v1/chat/completions',
      { Authorization: `Bearer ${key}` },
      {
        model,
        max_completion_tokens: request.maxTokens,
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
