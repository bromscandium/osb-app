import { failed, succeeded, type ProviderResult } from '@/lib/providers/types';
import { reasonIn } from './reason';

export const failureFor = (
  status: number,
  reason?: string,
): ProviderResult<never> => {
  if (status === 401 || status === 403) return failed('credentials', reason);
  if (status === 429) return failed('rateLimited', reason);
  if (status === 404 || status === 400) return failed('unsupported', reason);
  if (status >= 500) return failed('unavailable', reason);

  return failed('network', reason ?? String(status));
};

export const postJson = async (
  url: string,
  headers: Readonly<Record<string, string>>,
  body: unknown,
): Promise<ProviderResult<unknown>> => {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return failed(
      'network',
      error instanceof Error ? error.message : undefined,
    );
  }

  if (!response.ok) {
    return failureFor(response.status, reasonIn(await response.text()));
  }

  try {
    return succeeded(await response.json());
  } catch {
    return failed('malformed');
  }
};

const at = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null && key in value
    ? (value as Record<string, unknown>)[key]
    : undefined;

export const dig = (
  value: unknown,
  path: readonly (string | number)[],
): unknown =>
  path.reduce<unknown>(
    (held, step) =>
      typeof step === 'number'
        ? Array.isArray(held)
          ? held[step]
          : undefined
        : at(held, step),
    value,
  );

export const textAt = (
  value: unknown,
  path: readonly (string | number)[],
): ProviderResult<string> => {
  const found = dig(value, path);

  return typeof found === 'string' && found.trim().length > 0
    ? succeeded(found)
    : failed('malformed');
};

export const firstTextIn = (
  value: unknown,
  path: readonly (string | number)[],
  key = 'text',
): ProviderResult<string> => {
  const parts = dig(value, path);

  if (!Array.isArray(parts)) return failed('malformed');

  for (const part of parts) {
    const found = at(part, key);

    if (typeof found === 'string' && found.trim().length > 0) {
      return succeeded(found);
    }
  }

  return failed('malformed');
};
