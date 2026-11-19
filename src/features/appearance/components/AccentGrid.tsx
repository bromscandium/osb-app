import Check from 'lucide-react-native/icons/check';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import {
  customAccentPair,
  accentPairFor,
  type ResolvedScheme,
} from '@/lib/theme/build';
import { accentNames, customHues, type AccentName } from '@/lib/theme/palettes';
import { cn } from '@/lib/cn';

const SATURATION_STEPS = [10, 25, 40, 55, 70, 85, 100];
const LIGHTNESS_STEPS = [22, 32, 42, 52, 62, 72];

interface Props {
  scheme: ResolvedScheme;
  accent: AccentName;
  customHue: number;
  customSaturation: number;
  customLightness: number;
  label: (accent: AccentName) => string;
  onSelectAccent: (accent: AccentName) => void;
  onSelectHue: (hue: number) => void;
  onSelectShade: (saturation: number, lightness: number) => void;
}

export const AccentGrid = ({
  scheme,
  accent,
  customHue,
  customSaturation,
  customLightness,
  label,
  onSelectAccent,
  onSelectHue,
  onSelectShade,
}: Props) => {
  const theme = useTheme();

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-2">
        {accentNames.map((name) => {
          const active = name === accent;
          const swatch = accentPairFor(name, scheme, {
            hue: customHue,
          }).primary;

          return (
            <Press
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
            </Press>
          );
        })}
      </View>

      {accent === 'custom' ? (
        <View className="gap-3">
          <View className="flex-row flex-wrap gap-2">
            {customHues().map((hue) => {
              const active = Math.round(hue) === Math.round(customHue);

              return (
                <Press
                  key={hue}
                  accessibilityRole="button"
                  accessibilityLabel={String(Math.round(hue))}
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectHue(hue)}
                  className="h-9 w-9 items-center justify-center rounded-full active:opacity-70"
                  style={{
                    backgroundColor: accentPairFor('custom', scheme, { hue })
                      .accent,
                  }}
                >
                  {active ? (
                    <Check color={theme.background} size={16} strokeWidth={3} />
                  ) : null}
                </Press>
              );
            })}
          </View>

          <View className="gap-1">
            {LIGHTNESS_STEPS.map((lightness) => (
              <View key={lightness} className="flex-row gap-1">
                {SATURATION_STEPS.map((saturation) => {
                  const swatch = customAccentPair(
                    customHue,
                    scheme,
                    saturation,
                    lightness,
                  ).primary;

                  const active =
                    saturation === customSaturation &&
                    lightness === customLightness;

                  return (
                    <Press
                      key={`${saturation}-${lightness}`}
                      accessibilityRole="button"
                      accessibilityLabel={swatch}
                      accessibilityState={{ selected: active }}
                      onPress={() => onSelectShade(saturation, lightness)}
                      className="h-8 flex-1 items-center justify-center rounded-md active:opacity-70"
                      style={{ backgroundColor: swatch }}
                    >
                      {active ? (
                        <Check
                          color={theme.background}
                          size={14}
                          strokeWidth={3}
                        />
                      ) : null}
                    </Press>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
};
