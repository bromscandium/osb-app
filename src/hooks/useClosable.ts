import { useState } from 'react';

export interface Closable<T> {
  value: T | null;
  shown: T | null;
  visible: boolean;
  open: (value: T) => void;
  close: () => void;
}

export const useClosable = <T>(): Closable<T> => {
  const [value, setValue] = useState<T | null>(null);
  const [shown, setShown] = useState<T | null>(null);

  if (value !== null && value !== shown) setShown(value);

  return {
    value,
    shown,
    visible: value !== null,
    open: setValue,
    close: () => setValue(null),
  };
};
