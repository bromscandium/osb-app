type Opener = () => void;

let held: Opener | null = null;

export const holdDrawerOpener = (opener: Opener): (() => void) => {
  held = opener;

  return () => {
    if (held === opener) held = null;
  };
};

export const openTheDrawer = (): boolean => {
  held?.();

  return held !== null;
};
