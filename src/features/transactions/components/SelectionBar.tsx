import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { useTheme } from '@/lib/theme';

interface Props {
  count: number;
  busy: boolean;
  onSelectAll: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClear: () => void;
}

export const SelectionBar = ({
  count,
  busy,
  onSelectAll,
  onDuplicate,
  onDelete,
  onClear,
}: Props) => {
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
    <View
      className={`flex-row items-center gap-1 border-b border-border bg-card py-2 ${LAYOUT.screenX}`}
    >
      <Text variant="label" className="flex-1">
        {t('transactions.chosenCount', { count })}
      </Text>

      {action(t('common.selectAll'), 'CopyCheck', onSelectAll)}
      {action(t('transactions.duplicate'), 'Copy', onDuplicate)}
      {action(t('common.delete'), 'Trash2', onDelete, theme.destructive)}
      {action(t('common.cancel'), 'X', onClear)}
    </View>
  );
};
