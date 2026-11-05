import type { Micros } from '@/lib/money';
import { outflow } from './window';

const NEAR_LIMIT = 0.9;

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
  if (state.limit <= 0)
    return outflow(Number(state.spent)) === 0 ? 'none' : 'over';

  const share = outflow(Number(state.spent)) / state.limit;

  if (share >= 1) return 'over';

  return share >= NEAR_LIMIT ? 'near' : 'none';
};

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
      share: outflow(Number(state.spent)) / state.limit,
    }));

export const stagesOf = (
  states: readonly BudgetState[],
): Record<string, BudgetStage> =>
  Object.fromEntries(states.map((state) => [state.id, stageOf(state)]));
