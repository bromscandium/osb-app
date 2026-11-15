import { categoryLabel } from '@/features/categories/domain/system';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface NamedBudget {
  name?: string | null;
  categoryId: string | null;
  categoryName?: string | null;
}

export const budgetName = (
  budget: NamedBudget,
  translate: (key: TranslationKey) => string,
): string =>
  budget.name?.trim() ||
  (budget.categoryId === null
    ? translate('budgets.allCategories')
    : categoryLabel(budget.categoryId, budget.categoryName ?? '', translate));
