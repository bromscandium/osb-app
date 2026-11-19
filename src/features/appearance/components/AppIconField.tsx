import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Loader } from '@/components/feedback/Loader';
import { BrandMark } from '@/components/navigation/BrandMark';
import { LAYOUT } from '@/config/spacing';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/cn';
import { APP_ICONS, type AppIconName } from '../domain/app-icons';

interface Props {
  value: AppIconName;
  busy: boolean;
  onChange: (name: AppIconName) => void;
}

const TILE = 92;

export const AppIconField = ({ value, busy, onChange }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName={LAYOUT.sectionGap}
    >
      {APP_ICONS.map((option) => {
        const active = option.name === value;
        const background = option.background ?? theme.primary;
        const chart = option.chart ?? theme.primary;

        return (
          <Press
            key={option.name}
            accessibilityRole="button"
            accessibilityLabel={t(option.labelKey)}
            accessibilityState={{ selected: active }}
            disabled={busy}
            onPress={() => onChange(option.name)}
            style={{ width: TILE }}
            className="items-center gap-2 active:opacity-70"
          >
            <View
              style={{
                width: TILE,
                height: TILE,
                backgroundColor: background,
                borderRadius: TILE * 0.225,
              }}
              className={cn(
                'items-center justify-center border-2',
                active ? 'border-primary' : 'border-border',
              )}
            >
              <BrandMark size={TILE * 0.5} color={chart} />

              {active && busy ? (
                <View className="absolute inset-0 items-center justify-center">
                  <Loader size={28} />
                </View>
              ) : null}

              {active && !busy ? (
                <View
                  className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-primary"
                  accessibilityElementsHidden
                >
                  <Check color={theme.background} size={14} strokeWidth={3} />
                </View>
              ) : null}
            </View>
          </Press>
        );
      })}
    </ScrollView>
  );
};
