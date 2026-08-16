export const reasonFor = (error: unknown): string | null => {
  const seen = new Set<unknown>();
  let deepest: string | null = null;
  let current: unknown = error;

  while (current instanceof Error && !seen.has(current)) {
    seen.add(current);

    const line = current.message.trim();
    if (line) deepest = line;

    current = current.cause;
  }

  if (!deepest && typeof error === 'string') return error.trim() || null;

  return deepest;
};
