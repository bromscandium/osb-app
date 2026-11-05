import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { useUiScale } from '@/hooks/useSquare';
import { useTheme } from '@/lib/theme';

interface Props {
  income: boolean;
  size?: number;
  onPress: () => void;
}

export const SignButton = ({ income, size: base = 28, onPress }: Props) => {
  const size = Math.round(base * useUiScale());
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      accessibilityLabel={t(
        income ? 'transactions.type.income' : 'transactions.type.expense',
      )}
      style={{
        height: size,
        width: size,
        backgroundColor: `${income ? theme.income : theme.expense}22`,
      }}
      className="items-center justify-center rounded-lg active:opacity-70"
    >
      <Icon
        name={income ? 'Plus' : 'Minus'}
        size={Math.round(base / 2)}
        color={income ? theme.income : theme.expense}
      />
    </Pressable>
  );
};
