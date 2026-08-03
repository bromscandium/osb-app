import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';
import { accentPairFor, type ResolvedScheme } from '@/lib/theme/build';
import { accentNames, customHues, type AccentName } from '@/lib/theme/palettes';
import { cn } from '@/lib/utils';

interface Props {
  scheme: ResolvedScheme;
  accent: AccentName;
  customHue: number;
  label: (accent: AccentName) => string;
  onSelectAccent: (accent: AccentName) => void;
  onSelectHue: (hue: number) => void;
}

export const AccentGrid = ({
  scheme,
  accent,
  customHue,
  label,
  onSelectAccent,
  onSelectHue,
}: Props) => {
  const theme = useTheme();

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-2">
        {accentNames.map((name) => {
          const active = name === accent;
          const swatch = accentPairFor(name, scheme, customHue).primary;

          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label(name)}
              onPress={() => onSelectAccent(name)}
              className={cn(
                'flex-row items-center gap-2 rounded-full border px-3 py-2 active:opacity-70',
                active ? 'border-primary bg-secondary' : 'border-border',
              )}
            >
              <View
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: swatch }}
              />
              <Text variant="label" tone={active ? 'primary' : 'default'}>
                {label(name)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {accent === 'custom' ? (
        <View className="flex-row flex-wrap gap-2">
          {customHues().map((hue) => {
            const active = Math.round(hue) === Math.round(customHue);

            return (
              <Pressable
                key={hue}
                accessibilityRole="button"
                accessibilityLabel={String(Math.round(hue))}
                accessibilityState={{ selected: active }}
                onPress={() => onSelectHue(hue)}
                className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
                style={{
                  backgroundColor: accentPairFor('custom', scheme, hue).accent,
                }}
              >
                {active ? (
                  <Check color={theme.background} size={16} strokeWidth={3} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};
