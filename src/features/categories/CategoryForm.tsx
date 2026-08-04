import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomColorField } from '@/components/customs/CustomColorField';
import { CustomField } from '@/components/customs/CustomField';
import { CustomIconField } from '@/components/customs/CustomIconField';
import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { CustomPickerField } from '@/components/customs/CustomPickerField';
import { CustomSection } from '@/components/customs/CustomSection';
import { Button } from '@/components/ui/button';
import { categoryKinds, type CategoryKind } from '@/lib/db';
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
import { parentChoices } from './tree';

export interface CategoryFormState {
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
}

const NO_PARENT = '__none__';

export const CategoryForm = ({
  initial,
  submitLabel,
  excludeId,
  onSubmit,
  onArchive,
}: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const system = isSystemCategory(excludeId);
  const [form, setForm] = useState<CategoryFormState>(initial);
  const [error, setError] = useState('');

  const { data } = useLiveQuery(categoryListQuery);

  const parentOptions = useMemo(
    () => [
      { value: NO_PARENT, label: t('categories.topLevel') },
      ...parentChoices(data ?? [], form.kind, excludeId).map((choice) => ({
        value: choice.id,
        label: `${'\u2007'.repeat((choice.depth - 1) * 2)}${categoryLabel(choice.id, choice.name, t)}`,
        hint: t('categories.levelHint', { level: choice.depth + 1 }),
      })),
    ],
    [data, excludeId, form.kind, t],
  );

  const color = isEntityColor(form.color)
    ? form.color
    : colorForName(form.name || 'category');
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
      <CustomSection title={t('categories.kind')}>
        <CustomOptionList
          selected={form.kind}
          onSelect={(kind) => setForm((current) => ({ ...current, kind }))}
          options={categoryKinds.map((kind) => ({
            value: kind,
            label: t(`categories.kinds.${kind}`),
          }))}
        />
      </CustomSection>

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

      <View className="gap-2">
        <Button label={submitLabel} onPress={() => void submit()} />
        {onArchive && !system ? (
          <Button
            variant="destructive"
            label={t('categories.archive')}
            onPress={() => void onArchive()}
          />
        ) : null}
      </View>
    </View>
  );
};
