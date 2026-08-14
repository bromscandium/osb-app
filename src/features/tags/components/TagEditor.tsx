import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { ColorField } from '@/components/fields/ColorField';
import { Field } from '@/components/fields/Field';
import { IconField } from '@/components/fields/IconField';
import {
  CATEGORY_ICON_NAMES,
  iconChoices,
  type IconName,
} from '@/components/icons/names';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { EntityFormActions } from '@/components/rows/EntityFormActions';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';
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
        <Stack gap="field">
          <OverlayTitle>
            {draft.id ? t('tags.edit') : t('tags.new')}
          </OverlayTitle>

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

          <EntityFormActions
            id={draft.id}
            archived={draft.archived}
            usage={draft.usage}
            error={error}
            onSubmit={onSubmit}
            onArchive={onArchive}
            onRestore={onRestore}
            onDelete={onDelete}
          />
        </Stack>
      ) : null}
    </Overlay>
  );
};
