import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  HeaderActions,
  type HeaderActionItem,
} from '@/components/navigation/HeaderActions';
import { Confirm } from '@/components/overlays/Confirm';
import { useTheme } from '@/lib/theme';

interface Props {
  archived: boolean;
  archiveLabel?: string;
  onSave: () => void;
  onArchive?: () => void;
  onRemove?: () => void;
}

export const ArchiveActions = ({
  archived,
  archiveLabel,
  onSave,
  onArchive,
  onRemove,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [asking, setAsking] = useState(false);

  const items: HeaderActionItem[] = [];

  if (archived && onRemove) {
    items.push({
      key: 'delete',
      icon: 'Trash2',
      sf: 'trash',
      label: t('common.delete'),
      tone: theme.destructive,
      onPress: onRemove,
    });
  }

  if (onArchive) {
    items.push({
      key: 'archive',
      icon: archived ? 'ArchiveRestore' : 'Archive',
      sf: archived ? 'arrow.uturn.backward' : 'archivebox',
      label: archived ? t('common.restore') : (archiveLabel ?? ''),
      tone: theme.mutedForeground,
      onPress: () => setAsking(true),
    });
  }

  items.push({
    key: 'save',
    icon: 'Check',
    sf: 'checkmark',
    label: t('common.save'),
    tone: theme.primary,
    onPress: onSave,
  });

  return (
    <>
      <HeaderActions gap="tight" items={items} />

      <Confirm
        visible={asking}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          onArchive?.();
        }}
      />
    </>
  );
};
