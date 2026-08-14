export const NAVIGATION_BAR_INSET = 32;

export const hasNavigationBar = (inset: number): boolean =>
  inset >= NAVIGATION_BAR_INSET;

export const bottomPadding = (inset: number, air: number): number =>
  hasNavigationBar(inset) ? inset : inset + air;
