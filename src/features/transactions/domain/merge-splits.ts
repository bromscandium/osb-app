export interface SplitRow {
  id: string;
  amount: number;
  splitGroupId?: string | null;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  accountName?: string | null;
  payeeName?: string | null;
  note?: string | null;
}

export interface MergedRow<Row extends SplitRow> {
  row: Row;
  parts: number;
  categories: string[];
  accounts: string[];
}

const merged = <Row extends SplitRow>(rows: readonly Row[]): Row => {
  const first = rows[0] as Row;
  const amount = rows.reduce((held, row) => held + row.amount, 0);

  const oneCategory = rows.every(
    (row) => row.categoryName === first.categoryName,
  );
  const oneAccount = rows.every((row) => row.accountName === first.accountName);

  return {
    ...first,
    amount,
    categoryName: oneCategory ? first.categoryName : null,
    categoryIcon: oneCategory ? first.categoryIcon : null,
    categoryColor: oneCategory ? first.categoryColor : null,
    accountName: oneAccount ? first.accountName : null,
  };
};

export const mergeSplits = <Row extends SplitRow>(
  rows: readonly Row[],
): MergedRow<Row>[] => {
  const held = new Map<string, Row[]>();
  const order: string[] = [];

  for (const row of rows) {
    const key = row.splitGroupId ?? `one:${row.id}`;

    if (!held.has(key)) {
      held.set(key, []);
      order.push(key);
    }

    held.get(key)?.push(row);
  }

  return order.map((key) => {
    const group = held.get(key) ?? [];
    const named = (of: (row: Row) => string | null | undefined) => [
      ...new Set(group.map(of).filter((name): name is string => Boolean(name))),
    ];

    return group.length > 1
      ? {
          row: merged(group),
          parts: group.length,
          categories: named((row) => row.categoryName),
          accounts: named((row) => row.accountName),
        }
      : { row: group[0] as Row, parts: 1, categories: [], accounts: [] };
  });
};
