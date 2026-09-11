export type BackPress = () => boolean;

export type BackGuard = () => boolean;

interface Entry {
  press: BackPress;
  guards: BackGuard | null;
}

const held: Entry[] = [];

let base: BackPress | null = null;

export const pushBack = (
  press: BackPress,
  guards: BackGuard | null = null,
): (() => void) => {
  const entry: Entry = { press, guards };

  held.push(entry);

  return () => {
    const at = held.lastIndexOf(entry);

    if (at >= 0) held.splice(at, 1);
  };
};

export const holdBase = (press: BackPress): (() => void) => {
  base = press;

  return () => {
    if (base === press) base = null;
  };
};

export const pressBack = (): boolean => {
  for (let at = held.length - 1; at >= 0; at -= 1) {
    if (held[at]?.press()) return true;
  }

  return base?.() ?? false;
};

export const backGuarded = (): boolean =>
  held.some((entry) => entry.guards?.() === true);

export const backDepth = (): number => held.length;
