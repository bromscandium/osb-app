import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ColorField } from '@/components/fields/ColorField';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import {
  CATEGORY_ICON_NAMES,
  iconChoices,
  type IconName,
} from '@/components/icons/names';
import { Overlay } from '@/components/overlays/Overlay';
import { FormActions } from '@/components/rows/FormActions';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
import { canDelete } from '@/lib/db/retire';
import { LinkedTransactions, type LinkedRow } from './LinkedTransactions';
import type { TagDraft } from '../domain/draft';

interface Props {
  draft: TagDraft | null;
  linked: readonly LinkedRow[];
  locale: string;
  error: string;
  onChange: (patch: Partial<TagDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export const TagEditor = ({
  draft,
  linked,
  locale,
  error,
  onChange,
  onClose,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();

  const colour =
    draft && isEntityColor(draft.color)
      ? draft.color
      : colorForName(draft?.name || 'tag');

  return (
    <Overlay visible={draft !== null} onClose={onClose}>
      {draft ? (
        <View className={LAYOUT.fieldGap}>
          <Text variant="heading">
            {draft.id ? t('tags.edit') : t('tags.new')}
          </Text>

          <Field
            label={t('tags.name')}
            value={draft.name}
            autoFocus
            onChangeText={(name) => onChange({ name })}
          />

          <IconField
            label={t('common.icon')}
            searchPlaceholder={t('common.search')}
            options={iconChoices(CATEGORY_ICON_NAMES)}
            value={draft.icon}
            color={colour}
            onChange={(icon: IconName) => onChange({ icon })}
          />

          <ColorField
            label={t('common.color')}
            value={colour}
            onChange={(color) => onChange({ color })}
          />

          {draft.id ? (
            <LinkedTransactions rows={linked} locale={locale} />
          ) : null}

          <FormActions
            submitLabel={t('common.save')}
            onSubmit={onSubmit}
            error={error}
            archived={draft.archived}
            archiveLabel={t('common.archive')}
            restoreLabel={t('common.restore')}
            deleteLabel={
              canDelete(draft.usage) ? t('common.delete') : undefined
            }
            onArchive={
              draft.id && !canDelete(draft.usage) ? onArchive : undefined
            }
            onRestore={draft.id ? onRestore : undefined}
            onDelete={draft.id && canDelete(draft.usage) ? onDelete : undefined}
          />
        </View>
      ) : null}
    </Overlay>
  );
};
