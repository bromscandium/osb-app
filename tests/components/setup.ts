jest.mock('expo-sqlite', () => {
  const statement = {
    executeSync: () => ({ getAllSync: () => [], getFirstSync: () => null }),
    finalizeSync: () => undefined,
  };

  const database = {
    prepareSync: () => statement,
    execSync: () => undefined,
    runSync: () => ({ changes: 0, lastInsertRowId: 0 }),
    getAllSync: () => [],
    getFirstSync: () => null,
    withTransactionSync: (work: () => void) => work(),
    closeSync: () => undefined,
    addDatabaseChangeListener: () => ({ remove: () => undefined }),
  };

  return {
    openDatabaseSync: () => database,
    addDatabaseChangeListener: () => ({ remove: () => undefined }),
    SQLiteProvider: null,
    deleteDatabaseSync: () => undefined,
  };
});

jest.mock('expo-secure-store', () => ({
  getItemAsync: () => Promise.resolve(null),
  setItemAsync: () => Promise.resolve(),
  deleteItemAsync: () => Promise.resolve(),
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'en', languageTag: 'en-GB' }],
  getCalendars: () => [{ timeZone: 'UTC' }],
}));

jest.mock('react-native-keyboard-controller', () =>
  jest.requireActual<object>('react-native-keyboard-controller/jest'),
);
