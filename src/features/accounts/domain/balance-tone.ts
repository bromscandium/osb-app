export type BalanceTone = 'income' | 'expense' | 'muted';

export const balanceTone = (balance: number): BalanceTone => {
  if (balance > 0) return 'income';
  if (balance < 0) return 'expense';

  return 'muted';
};
