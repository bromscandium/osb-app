const SEPARATOR = ', ';

const pieces = (value: string): string[] => value.split(',');

export const safeName = (value: string): string =>
  value.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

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

export const allItemsIn = (value: string): string[] =>
  pieces(value)
    .map((one) => one.trim())
    .filter((one) => one.length > 0);

export const itemChanged = (
  value: string,
  at: number,
  text: string,
): string => {
  const held = itemsIn(value);
  const written = text.split(',').map((one) => one.trim());

  return asItems(
    [...held.slice(0, at), ...written, ...held.slice(at + 1)],
    typingIn(value),
  );
};

export const itemDropped = (value: string, at: number): string =>
  asItems(
    itemsIn(value).filter((_, index) => index !== at),
    typingIn(value),
  );

export const tidyItems = (value: string): string =>
  allItemsIn(value).join(SEPARATOR);

export const piecesWritten = (text: string): number =>
  text.split(',').filter((one) => one.trim().length > 0).length;
