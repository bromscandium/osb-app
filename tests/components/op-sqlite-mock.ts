const rows: unknown[] = [];

const statement = {
  rows,
  rowsAffected: 0,
  insertId: undefined,
};

export const open = () => ({
  execute: () => Promise.resolve(statement),
  executeSync: () => statement,
  executeRaw: () => Promise.resolve([]),
  transaction: (run: (tx: unknown) => unknown) => Promise.resolve(run({})),
  updateHook: () => undefined,
  commitHook: () => undefined,
  rollbackHook: () => undefined,
  prepareStatement: () => ({ execute: () => Promise.resolve(statement) }),
  close: () => undefined,
  delete: () => undefined,
});

export const openSync = open;
export const openRemote = open;
export const openAsync = () => Promise.resolve(open());

export const ANDROID_DATABASE_PATH = '/data/data/test/databases';
export const ANDROID_FILES_PATH = '/data/data/test/files';
export const ANDROID_EXTERNAL_FILES_PATH = '/data/data/test/external';
export const IOS_DOCUMENT_PATH = '/tmp/documents';
export const IOS_LIBRARY_PATH = '/tmp/library';
