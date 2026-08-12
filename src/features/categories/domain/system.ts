import type { CategoryKind } from '@/lib/db';
import type { TranslationKey } from '@/lib/i18n/keys';

export const OTHER_CATEGORY_IDS: Record<CategoryKind, string> = {
  expense: 'system-other-expense',
  income: 'system-other-income',
};

export const OTHER_CATEGORY_ICON = 'Shapes';

export const OTHER_CATEGORY_KEY: TranslationKey = 'categories.other';

const SYSTEM_IDS = new Set<string>([
  ...Object.values(OTHER_CATEGORY_IDS),
  'system-other',
]);

export const isSystemCategory = (id: string | null | undefined): boolean =>
  id !== null && id !== undefined && SYSTEM_IDS.has(id);

export const categoryLabel = (
  id: string,
  name: string,
  translate: (key: TranslationKey) => string,
): string => (isSystemCategory(id) ? translate(OTHER_CATEGORY_KEY) : name);
