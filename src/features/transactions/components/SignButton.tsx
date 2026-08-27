import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';

interface Props {
  income: boolean;
  size?: number;
}

export const SignButton = ({ income, size = 28 }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View
      accessibilityLabel={t(
        income ? 'transactions.type.income' : 'transactions.type.expense',
      )}
      style={{
        height: size,
        width: size,
        backgroundColor: `${income ? theme.income : theme.expense}22`,
      }}
      className="items-center justify-center rounded-lg"
    >
      <Icon
        name={income ? 'Plus' : 'Minus'}
        size={Math.round(size / 2)}
        color={income ? theme.income : theme.expense}
      />
    </View>
  );
};
