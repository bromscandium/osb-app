import { postJson } from './call';
import { failed, succeeded, type ProviderResult } from '@/lib/providers/types';
import type { AiCall, AiStep, AiTurn, AiTurnsRequest } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const messageOf = (turn: AiTurn): unknown => {
  if (turn.role === 'user') return { role: 'user', content: turn.text };
  if (turn.role === 'model') return { role: 'assistant', content: turn.raw };

  return {
    role: 'user',
    content: turn.results.map(({ call, text }) => ({
      type: 'tool_result',
      tool_use_id: call.id ?? call.name,
      content: text,
    })),
  };
};

const callOf = (block: unknown): AiCall | null =>
  isRecord(block) && block.type === 'tool_use' && typeof block.name === 'string'
    ? {
        id: typeof block.id === 'string' ? block.id : null,
        name: block.name,
        args: isRecord(block.input) ? block.input : {},
      }
    : null;

export const anthropicStepOf = (payload: unknown): ProviderResult<AiStep> => {
  const content =
    isRecord(payload) && Array.isArray(payload.content) ? payload.content : [];
  const calls = content
    .map(callOf)
    .filter((call): call is AiCall => call !== null);

  if (calls.length > 0)
    return succeeded({ kind: 'calls', calls, raw: content });

  const text = content
    .map((block) =>
      isRecord(block) && block.type === 'text' && typeof block.text === 'string'
        ? block.text
        : '',
    )
    .join('')
    .trim();
  if (text) return succeeded({ kind: 'text', text });

  const reason = isRecord(payload) ? payload.stop_reason : undefined;

  return failed('malformed', typeof reason === 'string' ? reason : undefined);
};

export const anthropicTurns = async (
  key: string,
  model: string,
  request: AiTurnsRequest,
): Promise<ProviderResult<AiStep>> => {
  const result = await postJson(
    'https://api.anthropic.com/v1/messages',
    { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    {
      model,
      max_tokens: request.maxTokens,
      system: request.system,
      messages: request.turns.map(messageOf),
      tools: request.tools.map((tool) => ({
        name: tool.name,
        description: tool.purpose,
        input_schema: tool.parameters,
      })),
    },
  );

  return result.ok ? anthropicStepOf(result.value) : result;
};
