import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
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

  return (
    <View className="flex-row items-center gap-1">
      {archived && onRemove ? (
        <IconButton
          icon="Trash2"
          label={t('common.delete')}
          tone={theme.destructive}
          onPress={onRemove}
        />
      ) : null}

      {onArchive ? (
        <IconButton
          icon={archived ? 'ArchiveRestore' : 'Archive'}
          label={archived ? t('common.restore') : (archiveLabel ?? '')}
          tone={theme.mutedForeground}
          onPress={onArchive}
        />
      ) : null}

      <IconButton
        icon="Check"
        label={t('common.save')}
        tone={theme.primary}
        onPress={onSave}
      />
    </View>
  );
};
