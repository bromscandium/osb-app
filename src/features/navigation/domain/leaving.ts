export type BackOutcome = 'goHome' | 'leave' | 'pop' | 'openDrawer';

export interface BackState {
  drawerOpen: boolean;
  canPop: boolean;
}

export const backOutcome = (state: BackState): BackOutcome => {
  if (state.drawerOpen) return state.canPop ? 'goHome' : 'leave';

  return state.canPop ? 'pop' : 'openDrawer';
};
