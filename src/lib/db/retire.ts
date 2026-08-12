export const canDelete = (usage: number): boolean => usage === 0;

export type Retirement = 'delete' | 'archive';

export const retirementFor = (usage: number): Retirement =>
  canDelete(usage) ? 'delete' : 'archive';
