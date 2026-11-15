import { dig, postJson } from './call';
import { failed, succeeded, type ProviderResult } from '@/lib/providers/types';
import type { AiCall, AiStep, AiTurn, AiTurnsRequest } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const messagesOf = (turn: AiTurn): unknown[] => {
  if (turn.role === 'user') return [{ role: 'user', content: turn.text }];
  if (turn.role === 'model') return [turn.raw];

  return turn.results.map(({ call, text }) => ({
    role: 'tool',
    tool_call_id: call.id ?? call.name,
    content: text,
  }));
};

const argsOf = (raw: unknown): Record<string, unknown> => {
  if (typeof raw !== 'string') return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const callOf = (entry: unknown): AiCall | null => {
  const fn = isRecord(entry) ? entry.function : undefined;
  if (!isRecord(fn) || typeof fn.name !== 'string') return null;

  return {
    id: isRecord(entry) && typeof entry.id === 'string' ? entry.id : null,
    name: fn.name,
    args: argsOf(fn.arguments),
  };
};

export const openaiStepOf = (payload: unknown): ProviderResult<AiStep> => {
  const message = dig(payload, ['choices', 0, 'message']);
  const listed =
    isRecord(message) && Array.isArray(message.tool_calls)
      ? message.tool_calls
      : [];
  const calls = listed
    .map(callOf)
    .filter((call): call is AiCall => call !== null);

  if (calls.length > 0)
    return succeeded({ kind: 'calls', calls, raw: message });

  const text =
    isRecord(message) && typeof message.content === 'string'
      ? message.content.trim()
      : '';
  if (text) return succeeded({ kind: 'text', text });

  const reason = dig(payload, ['choices', 0, 'finish_reason']);

  return failed('malformed', typeof reason === 'string' ? reason : undefined);
};

export const openaiTurns = async (
  key: string,
  model: string,
  request: AiTurnsRequest,
): Promise<ProviderResult<AiStep>> => {
  const result = await postJson(
    'https://api.openai.com/v1/chat/completions',
    { Authorization: `Bearer ${key}` },
    {
      model,
      max_completion_tokens: request.maxTokens,
      messages: [
        { role: 'system', content: request.system },
        ...request.turns.flatMap(messagesOf),
      ],
      tools: request.tools.map((tool) => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.purpose,
          parameters: tool.parameters,
        },
      })),
    },
  );

  return result.ok ? openaiStepOf(result.value) : result;
};
