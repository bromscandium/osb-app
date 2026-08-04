import type { TranslationKey } from '@/lib/i18n/keys';

export const OTHER_CATEGORY_ID = 'system-other';

export const OTHER_CATEGORY_ICON = 'Shapes';

export const OTHER_CATEGORY_KEY: TranslationKey = 'categories.other';

export const isSystemCategory = (id: string | null | undefined): boolean =>
  id === OTHER_CATEGORY_ID;

export const categoryLabel = (
  id: string,
  name: string,
  translate: (key: TranslationKey) => string,
): string => (isSystemCategory(id) ? translate(OTHER_CATEGORY_KEY) : name);
