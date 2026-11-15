import { and, between, gte, inArray, lte, or, sql } from 'drizzle-orm';
import type { Column, SQL, SQLWrapper } from 'drizzle-orm';

export const oneOf = <T extends string>(
  column: Column,
  values: readonly T[],
): SQL | undefined =>
  values.length > 0 ? inArray(column, [...values]) : undefined;

// Stryker disable next-line Regex: empty pieces from a single-space split are dropped by the filter below, so \s and \s+ give the same words
const GAP = /\s+/;

export const words = (query: string): string[] =>
  query.toLocaleLowerCase().normalize('NFC').split(GAP).filter(Boolean);

const caseFolds = (word: string): [string, string][] =>
  [...new Set(word)]
    .map((letter): [string, string] => [letter.toLocaleUpperCase(), letter])
    .filter(
      ([upper, lower]) =>
        // Stryker disable next-line EqualityOperator: code point 127 is DEL, which has no case, so > and >= agree
        upper !== lower && [...upper].length === 1 && upper.charCodeAt(0) > 127,
    );

export const foldedLike = (column: SQLWrapper, word: string): SQL => {
  const folded = caseFolds(word).reduce<SQL>(
    (text, [upper, lower]) => sql`replace(${text}, ${upper}, ${lower})`,
    sql`lower(${column})`,
  );

  return sql`${folded} like ${`%${word}%`}`;
};

export const contains = (
  columns: readonly Column[],
  word: string,
): SQL | undefined => or(...columns.map((column) => foldedLike(column, word)));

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

export const amountBetween = (
  column: Column,
  min: number | null,
  max: number | null,
): SQL[] => {
  const conditions: SQL[] = [];

  if (min !== null) conditions.push(gte(column, min));
  if (max !== null) conditions.push(lte(column, max));

  return conditions;
};

export const every = (
  conditions: readonly (SQL | undefined)[],
): SQL | undefined => and(...conditions);
