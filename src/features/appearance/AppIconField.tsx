import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { BrandMark } from '@/components/navigation/BrandMark';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { APP_ICONS, type AppIconName } from './app-icons';

interface Props {
  value: AppIconName;
  onChange: (name: AppIconName) => void;
}

export const AppIconField = ({ value, onChange }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="flex-row flex-wrap gap-3">
      {APP_ICONS.map((option) => {
        const active = option.name === value;
        const background = option.background ?? theme.primary;
        const chart = option.chart ?? theme.primary;

        return (
          <Pressable
            key={option.name}
            accessibilityRole="button"
            accessibilityLabel={t(option.labelKey)}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.name)}
            className="w-20 items-center gap-1"
          >
            <View
              className={cn(
                'h-16 w-16 items-center justify-center rounded-2xl border',
                active ? 'border-primary' : 'border-border',
              )}
              style={{
                backgroundColor:
                  option.name === 'default' ? theme.card : background,
              }}
            >
              {option.name === 'default' ? (
                <BrandMark size={32} />
              ) : (
                <BrandMark size={32} color={chart} />
              )}
            </View>

            <Text variant="caption" numberOfLines={2} className="text-center">
              {t(option.labelKey)}
            </Text>

            {active ? (
              <Check color={theme.primary} size={14} strokeWidth={3} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
};
