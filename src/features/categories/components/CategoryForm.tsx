import { useRouter } from 'expo-router';

import { useCategoryOptions } from '@/hooks/useLedgerOptions';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { ColorField } from '@/components/fields/ColorField';
import { FormActions } from '@/components/rows/FormActions';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import { Segmented } from '@/components/choice/Segmented';
import { PickerField } from '@/components/fields/PickerField';
import { Section } from '@/components/rows/Section';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { newId } from '@/lib/id';
import {
  iconChoices,
  CATEGORY_ICON_NAMES,
  type IconName,
} from '@/components/icons/names';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
import { isSystemCategory } from '../domain/system';
import type { CategoryValues } from '@/lib/db/repositories/categories';

export interface CategoryFormState {
  archived: boolean;
  name: string;
  description: string;
  kind: CategoryKind;
  parentId: string | null;
  icon: IconName | null;
  color: string | null;
}

interface Props {
  initial: CategoryFormState;
  submitLabel: string;
  excludeId?: string;
  onSubmit: (values: CategoryValues) => Promise<void>;
  onArchive?: () => Promise<void>;
  onRestore?: () => Promise<void>;
  onDelete?: () => void;
}

const NO_PARENT = '__none__';

const lookOf = (
  form: CategoryFormState,
  suggested: string,
): { color: string; icon: IconName } => ({
  color: isEntityColor(form.color) ? form.color : suggested,
  icon: form.icon ?? CATEGORY_ICON_NAMES[0] ?? 'Shapes',
});

export const CategoryForm = ({
  initial,
  submitLabel,
  excludeId,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const system = isSystemCategory(excludeId);
  const [form, setForm] = useState<CategoryFormState>(initial);
  const [error, setError] = useState('');

  const parentOptions = useCategoryOptions(form.kind, {
    excludeId,
    noneValue: NO_PARENT,
    noneLabel: t('categories.topLevel'),
    hintFor: (choice) => t('categories.levelHint', { level: choice.depth + 1 }),
  });

  const suggested = useMemo(
    () => colorForName(initial.name || newId()),
    [initial.name],
  );

  const { color, icon } = lookOf(form, suggested);

  const submit = async () => {
    if (!form.name.trim()) {
      setError(t('categories.errors.name'));
      return;
    }

    await onSubmit({
      name: form.name,
      description: form.description.trim() || null,
      kind: form.kind,
      parentId: form.parentId,
      icon,
      color,
    });
  };

  return (
    <Stack>
      <Segmented
        value={form.kind}
        onChange={(kind) =>
          setForm((current) => ({ ...current, kind, parentId: null }))
        }
        options={categoryKinds.map((kind) => ({
          value: kind,
          label: t(`categories.kinds.${kind}`),
        }))}
      />

      <Section>
        <Stack gap="field">
          <Field
            label={t('categories.name')}
            value={form.name}
            onChangeText={(name) => {
              setForm((current) => ({ ...current, name }));
              setError('');
            }}
            error={error}
          />

          <Field
            label={t('categories.description')}
            value={form.description}
            onChangeText={(value) =>
              setForm((current) => ({ ...current, description: value }))
            }
          />

          <IconField
            searchPlaceholder={t('common.search')}
            label={t('common.icon')}
            options={iconChoices(CATEGORY_ICON_NAMES)}
            value={icon}
            color={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, icon: value }))
            }
          />

          <ColorField
            label={t('common.color')}
            value={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, color: value }))
            }
          />

          <PickerField
            label={t('categories.parent')}
            placeholder={t('categories.noParent')}
            searchPlaceholder={t('common.search')}
            createLabel={t('categories.newParent')}
            onCreate={() => router.push('/category/new')}
            options={parentOptions}
            value={form.parentId ?? NO_PARENT}
            onChange={(value) =>
              setForm((current) => ({
                ...current,
                parentId: value === NO_PARENT ? null : value,
              }))
            }
          />
        </Stack>
      </Section>

      <FormActions
        submitLabel={submitLabel}
        onSubmit={() => void submit()}
        archived={initial.archived}
        archiveLabel={system ? undefined : t('categories.archive')}
        restoreLabel={t('common.restore')}
        deleteLabel={
          system || !initial.archived ? undefined : t('common.delete')
        }
        onArchive={onArchive ? () => void onArchive() : undefined}
        onRestore={onRestore ? () => void onRestore() : undefined}
        onDelete={initial.archived ? onDelete : undefined}
      />
    </Stack>
  );
};
