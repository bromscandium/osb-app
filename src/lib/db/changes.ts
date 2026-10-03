export type TableListener = (tables: ReadonlySet<string>) => void;

const listeners = new Set<TableListener>();
const pending = new Set<string>();

let scheduled = false;
let held = 0;

const flush = (): void => {
  scheduled = false;

  const tables: ReadonlySet<string> = new Set(pending);
  pending.clear();

  for (const listener of [...listeners]) listener(tables);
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
