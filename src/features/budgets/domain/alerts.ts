import type { Micros } from '@/lib/money';

export const NEAR_LIMIT = 0.9;

export interface BudgetState {
  id: string;
  name: string;
  limit: number;
  spent: Micros;
}

export const budgetStages = ['none', 'near', 'over'] as const;
export type BudgetStage = (typeof budgetStages)[number];

export interface BudgetAlert {
  id: string;
  name: string;
  stage: Exclude<BudgetStage, 'none'>;
  share: number;
}

export const stageOf = (state: BudgetState): BudgetStage => {
  if (state.limit <= 0) return 'none';

  const share = Math.abs(Number(state.spent)) / state.limit;

  if (share >= 1) return 'over';

  return share >= NEAR_LIMIT ? 'near' : 'none';
};

/**
 * Only what has just changed is worth saying. A budget that was already over
 * yesterday should not announce itself on every transaction, and one that fell
 * back under should be allowed to cross again later.
 */
export const freshAlerts = (
  states: readonly BudgetState[],
  seen: Readonly<Record<string, BudgetStage>>,
): BudgetAlert[] =>
  states
    .map((state) => ({ state, stage: stageOf(state) }))
    .filter(({ state, stage }) => stage !== 'none' && seen[state.id] !== stage)
    .map(({ state, stage }) => ({
      id: state.id,
      name: state.name,
      stage: stage as Exclude<BudgetStage, 'none'>,
      share: Math.abs(Number(state.spent)) / state.limit,
    }));

export const stagesOf = (
  states: readonly BudgetState[],
): Record<string, BudgetStage> =>
  Object.fromEntries(states.map((state) => [state.id, stageOf(state)]));
