import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Field } from '@/components/fields/Field';
import { PickerField } from '@/components/fields/PickerField';
import { Overlay } from '@/components/overlays/Overlay';
import { EntityFormActions } from '@/components/rows/EntityFormActions';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import type { CategoryOption } from '@/features/categories/domain/tree';
import { categoryKinds, type CategoryKind } from '@/lib/db';
import { NO_CATEGORY, type PayeeDraft } from '../domain/draft';

interface Props {
  draft: PayeeDraft | null;
  kind: CategoryKind;
  categoryOptions: CategoryOption[];
  error: string;
  onKindChange: (kind: CategoryKind) => void;
  onChange: (patch: Partial<PayeeDraft>) => void;
  onClose: () => void;
  onSubmit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export const PayeeEditor = ({
  draft,
  kind,
  categoryOptions,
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
        <View className={LAYOUT.fieldGap}>
          <Text variant="heading">
            {draft.id ? t('payees.edit') : t('payees.new')}
          </Text>

          <Field
            label={t('payees.name')}
            value={draft.name}
            autoFocus
            onChangeText={(name) => onChange({ name })}
          />

          <Segmented
            value={kind}
            onChange={onKindChange}
            options={categoryKinds.map((value) => ({
              value,
              label: t(`categories.kinds.${value}`),
            }))}
          />

          <PickerField
            label={t('payees.defaultCategory')}
            placeholder={t('payees.noCategory')}
            searchPlaceholder={t('common.search')}
            options={categoryOptions}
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
        </View>
      ) : null}
    </Overlay>
  );
};
