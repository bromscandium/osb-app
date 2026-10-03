import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Choice } from '@/components/ui/Choice';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { rateModes, useRatesStore } from '@/store/rates';

export const RefreshSection = () => {
  const { t } = useTranslation();

  const mode = useRatesStore((state) => state.mode);
  const setMode = useRatesStore((state) => state.setMode);

  return (
    <View className="gap-1">
      <View className="flex-row items-center gap-3 pb-1">
        <Text variant="heading" className="flex-1">
          {t('currency.rateUpdates')}
        </Text>
      </View>

      {rateModes.map((value) => {
        const label = t(`currency.modes.${value}`);
        const checked = mode === value;

        return (
          <Press
            key={value}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked }}
            onPress={() => void setMode(value)}
            className="flex-row items-center gap-3 py-1"
          >
            <Text variant="label" className="flex-1">
              {label}
            </Text>
            <Choice checked={checked} />
          </Press>
        );
      })}
    </View>
  );
};
