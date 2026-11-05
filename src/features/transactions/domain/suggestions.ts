export interface PastTransaction {
  id: string;
  type: string;
  itemsLine: string | null;
  note: string | null;
  amount: number;
  currency: string;
  accountId: string | null;
  categoryId: string | null;
  occurredAt: string;
}

export interface Suggestion {
  id: string;
  name: string;
  type: string;
  negative: boolean;
  note: string | null;
  amount: number;
  currency: string;
  accountId: string | null;
  categoryId: string | null;
  seen: number;
  lastAt: string;
}

const SHORTEST = 2;

const fold = (text: string): string => text.trim().toLocaleLowerCase();

const commonest = <T>(values: readonly T[]): T | null => {
  const counted = new Map<T, number>();

  for (const value of values) {
    counted.set(value, (counted.get(value) ?? 0) + 1);
  }

  let best: T | null = null;
  let most = 0;

  for (const [value, count] of counted) {
    if (count > most) {
      best = value;
      most = count;
    }
  }

  return best;
};

export const suggestionsFor = (
  typed: string,
  rows: readonly PastTransaction[],
): Suggestion[] => {
  const wanted = fold(typed);

  if (wanted.length < SHORTEST) return [];

  const groups = new Map<string, PastTransaction[]>();

  for (const row of rows) {
    const name = row.itemsLine?.trim();

    if (!name || !fold(name).includes(wanted)) continue;

    const held = groups.get(name) ?? [];
    held.push(row);
    groups.set(name, held);
  }

  return [...groups]
    .map(([name, held]) => {
      const newest = held.reduce((latest, row) =>
        row.occurredAt > latest.occurredAt ? row : latest,
      );

      return {
        id: newest.id,
        name,
        type: newest.type,
        negative: newest.amount < 0,
        note: newest.note,
        amount: Math.abs(newest.amount),
        currency: newest.currency,
        accountId: commonest(held.map((row) => row.accountId)),
        categoryId: commonest(held.map((row) => row.categoryId)),
        seen: held.length,
        lastAt: newest.occurredAt,
      };
    })
    .sort((a, b) => {
      const byStart =
        Number(fold(b.name).startsWith(wanted)) -
        Number(fold(a.name).startsWith(wanted));

      if (byStart !== 0) return byStart;
      if (b.seen !== a.seen) return b.seen - a.seen;

      return b.lastAt.localeCompare(a.lastAt);
    });
};
