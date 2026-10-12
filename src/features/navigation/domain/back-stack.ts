export type BackPress = () => boolean;

export type BackGuard = () => boolean;

interface Entry {
  press: BackPress;
  guards: BackGuard | null;
}

const held: Entry[] = [];

const bases: BackPress[] = [];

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
  bases.push(press);

  return () => {
    const at = bases.lastIndexOf(press);

    if (at >= 0) bases.splice(at, 1);
  };
};

export const pressBack = (): boolean => {
  for (let at = held.length - 1; at >= 0; at -= 1) {
    if (held[at]?.press()) return true;
  }

  return bases.at(-1)?.() ?? false;
};

export const backGuarded = (): boolean =>
  held.some((entry) => entry.guards?.() === true);

export const backDepth = (): number => held.length;
