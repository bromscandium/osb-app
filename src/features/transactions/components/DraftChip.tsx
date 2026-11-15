import { useTranslation } from 'react-i18next';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useSquare } from '@/hooks/useSquare';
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
  const square = useSquare();

  if (count < 1) return null;

  const tone = showing ? theme.primary : theme.mutedForeground;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('transactions.statuses.draft')}
      accessibilityState={{ selected: showing }}
      hitSlop={8}
      onPress={onPress}
      style={[
        { minWidth: square(44).width, height: square(44).height },
        { backgroundColor: `${tone}${TINT}` },
      ]}
      className="items-center justify-center rounded-lg px-3"
    >
      <Text variant="label" style={{ color: tone }}>
        {String(count)}
      </Text>
    </Press>
  );
};
