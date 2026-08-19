import type { Scalar } from '@op-engineering/op-sqlite';

const EMPTY_ROWS: Record<string, Scalar>[] = [];
const EMPTY_RAW: Scalar[][] = [];

const result = () => ({
  insertId: undefined,
  rowsAffected: 0,
  rows: EMPTY_ROWS,
  columnNames: [] as string[],
});

const handle = () => ({
  execute: () => Promise.resolve(result()),
  executeSync: () => result(),
  executeAsync: () => Promise.resolve(result()),
  executeRaw: () => Promise.resolve(EMPTY_RAW),
  executeRawSync: () => EMPTY_RAW,
  executeRawAsync: () => Promise.resolve(EMPTY_RAW),
  executeBatch: () => Promise.resolve({ rowsAffected: 0 }),
  transaction: (run: (tx: unknown) => unknown) => Promise.resolve(run({})),
  updateHook: () => undefined,
  commitHook: () => undefined,
  rollbackHook: () => undefined,
  prepareStatement: () => ({
    bind: () => undefined,
    execute: () => Promise.resolve(result()),
  }),
  close: () => undefined,
  delete: () => undefined,
  attach: () => undefined,
  detach: () => undefined,
  getDbPath: () => '/tmp/osb-test.db',
});

export const open = handle;
export const openSync = handle;
export const openRemote = handle;
export const openAsync = () => Promise.resolve(handle());

export const ANDROID_DATABASE_PATH = '/data/data/test/databases';
export const ANDROID_FILES_PATH = '/data/data/test/files';
export const ANDROID_EXTERNAL_FILES_PATH = '/data/data/test/external';
export const IOS_DOCUMENT_PATH = '/tmp/documents';
export const IOS_LIBRARY_PATH = '/tmp/library';
