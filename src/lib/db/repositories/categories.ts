import { eq } from 'drizzle-orm';

import { categories, db, type CategoryKind } from '@/lib/db';
import { newId } from '@/lib/id';

export const categoryListQuery = () => db.select().from(categories);

export interface CategoryValues {
  name: string;
  description: string | null;
  kind: CategoryKind;
  parentId: string | null;
  icon: string | null;
  color: string | null;
}

export const createCategory = async (
  values: CategoryValues,
): Promise<string> => {
  const id = newId();

  await db.insert(categories).values({
    id,
    name: values.name.trim(),
    description: values.description?.trim() || null,
    kind: values.kind,
    parentId: values.parentId,
    icon: values.icon,
    color: values.color,
  });

  return id;
};

export const updateCategory = (
  id: string,
  values: CategoryValues,
): Promise<unknown> =>
  db
    .update(categories)
    .set({
      name: values.name.trim(),
      description: values.description?.trim() || null,
      kind: values.kind,
      parentId: values.parentId,
      icon: values.icon,
      color: values.color,
    })
    .where(eq(categories.id, id));

export const renameCategory = (id: string, name: string): Promise<unknown> =>
  db.update(categories).set({ name: name.trim() }).where(eq(categories.id, id));

export const archiveCategory = (id: string): Promise<unknown> =>
  db.update(categories).set({ archived: true }).where(eq(categories.id, id));

export const restoreCategory = (id: string): Promise<unknown> =>
  db.update(categories).set({ archived: false }).where(eq(categories.id, id));

export const deleteCategory = (id: string): Promise<unknown> =>
  db.delete(categories).where(eq(categories.id, id));

export const categoryQuery = (id: string) =>
  db.select().from(categories).where(eq(categories.id, id)).limit(1);
