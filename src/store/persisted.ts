export const oneOf = <T extends string>(
  allowed: readonly T[],
  value: string | null,
  fallback: T,
): T =>
  value !== null && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
