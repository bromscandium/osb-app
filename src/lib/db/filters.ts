import { and, between, gte, inArray, like, lte, or, sql } from 'drizzle-orm';
import type { Column, SQL } from 'drizzle-orm';

export const oneOf = <T extends string>(
  column: Column,
  values: readonly T[],
): SQL | undefined =>
  values.length > 0 ? inArray(column, [...values]) : undefined;

export const words = (query: string): string[] =>
  query
    .toLocaleLowerCase()
    .normalize('NFKD')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

export const contains = (
  columns: readonly Column[],
  word: string,
): SQL | undefined =>
  columns.length > 0
    ? or(...columns.map((column) => like(sql`lower(${column})`, `%${word}%`)))
    : undefined;

export const search = (columns: readonly Column[], query: string): SQL[] =>
  words(query)
    .map((word) => contains(columns, word))
    .filter((condition): condition is SQL => condition !== undefined);

export const withinRange = (
  column: Column,
  from: string | null,
  to: string | null,
): SQL | undefined => {
  if (from && to) return between(column, from, to);
  if (from) return gte(column, from);
  if (to) return lte(column, to);

  return undefined;
};

export const magnitudeBetween = (
  column: Column,
  min: number | null,
  max: number | null,
): SQL[] => {
  const size = sql`abs(${column})`;
  const conditions: SQL[] = [];

  if (min !== null) conditions.push(gte(size, min));
  if (max !== null) conditions.push(lte(size, max));

  return conditions;
};

export const every = (
  conditions: readonly (SQL | undefined)[],
): SQL | undefined => {
  const present = conditions.filter(
    (condition): condition is SQL => condition !== undefined,
  );

  return present.length > 0 ? and(...present) : undefined;
};
