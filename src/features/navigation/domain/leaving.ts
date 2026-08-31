export const CONFIRM_WINDOW_MS = 3_000;

export type BackOutcome = 'closeDrawer' | 'goHome' | 'warn' | 'leave';

export interface BackState {
  drawerOpen: boolean;
  atHome: boolean;
  warnedAt: number | null;
  now: number;
}

export const backOutcome = (state: BackState): BackOutcome => {
  if (state.drawerOpen) return 'closeDrawer';
  if (!state.atHome) return 'goHome';

  if (
    state.warnedAt !== null &&
    state.now - state.warnedAt <= CONFIRM_WINDOW_MS
  ) {
    return 'leave';
  }

  return 'warn';
};
