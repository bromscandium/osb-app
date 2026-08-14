export const toolNames = [
  'searchTransactions',
  'spendingByCategory',
  'spendingByAccount',
  'accountBalances',
] as const;

export type ToolName = (typeof toolNames)[number];

export interface ToolSpec {
  name: ToolName;
  purpose: string;
  params: string;
}

export const TOOLS: readonly ToolSpec[] = [
  {
    name: 'searchTransactions',
    purpose:
      'Find transactions whose payee, note or category contains a word. Returns each one and their total. Add account to look at one account only.',
    params:
      '{"text": "pizza", "from": "2026-01-01", "to": "2026-12-31", "account": "Monobank"}',
  },
  {
    name: 'spendingByCategory',
    purpose:
      'Total spending per category over a period, largest first. Add account to look at one account only.',
    params: '{"from": "2026-08-01", "to": "2026-08-31", "account": "Cash"}',
  },
  {
    name: 'spendingByAccount',
    purpose: 'Total spending per account over a period, largest first.',
    params: '{"from": "2026-08-01", "to": "2026-08-31"}',
  },
  {
    name: 'accountBalances',
    purpose: 'What every account holds right now, in its own currency.',
    params: '{}',
  },
];

export interface ToolCall {
  tool: ToolName;
  text: string | null;
  account: string | null;
  from: string | null;
  to: string | null;
}

export type Reply =
  | { kind: 'answer'; text: string }
  | { kind: 'call'; call: ToolCall }
  | { kind: 'unreadable'; text: string };

const isName = (value: unknown): value is ToolName =>
  typeof value === 'string' && (toolNames as readonly string[]).includes(value);

const asText = (value: unknown): string | null =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;

const asDay = (value: unknown): string | null => {
  const text = asText(value);

  return text && /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : null;
};

const jsonIn = (reply: string): unknown => {
  const start = reply.indexOf('{');
  const end = reply.lastIndexOf('}');

  if (start === -1 || end <= start) return null;

  try {
    return JSON.parse(reply.slice(start, end + 1));
  } catch {
    return null;
  }
};

/**
 * What the model said, read as either a call or a finished answer. A model
 * that wraps its JSON in prose or a fence is still understood; one that asks
 * for a tool nobody has is not, and says so rather than being obeyed.
 */
export const readReply = (reply: string): Reply => {
  const held = jsonIn(reply);

  if (typeof held !== 'object' || held === null) {
    return { kind: 'answer', text: reply.trim() };
  }

  const record = held as Record<string, unknown>;
  const answer = asText(record.answer);

  if (answer) return { kind: 'answer', text: answer };
  if (!('tool' in record)) return { kind: 'answer', text: reply.trim() };

  if (!isName(record.tool)) {
    return { kind: 'unreadable', text: String(record.tool) };
  }

  return {
    kind: 'call',
    call: {
      tool: record.tool,
      text: asText(record.text),
      account: asText(record.account),
      from: asDay(record.from),
      to: asDay(record.to),
    },
  };
};

export const toolRules = (): string =>
  [
    'You may ask for data before answering. To ask, reply with only JSON:',
    '{"tool": "<name>", ...arguments}',
    'When you have enough, reply with only JSON: {"answer": "<your answer>"}',
    'Never write both in one reply. Never invent a figure the tools did not give.',
    '',
    'Tools:',
    ...TOOLS.map((tool) => `${tool.name} ${tool.params} — ${tool.purpose}`),
  ].join('\n');
