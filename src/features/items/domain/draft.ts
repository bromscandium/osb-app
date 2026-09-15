export interface ItemDraft {
  id: string | null;
  name: string;
  amount: string;
  defaultCategoryId: string | null;
  archived: boolean;
  usage: number;
}

export const emptyItemDraft = (): ItemDraft => ({
  id: null,
  name: '',
  amount: '',
  defaultCategoryId: null,
  archived: false,
  usage: 0,
});

export const NO_CATEGORY = '__none__';
