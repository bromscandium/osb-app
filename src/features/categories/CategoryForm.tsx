import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomColorField } from '@/components/customs/CustomColorField';
import { CustomFormActions } from '@/components/customs/CustomFormActions';
import { CustomField } from '@/components/customs/CustomField';
import { CustomIconField } from '@/components/customs/CustomIconField';
import { CustomSegmented } from '@/components/customs/CustomSegmented';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSection } from '@/components/customs/CustomSection';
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
} from '@/features/appearance/entity-colors';
import { categoryListQuery, type CategoryValues } from './queries';
import { categoryLabel, isSystemCategory } from './system';
import { categoryOptions as toCategoryOptions } from './tree';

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
}

const NO_PARENT = '__none__';

export const CategoryForm = ({
  initial,
  submitLabel,
  excludeId,
  onSubmit,
  onArchive,
  onRestore,
}: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const system = isSystemCategory(excludeId);
  const [form, setForm] = useState<CategoryFormState>(initial);
  const [error, setError] = useState('');

  const { data } = useLiveQuery(categoryListQuery);

  const parentOptions = useMemo(
    () =>
      toCategoryOptions(
        data ?? [],
        form.kind,
        (id, name) => categoryLabel(id, name, t),
        {
          excludeId,
          noneValue: NO_PARENT,
          noneLabel: t('categories.topLevel'),
          hintFor: (choice) =>
            t('categories.levelHint', { level: choice.depth + 1 }),
        },
      ),
    [data, excludeId, form.kind, t],
  );

  const suggested = useMemo(
    () => colorForName(initial.name || newId()),
    [initial.name],
  );

  const color = isEntityColor(form.color) ? form.color : suggested;
  const icon = form.icon ?? CATEGORY_ICON_NAMES[0] ?? 'Shapes';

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
    <View className="gap-4">
      <CustomSegmented
        value={form.kind}
        onChange={(kind) =>
          setForm((current) => ({ ...current, kind, parentId: null }))
        }
        options={categoryKinds.map((kind) => ({
          value: kind,
          label: t(`categories.kinds.${kind}`),
        }))}
      />

      <CustomSection>
        <View className="gap-3">
          <CustomField
            label={t('categories.name')}
            value={form.name}
            onChangeText={(name) => {
              setForm((current) => ({ ...current, name }));
              setError('');
            }}
            error={error}
          />

          <CustomField
            label={t('categories.description')}
            value={form.description}
            onChangeText={(value) =>
              setForm((current) => ({ ...current, description: value }))
            }
          />

          <CustomIconField
            searchPlaceholder={t('common.search')}
            label={t('common.icon')}
            options={iconChoices(CATEGORY_ICON_NAMES)}
            value={icon}
            color={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, icon: value }))
            }
          />

          <CustomColorField
            label={t('common.color')}
            value={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, color: value }))
            }
          />

          <CustomPickerField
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
        </View>
      </CustomSection>

      <CustomFormActions
        submitLabel={submitLabel}
        onSubmit={() => void submit()}
        archived={initial.archived}
        archiveLabel={system ? undefined : t('categories.archive')}
        restoreLabel={t('common.restore')}
        onArchive={onArchive ? () => void onArchive() : undefined}
        onRestore={onRestore ? () => void onRestore() : undefined}
      />
    </View>
  );
};
