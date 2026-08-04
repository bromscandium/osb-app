/**
 * A fixed set for accounts, categories and tags. Deliberately independent of
 * the accent: these are labels the user assigns to their own things, and they
 * should not all shift when the theme accent changes.
 */
export const ENTITY_COLORS = [
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#EAB308',
  '#84CC16',
  '#22C55E',
  '#10B981',
  '#14B8A6',
  '#06B6D4',
  '#0EA5E9',
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#A855F7',
  '#EC4899',
  '#F43F5E',
  '#78716C',
  '#64748B',
] as const;

export type EntityColor = (typeof ENTITY_COLORS)[number];

export const isEntityColor = (value: string | null): value is EntityColor =>
  value !== null && (ENTITY_COLORS as readonly string[]).includes(value);

/** Stable pick, so an entity without a chosen colour still looks deliberate. */
export const colorForName = (name: string): EntityColor => {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }

  return ENTITY_COLORS[hash % ENTITY_COLORS.length] ?? ENTITY_COLORS[0];
};
