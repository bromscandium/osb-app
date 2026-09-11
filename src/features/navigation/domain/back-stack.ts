export type BackPress = () => boolean;

const held: BackPress[] = [];

export const pushBack = (press: BackPress): (() => void) => {
  held.push(press);

  return () => {
    const at = held.lastIndexOf(press);

    if (at >= 0) held.splice(at, 1);
  };
};

export const pressBack = (): boolean => {
  for (let at = held.length - 1; at >= 0; at -= 1) {
    if (held[at]?.()) return true;
  }

  return false;
};

export const backDepth = (): number => held.length;
