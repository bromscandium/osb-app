import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { bottomRow, PAD_ROWS, type PadKey } from '../domain/keypad';

interface Props {
  biometrics: boolean;
  disabled: boolean;
  eraseLabel: string;
  biometricsLabel: string;
  onKey: (key: PadKey) => void;
}

const KEY_SIZE = 72;

export const PinPad = ({
  biometrics,
  disabled,
  eraseLabel,
  biometricsLabel,
  onKey,
}: Props) => {
  const theme = useTheme();

  const key = (value: PadKey) => {
    if (value === '') return <View key="gap" style={{ width: KEY_SIZE }} />;

    const icon = value === 'erase' ? 'Delete' : 'Fingerprint';
    const label = value === 'erase' ? eraseLabel : biometricsLabel;
    const glyph = value === 'erase' || value === 'biometrics';

    return (
      <Press
        key={value}
        accessibilityRole="button"
        accessibilityLabel={glyph ? label : value}
        disabled={disabled}
        onPress={() => onKey(value)}
        style={{ width: KEY_SIZE, height: KEY_SIZE }}
        className="items-center justify-center rounded-full border border-border active:opacity-60"
      >
        {glyph ? (
          <Icon name={icon} color={theme.foreground} size={24} />
        ) : (
          <Text variant="heading">{value}</Text>
        )}
      </Press>
    );
  };

  return (
    <View className="gap-3">
      {[...PAD_ROWS, bottomRow(biometrics)].map((row, index) => (
        <View key={index} className="flex-row justify-between gap-3">
          {row.map(key)}
        </View>
      ))}
    </View>
  );
};
