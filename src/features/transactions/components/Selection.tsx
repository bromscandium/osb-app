import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  count: number;
  busy: boolean;
  onSelectAll: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export const SelectionActions = ({
  busy,
  onSelectAll,
  onDuplicate,
  onDelete,
  onClear,
}: Omit<Props, 'count'>) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const action = (
    label: string,
    icon: 'CopyCheck' | 'Copy' | 'Trash2' | 'X',
    onPress: () => void,
    tone?: string,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
    >
      <Icon name={icon} size={20} color={tone ?? theme.foreground} />
    </Pressable>
  );

  return (
    <View className="flex-row items-center">
      {action(t('common.selectAll'), 'CopyCheck', onSelectAll)}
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
