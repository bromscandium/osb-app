import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import type { DetailRow } from '@/features/transactions/domain/details';

interface Props {
  rows: readonly DetailRow[];
}

export const DetailList = ({ rows }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View>
      {rows.map((row, index) => (
        <View
          key={row.id}
          className={`flex-row items-start gap-3 py-3 ${
            index === 0 ? '' : 'border-t border-border'
          }`}
        >
          <Icon name={row.icon} size={18} color={theme.mutedForeground} />

          <Text variant="caption" className="w-28">
            {t(row.label)}
          </Text>

          <Text className="flex-1 text-right">{row.value}</Text>
        </View>
      ))}
    </View>
  );
};
