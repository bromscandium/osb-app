export const createMMKV = () => {
  const values = new Map<string, string>();

  return {
    getString: (key: string) => values.get(key),
    set: (key: string, value: string) => {
      values.set(key, value);
    },
    clearAll: () => values.clear(),
  };
};

export type MMKV = ReturnType<typeof createMMKV>;
