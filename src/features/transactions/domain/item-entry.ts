import { itemsIn, typingIn } from './items';

interface ItemEntry {
  held: string[];
  typing: string;
  canAdd: boolean;
}

export const itemEntry = (value: string, separate: boolean): ItemEntry => {
  if (!separate) return { held: [], typing: value, canAdd: false };

  const typing = typingIn(value);

  return { held: itemsIn(value), typing, canAdd: typing.trim().length > 0 };
};
