import type { EntryReply } from './entry';

export interface LastTransaction {
  accountId: string | null;
  categoryId: string | null;
}

export interface GapFilling {
  account: boolean;
  category: boolean;
}

export const fillGaps = (
  draft: EntryReply,
  last: LastTransaction | null,
  wanted: GapFilling,
): EntryReply => {
  if (!last || draft.type === 'transfer') return draft;

  return {
    ...draft,
    accountId: draft.accountId ?? (wanted.account ? last.accountId : null),
    categoryId:
      draft.categoryId ??
      (wanted.category && draft.parts.length === 0 ? last.categoryId : null),
  };
};
