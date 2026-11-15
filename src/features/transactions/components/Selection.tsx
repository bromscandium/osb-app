import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme';

interface Props {
  busy: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export const SelectionActions = ({
  busy,
  onDuplicate,
  onDelete,
  onClear,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-2">
      <IconButton
        icon="X"
        label={t('common.cancel')}
        disabled={busy}
        onPress={onClear}
      />
      <IconButton
        icon="Copy"
        label={t('transactions.duplicate')}
        disabled={busy}
        onPress={onDuplicate}
      />
      <IconButton
        icon="Trash2"
        label={t('common.delete')}
        tone={theme.destructive}
        disabled={busy}
        onPress={onDelete}
      />
    </View>
  );
};
