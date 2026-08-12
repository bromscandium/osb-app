import { useTranslation } from 'react-i18next';

import { FormActions } from '@/components/rows/FormActions';
import { canDelete } from '@/lib/db/retire';

interface Props {
  id: string | null;
  archived: boolean;
  usage: number;
  error?: string;
  onSubmit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

export const EntityFormActions = ({
  id,
  archived,
  usage,
  error,
  onSubmit,
  onArchive,
  onRestore,
  onDelete,
}: Props) => {
  const { t } = useTranslation();
  const removable = canDelete(usage);

  return (
    <FormActions
      submitLabel={t('common.save')}
      onSubmit={onSubmit}
      error={error}
      archived={archived}
      archiveLabel={t('common.archive')}
      restoreLabel={t('common.restore')}
      deleteLabel={removable ? t('common.delete') : undefined}
      onArchive={id && !removable ? onArchive : undefined}
      onRestore={id ? onRestore : undefined}
      onDelete={id && removable ? onDelete : undefined}
    />
  );
};
