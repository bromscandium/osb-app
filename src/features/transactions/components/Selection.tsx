import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  count: number;
  busy: boolean;
  onSelectAll: () => void;
  onAccept: (() => void) | null;
  onDuplicate: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export const SelectionActions = ({
  busy,
  onSelectAll,
  onAccept,
  onDuplicate,
  onDelete,
  onClear,
}: Omit<Props, 'count'>) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const action = (
    label: string,
    icon: 'CopyCheck' | 'Copy' | 'Trash2' | 'X' | 'Check',
    onPress: () => void,
    tone?: string,
  ) => (
    <IconButton
      icon={icon}
      label={label}
      tone={tone}
      disabled={busy}
      onPress={onPress}
    />
  );

  return (
    <View className="flex-row items-center gap-2">
      {action(t('common.selectAll'), 'CopyCheck', onSelectAll)}
      {onAccept
        ? action(
            t('transactions.acceptChosen'),
            'Check',
            onAccept,
            theme.income,
          )
        : null}
      {action(t('transactions.duplicate'), 'Copy', onDuplicate)}
      {action(t('common.delete'), 'Trash2', onDelete, theme.destructive)}
      {action(t('common.cancel'), 'X', onClear)}
    </View>
  );
};

export const SelectionCount = ({ count }: { count: number }) => {
  const { t } = useTranslation();

  return (
    <Text variant="label">{t('transactions.chosenCount', { count })}</Text>
  );
};
