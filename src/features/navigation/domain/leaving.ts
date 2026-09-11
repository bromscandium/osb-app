export type BackOutcome = 'pop' | 'goHome' | 'leave';

export interface BackState {
  canPop: boolean;
  atHome: boolean;
}

export const backOutcome = (state: BackState): BackOutcome => {
  if (state.canPop) return 'pop';

  return state.atHome ? 'leave' : 'goHome';
};
