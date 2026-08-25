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

export const DraftChip = ({ count, showing, onPress }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  if (count < 1) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('transactions.statuses.draft')}
      accessibilityState={{ selected: showing }}
      onPress={onPress}
      className="active:opacity-70"
    >
      <View
        className="flex-row items-center gap-1 rounded-full px-2 py-1"
        style={{
          backgroundColor: showing
            ? theme.mutedForeground
            : `${theme.mutedForeground}26`,
        }}
      >
        <Icon
          name="FileText"
          size={13}
          color={showing ? theme.background : theme.mutedForeground}
        />
        <Text
          variant="caption"
          style={{ color: showing ? theme.background : theme.mutedForeground }}
        >
          {`${t('transactions.statuses.draft')} ${String(count)}`}
        </Text>
      </View>
    </Pressable>
  );
};
