import type { TranslationKey } from '@/lib/i18n/keys';

import {
  argText,
  changed,
  sameName,
  type Builder,
  type Built,
} from './proposal-kit';
import { haystack } from './tool-answers';

const heldName = (
  names: readonly string[],
  wanted: string,
): string | undefined => names.find((name) => sameName(name, wanted));

const labelled = (
  name: string,
  held: string | undefined,
  newName: string | null,
  keys: { fresh: TranslationKey; renamed: TranslationKey },
): Built | null => {
  if (held) {
    const changes = changed(keys.renamed, held, newName);

    return changes.length > 0 ? { title: held, changes } : null;
  }

  return { title: name, changes: changed(keys.fresh, null, newName ?? name) };
};

export const renamedAccount: Builder = (call, ledger) => {
  const name = argText(call, 'name');
  const newName = argText(call, 'newName');
  if (!name || !newName) return null;

  const held = ledger.accounts.find((row) => sameName(row.name, name));
  if (!held) return null;

  return {
    title: held.name,
    changes: changed('budgets.account', held.name, newName),
  };
};

export const editedCategory: Builder = (call, ledger) => {
  const name = argText(call, 'name');
  if (!name) return null;

  return labelled(
    name,
    heldName(ledger.labels.categories, name),
    argText(call, 'newName'),
    { fresh: 'ai.changes.newCategory', renamed: 'budgets.category' },
  );
};

export const editedTag: Builder = (call, ledger) => {
  const name = argText(call, 'name');
  if (!name) return null;

  const word = call.text?.toLocaleLowerCase();
  const touched = word
    ? ledger.rows.filter((row) => haystack(row).includes(word))
    : [];
  const held = heldName(ledger.labels.tags, name);
  const base = labelled(name, held, argText(call, 'newName'), {
    fresh: 'ai.changes.newTag',
    renamed: 'ai.changes.tag',
  }) ?? { title: held ?? name, changes: [] };

  const changes = [
    ...base.changes,
    ...changed(
      'ai.changes.transactions',
      null,
      touched.length > 0 ? String(touched.length) : null,
    ),
  ];
  if (changes.length === 0) return null;

  return {
    title: base.title,
    targets: touched.map((row) => row.id),
    changes,
  };
};
