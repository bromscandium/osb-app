const LONGEST = 160;

const at = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null && key in value
    ? (value as Record<string, unknown>)[key]
    : undefined;

/**
 * What the vendor said went wrong, in the words it used. Every one of them
 * puts a sentence in the body — Google even says how many seconds to wait —
 * and reporting only the status code throws that away.
 */
export const reasonIn = (body: string): string | undefined => {
  let held: unknown;

  try {
    held = JSON.parse(body);
  } catch {
    return body.trim().length > 0 ? body.trim().slice(0, LONGEST) : undefined;
  }

  const message =
    at(at(held, 'error'), 'message') ??
    at(held, 'message') ??
    at(at(held, 'error'), 'type');

  return typeof message === 'string' && message.trim().length > 0
    ? message.trim().split('\n')[0]?.slice(0, LONGEST)
    : undefined;
};
