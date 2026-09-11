export type BackOutcome = 'goHome' | 'leave' | 'pop' | 'openDrawer';

export interface BackState {
  drawerOpen: boolean;
  canGoBack: boolean;
}

export const backOutcome = (state: BackState): BackOutcome => {
  if (state.drawerOpen) return state.canGoBack ? 'goHome' : 'leave';

  return state.canGoBack ? 'pop' : 'openDrawer';
};
