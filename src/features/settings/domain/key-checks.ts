export const keyVerdicts = ['valid', 'invalid', 'unknown'] as const;
export type KeyVerdict = (typeof keyVerdicts)[number];

const TIMEOUT_MS = 10_000;

const ask = async (url: string, headers: Record<string, string> = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, { headers, signal: controller.signal });

    if (response.ok) return 'valid' as const;
    if ([400, 401, 403].includes(response.status)) return 'invalid' as const;

    return 'unknown' as const;
  } catch {
    return 'unknown' as const;
  } finally {
    clearTimeout(timer);
  }
};

const CHECKS: Record<string, (key: string) => Promise<KeyVerdict>> = {
  'banking.monobank': (key) =>
    ask('https://api.monobank.ua/personal/client-info', { 'X-Token': key }),

  'ai.gemini': (key) =>
    ask(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
    ),

  'ai.openai': (key) =>
    ask('https://api.openai.com/v1/models', {
      Authorization: `Bearer ${key}`,
    }),

  'ai.anthropic': (key) =>
    ask('https://api.anthropic.com/v1/models', {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    }),

  'ai.openrouter': (key) =>
    ask('https://openrouter.ai/api/v1/key', {
      Authorization: `Bearer ${key}`,
    }),

  'rates.fiat': (key) =>
    ask(
      `https://v6.exchangerate-api.com/v6/${encodeURIComponent(key)}/latest/EUR`,
    ),

  'rates.crypto': (key) =>
    ask('https://api.coingecko.com/api/v3/ping', {
      'x-cg-demo-api-key': key,
    }),

  'rates.metalsApiKey': (key) =>
    ask(
      `https://metals-api.com/api/latest?access_key=${encodeURIComponent(key)}&base=EUR&symbols=XAU`,
    ),
};

export const canCheck = (id: string): boolean => id in CHECKS;

export const checkKey = async (
  id: string,
  key: string,
): Promise<KeyVerdict> => {
  const check = CHECKS[id];
  if (!check || key.trim().length === 0) return 'unknown';

  return check(key.trim());
};
