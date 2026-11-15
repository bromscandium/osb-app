import { dig, postJson } from './call';
import { failed, succeeded, type ProviderResult } from '@/lib/providers/types';
import type { AiCall, AiStep, AiTool, AiTurn, AiTurnsRequest } from './types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const contentOf = (turn: AiTurn): unknown => {
  if (turn.role === 'user')
    return { role: 'user', parts: [{ text: turn.text }] };
  if (turn.role === 'model') return turn.raw;

  return {
    role: 'user',
    parts: turn.results.map(({ call, text }) => ({
      functionResponse: {
        name: call.name,
        ...(call.id ? { id: call.id } : {}),
        response: { result: text },
      },
    })),
  };
};

const declarations = (tools: readonly AiTool[], parameters: unknown) => [
  {
    functionDeclarations: tools.map((tool) => ({
      name: tool.name,
      description: tool.purpose,
      parameters,
    })),
  },
];

const callOf = (part: unknown): AiCall | null => {
  const call = isRecord(part) ? part.functionCall : undefined;
  if (!isRecord(call) || typeof call.name !== 'string') return null;

  return {
    id: typeof call.id === 'string' ? call.id : null,
    name: call.name,
    args: isRecord(call.args) ? call.args : {},
  };
};

const textOf = (parts: readonly unknown[]): string | null => {
  const texts = parts
    .filter((part) => isRecord(part) && part.thought !== true)
    .map((part) =>
      isRecord(part) && typeof part.text === 'string' ? part.text : '',
    )
    .join('')
    .trim();

  return texts.length > 0 ? texts : null;
};

export const stepOf = (payload: unknown): ProviderResult<AiStep> => {
  const content = dig(payload, ['candidates', 0, 'content']);
  const parts =
    isRecord(content) && Array.isArray(content.parts) ? content.parts : [];
  const calls = parts
    .map(callOf)
    .filter((call): call is AiCall => call !== null);

  if (calls.length > 0)
    return succeeded({ kind: 'calls', calls, raw: content });

  const text = textOf(parts);
  if (text) return succeeded({ kind: 'text', text });

  const reason = dig(payload, ['candidates', 0, 'finishReason']);

  return failed('malformed', typeof reason === 'string' ? reason : undefined);
};

export const geminiTurns = async (
  url: string,
  key: string,
  request: AiTurnsRequest,
  parameters: unknown,
): Promise<ProviderResult<AiStep>> => {
  const result = await postJson(
    url,
    { 'x-goog-api-key': key },
    {
      systemInstruction: { parts: [{ text: request.system }] },
      contents: request.turns.map(contentOf),
      generationConfig: { maxOutputTokens: request.maxTokens },
      tools: declarations(request.tools, parameters),
    },
  );

  return result.ok ? stepOf(result.value) : result;
};
