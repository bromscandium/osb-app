export type TableListener = (table: string) => void;

const listeners = new Set<TableListener>();
const pending = new Set<string>();

let scheduled = false;
let held = 0;

const flush = (): void => {
  scheduled = false;

  const tables = [...pending];
  pending.clear();

  const heard = [...listeners];

  for (const table of tables) {
    for (const listener of heard) listener(table);
  }
};

const raise = (): void => {
  if (scheduled || held > 0 || pending.size === 0) return;

  scheduled = true;
  void Promise.resolve().then(flush);
};

export const announceChange = (table: string): void => {
  pending.add(table);
  raise();
};

export const asOneChange = async <T>(work: () => Promise<T>): Promise<T> => {
  held += 1;

  try {
    return await work();
  } finally {
    held -= 1;
    raise();
  }
};

export const onTableChange = (listener: TableListener): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
