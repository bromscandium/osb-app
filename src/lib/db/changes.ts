export type TableListener = (table: string) => void;

const listeners = new Set<TableListener>();
const pending = new Set<string>();

let scheduled = false;

const flush = (): void => {
  scheduled = false;

  const tables = [...pending];
  pending.clear();

  const heard = [...listeners];

  for (const table of tables) {
    for (const listener of heard) listener(table);
  }
};

export const announceChange = (table: string): void => {
  pending.add(table);

  if (scheduled) return;

  scheduled = true;
  void Promise.resolve().then(flush);
};

export const onTableChange = (listener: TableListener): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
