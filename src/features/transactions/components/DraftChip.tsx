import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  count: number;
  showing: boolean;
  onPress: () => void;
}

const TINT = '26';

export const DraftChip = ({ count, showing, onPress }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  if (count < 1) return null;

  const tone = showing ? theme.primary : theme.mutedForeground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('transactions.statuses.draft')}
      accessibilityState={{ selected: showing }}
      hitSlop={8}
      onPress={onPress}
      style={{ backgroundColor: `${tone}${TINT}` }}
      className="h-11 flex-row items-center gap-2 rounded-lg px-3 active:opacity-70"
    >
      <Icon name="FileText" size={18} color={tone} />

      <View className="h-5 w-px" style={{ backgroundColor: `${tone}66` }} />

      <Text variant="label" style={{ color: tone }}>
        {String(count)}
      </Text>
    </Pressable>
  );
};
