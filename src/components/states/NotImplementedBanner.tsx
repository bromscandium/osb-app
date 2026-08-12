import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { useTheme } from '@/lib/theme';

interface Props {
  hint?: string;
}

export const NotImplementedBanner = ({ hint }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View
      className={`flex-row items-start rounded-xl border p-4 ${LAYOUT.inlineGap}`}
      style={{ borderColor: theme.warning }}
    >
      <Icon name="Info" size={18} color={theme.warning} />

      <View className="flex-1">
        <Text variant="label" style={{ color: theme.warning }}>
          {t('common.notImplemented')}
        </Text>
        {hint ? <Text variant="caption">{hint}</Text> : null}
      </View>
    </View>
  );
};
