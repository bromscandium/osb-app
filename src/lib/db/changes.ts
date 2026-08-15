export type TableListener = (table: string) => void;

const listeners = new Set<TableListener>();

export const announceChange = (table: string): void => {
  for (const listener of [...listeners]) listener(table);
};

export const onTableChange = (listener: TableListener): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
