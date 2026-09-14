const SEPARATOR = ', ';

const pieces = (value: string): string[] => value.split(',');

export const itemsIn = (value: string): string[] =>
  pieces(value)
    .slice(0, -1)
    .map((one) => one.trim())
    .filter((one) => one.length > 0);

export const typingIn = (value: string): string =>
  (pieces(value).at(-1) ?? '').trimStart();

export const asItems = (items: readonly string[], typing: string): string => {
  const kept = items.filter((one) => one.trim().length > 0);

  return [...kept, typing].join(SEPARATOR);
};

export const itemAdded = (value: string): string =>
  asItems([...itemsIn(value), typingIn(value)], '');

export const itemDropped = (value: string, at: number): string =>
  asItems(
    itemsIn(value).filter((_, index) => index !== at),
    typingIn(value),
  );
