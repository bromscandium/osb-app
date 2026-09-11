export type BackOutcome = 'openDrawer' | 'leave';

export interface BackState {
  drawerOpen: boolean;
}

export const backOutcome = (state: BackState): BackOutcome =>
  state.drawerOpen ? 'leave' : 'openDrawer';
