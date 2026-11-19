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

export interface BlankState {
  shown: boolean;
  addLocked: boolean;
}

export const blankState = (
  entry: Pick<ItemEntry, 'held' | 'typing' | 'canAdd'>,
  focused: boolean,
  opened: boolean,
): BlankState => {
  const shown =
    entry.held.length === 0 || entry.typing.length > 0 || focused || opened;

  return { shown, addLocked: !entry.canAdd && shown };
};
