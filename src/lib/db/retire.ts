/**
 * Whether a thing may be deleted outright or must only be hidden. Anything
 * referenced by a transaction is part of the record: deleting it rewrites
 * history, so it is archived instead. A tag was deleted regardless, which
 * silently dropped its links while an identical payee was archived.
 */
export const canDelete = (usage: number): boolean => usage === 0;

export type Retirement = 'delete' | 'archive';

export const retirementFor = (usage: number): Retirement =>
  canDelete(usage) ? 'delete' : 'archive';
