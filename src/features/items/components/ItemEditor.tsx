import { useTranslation } from 'react-i18next';
import { Stack } from '@/components/layout/Stack';

import { Segmented } from '@/components/choice/Segmented';
import { Field } from '@/components/fields/Field';
import { GridPickerField } from '@/components/fields/GridPickerField';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { EntityFormActions } from '@/components/rows/EntityFormActions';
import type { OptionSection } from '@/components/choice/OptionList';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { NO_CATEGORY, type ItemDraft } from '../domain/draft';

interface Props {
  draft: ItemDraft | null;
  kind: CategoryKind;
  categorySections: readonly OptionSection<string>[];
  error: string;
  onKindChange: (kind: CategoryKind) => void;
  onChange: (patch: Partial<ItemDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export const ItemEditor = ({
  draft,
  kind,
  categorySections,
  error,
  onKindChange,
  onChange,
  onClose,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();

  return (
    <Overlay visible={draft !== null} onClose={onClose}>
      {draft ? (
        <Stack gap="field">
          <OverlayTitle>
            {draft.id ? t('items.edit') : t('items.new')}
          </OverlayTitle>

          <Field
            label={t('items.name')}
            value={draft.name}
            autoFocus
            onChangeText={(name) => onChange({ name })}
          />

          <Field
            label={t('transactions.amount')}
            value={draft.amount}
            keyboardType="decimal-pad"
            onChangeText={(amount) => onChange({ amount })}
          />

          <Segmented
            value={kind}
            onChange={onKindChange}
            options={categoryKinds.map((value) => ({
              value,
              label: t(`categories.kinds.${value}`),
            }))}
          />

          <GridPickerField
            label={t('items.defaultCategory')}
            placeholder={t('items.noCategory')}
            searchPlaceholder={t('common.search')}
            fallbackIcon="Shapes"
            sections={categorySections}
            value={draft.defaultCategoryId ?? NO_CATEGORY}
            onChange={(value) =>
              onChange({
                defaultCategoryId: value === NO_CATEGORY ? null : value,
              })
            }
          />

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
