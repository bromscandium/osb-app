export type BackPress = () => boolean;

export type BackGuard = () => boolean;

interface Entry {
  press: BackPress;
  guards: BackGuard | null;
}

const held: Entry[] = [];

let base: BackPress | null = null;

let changed: (() => void) | null = null;

export const onBackStackChange = (listener: () => void): (() => void) => {
  changed = listener;

  return () => {
    if (changed === listener) changed = null;
  };
};

export const pushBack = (
  press: BackPress,
  guards: BackGuard | null = null,
): (() => void) => {
  const entry: Entry = { press, guards };

  held.push(entry);
  changed?.();

  return () => {
    const at = held.lastIndexOf(entry);

    if (at >= 0) held.splice(at, 1);
    changed?.();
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
