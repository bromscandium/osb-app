import type { Category } from '@/lib/db';

export interface CategorySection {
  icon: string | null;
  color: string | null;
  description: string | null;
  key: string;
  title: string;
  data: Category[];
}

const bySortOrder = (a: Category, b: Category): number =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

export const toCategorySections = (
  all: readonly Category[],
): CategorySection[] => {
  const visible = all.filter((category) => !category.archived);
  const roots = visible
    .filter((category) => !category.parentId)
    .sort(bySortOrder);

  const childrenByParent = new Map<string, Category[]>();
  for (const category of visible) {
    if (!category.parentId) continue;
    const siblings = childrenByParent.get(category.parentId) ?? [];
    siblings.push(category);
    childrenByParent.set(category.parentId, siblings);
  }

  return roots.map((root) => ({
    key: root.id,
    title: root.name,
    icon: root.icon,
    color: root.color,
    description: root.description,
    data: (childrenByParent.get(root.id) ?? []).sort(bySortOrder),
  }));
};

export const countCategories = (all: readonly Category[]): number =>
  all.filter((category) => !category.archived).length;
