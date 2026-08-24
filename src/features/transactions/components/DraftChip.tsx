import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  count: number;
}

export const DraftChip = ({ count }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  if (count < 1) return null;

  return (
    <View
      className="flex-row items-center gap-1 rounded-full px-2 py-1"
      style={{ backgroundColor: `${theme.primary}26` }}
    >
      <Icon name="FileText" size={13} color={theme.primary} />
      <Text variant="caption" style={{ color: theme.primary }}>
        {`${t('transactions.statuses.draft')} ${String(count)}`}
      </Text>
    </View>
  );
};
