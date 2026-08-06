export interface PayeeDraft {
  id: string | null;
  name: string;
  defaultCategoryId: string | null;
  archived: boolean;
  usage: number;
}

export const emptyPayeeDraft = (): PayeeDraft => ({
  id: null,
  name: '',
  defaultCategoryId: null,
  archived: false,
  usage: 0,
});

export const NO_CATEGORY = '__none__';
