import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ColorField } from '@/components/fields/ColorField';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import {
  asIconName,
  CATEGORY_ICON_NAMES,
  iconChoices,
  type IconName,
} from '@/components/icons/names';
import { Stack } from '@/components/layout/Stack';
import { FormActions } from '@/components/rows/FormActions';
import { Section } from '@/components/rows/Section';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
import { newId } from '@/lib/id';
import type { TagValues } from '@/lib/db/repositories/tags';

export interface TagFormState {
  archived: boolean;
  name: string;
  icon: IconName | null;
  color: string | null;
}

interface Props {
  initial: TagFormState;
  submitLabel: string;
  onSubmit: (values: TagValues) => Promise<void>;
  onArchive?: () => Promise<void>;
  onRestore?: () => Promise<void>;
  onDelete?: () => void;
}

export const TagForm = ({
  initial,
  submitLabel,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();
  const [form, setForm] = useState<TagFormState>(initial);
  const [error, setError] = useState('');

  const suggested = useMemo(
    () => colorForName(initial.name || newId()),
    [initial.name],
  );

  const color = isEntityColor(form.color) ? form.color : suggested;
  const icon = form.icon ?? CATEGORY_ICON_NAMES[0] ?? 'Tags';

  const submit = async () => {
    if (!form.name.trim()) {
      setError(t('tags.errors.name'));
      return;
    }

    await onSubmit({ name: form.name, icon, color });
  };

  return (
    <Stack>
      <Section>
        <Stack gap="field">
          <Field
            label={t('tags.name')}
            quiet
            value={form.name}
            onChangeText={(name) => {
              setForm((current) => ({ ...current, name }));
              setError('');
            }}
            error={error}
          />

          <IconField
            searchPlaceholder={t('common.search')}
            label={t('common.icon')}
            quiet
            options={iconChoices(CATEGORY_ICON_NAMES)}
            value={icon}
            color={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, icon: asIconName(value) }))
            }
          />

          <View className="border-t border-border" />

          <ColorField
            label={t('common.color')}
            value={color}
            onChange={(value) =>
              setForm((current) => ({ ...current, color: value }))
            }
          />
        </Stack>
      </Section>

      <FormActions
        submitLabel={submitLabel}
        onSubmit={() => void submit()}
        archived={initial.archived}
        archiveLabel={t('common.archive')}
        restoreLabel={t('common.restore')}
        deleteLabel={initial.archived ? t('common.delete') : undefined}
        onArchive={onArchive ? () => void onArchive() : undefined}
        onRestore={onRestore ? () => void onRestore() : undefined}
        onDelete={initial.archived ? onDelete : undefined}
      />
    </Stack>
  );
};
