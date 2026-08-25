export interface FilledCheck {
  amount: string;
  payeeName: string;
  note: string;
  categoryId: string | null;
  counterAccountId: string | null;
}

const typed = (value: string): boolean => value.trim().length > 0;

export const isFilled = (form: FilledCheck): boolean =>
  typed(form.amount) ||
  typed(form.payeeName) ||
  typed(form.note) ||
  form.categoryId !== null ||
  form.counterAccountId !== null;
