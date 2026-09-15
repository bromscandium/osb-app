import { postJson, textAt } from './call';
import type { AiVendor } from './types';

export const openai: AiVendor = {
  id: 'openai',
  displayName: 'OpenAI',
  keySlot: 'ai.openai',
  models: ['gpt-5.2-mini', 'gpt-5.2-chat-latest', 'gpt-5.2-nano'],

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
