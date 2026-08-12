import type { OptionSection } from '@/components/choice/OptionList';
import type { Category, CategoryKind } from '@/lib/db';

export interface CategoryRow {
  category: Category;
  depth: number;
  parentName: string | null;
}

export interface CategorySection {
  icon: string | null;
  color: string | null;
  description: string | null;
  key: string;
  title: string;
  data: CategoryRow[];
}

const bySortOrder = (a: Category, b: Category): number =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

export const MAX_CATEGORY_DEPTH = 4;

export const toCategorySections = (
  all: readonly Category[],
  kind?: CategoryKind,
  archived = false,
): CategorySection[] => {
  const visible = all
    .filter((category) => Boolean(category.archived) === archived)
    .filter((category) => (kind ? category.kind === kind : true));

  const childrenByParent = new Map<string, Category[]>();
  for (const category of visible) {
    if (!category.parentId) continue;
    const siblings = childrenByParent.get(category.parentId) ?? [];
    siblings.push(category);
    childrenByParent.set(category.parentId, siblings);
  }

  const descendants = (parent: Category, depth: number): CategoryRow[] => {
    if (depth > MAX_CATEGORY_DEPTH) return [];

    return (childrenByParent.get(parent.id) ?? [])
      .sort(bySortOrder)
      .flatMap((child) => [
        { category: child, depth, parentName: parent.name },
        ...descendants(child, depth + 1),
      ]);
  };

  return visible
    .filter((category) => !category.parentId)
    .sort(bySortOrder)
    .map((root) => ({
      key: root.id,
      title: root.name,
      icon: root.icon,
      color: root.color,
      description: root.description,
      data: descendants(root, 2),
    }));
};

export const countCategories = (all: readonly Category[]): number =>
  all.filter((category) => !category.archived).length;

export interface ParentChoice {
  id: string;
  name: string;
  depth: number;
}

export const parentChoices = (
  all: readonly Category[],
  kind: CategoryKind,
  excludeId?: string,
): ParentChoice[] => {
  const visible = all
    .filter((category) => !category.archived)
    .filter((category) => category.kind === kind);

  const childrenByParent = new Map<string, Category[]>();
  for (const category of visible) {
    if (!category.parentId) continue;
    const siblings = childrenByParent.get(category.parentId) ?? [];
    siblings.push(category);
    childrenByParent.set(category.parentId, siblings);
  }

  const walk = (parent: Category | null, depth: number): ParentChoice[] => {
    if (depth > MAX_CATEGORY_DEPTH) return [];

    const level = parent
      ? (childrenByParent.get(parent.id) ?? [])
      : visible.filter((category) => !category.parentId);

    return level
      .sort(bySortOrder)
      .flatMap((category) =>
        category.id === excludeId
          ? []
          : [
              { id: category.id, name: category.name, depth },
              ...walk(category, depth + 1),
            ],
      );
  };

  return walk(null, 1);
};

export interface CategoryOption {
  value: string;
  label: string;
  hint?: string;
}

export interface CategoryOptionSettings {
  excludeId?: string;
  /** Adds a leading entry standing for "no category", carrying this value. */
  noneValue?: string;
  noneLabel?: string;
  hintFor?: (choice: ParentChoice) => string | undefined;
}

/** A figure space: as wide as a digit, and it survives text layout. */
const INDENT = ' ';

/**
 * The one place a category list becomes pickable options. Six screens built
 * this by hand and three of them had already drifted apart on the indent
 * alone, so the tree looked different depending on where you opened it.
 */
export const categoryOptions = (
  all: readonly Category[],
  kind: CategoryKind,
  label: (id: string, name: string) => string,
  settings: CategoryOptionSettings = {},
): CategoryOption[] => {
  const choices: CategoryOption[] = parentChoices(
    all,
    kind,
    settings.excludeId,
  ).map((choice) => ({
    value: choice.id,
    label: `${INDENT.repeat((choice.depth - 1) * 2)}${label(choice.id, choice.name)}`,
    hint: settings.hintFor?.(choice),
  }));

  if (settings.noneValue === undefined) return choices;

  return [
    { value: settings.noneValue, label: settings.noneLabel ?? '' },
    ...choices,
  ];
};

/**
 * A picker's worth of categories: one section per top-level parent, the parent
 * itself pickable at the head of its own section. A flat column of indented
 * names told you nothing about which branch you were in.
 */
export const categoryPickerSections = (
  all: readonly Category[],
  kind: CategoryKind,
  label: (id: string, name: string) => string,
): OptionSection<string>[] =>
  toCategorySections(all, kind).map((section) => ({
    key: section.key,
    title: label(section.key, section.title),
    icon: section.icon,
    data: [
      {
        value: section.key,
        label: label(section.key, section.title),
        icon: section.icon,
        color: section.color,
      },
      ...section.data.map((row) => ({
        value: row.category.id,
        label: label(row.category.id, row.category.name),
        icon: row.category.icon,
        color: row.category.color,
      })),
    ],
  }));
