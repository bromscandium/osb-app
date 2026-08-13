import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { invertText } from '@/features/transactions/domain/rate-fields';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  value: string;
  placeholder: string;
  fetchLabel: string;
  onChange: (value: string) => void;
  onFetch: () => void;
  hint?: string;
  from?: string;
  to?: string;
  hintFor?: (from: string, to: string) => string;
  swapLabel?: string;
}

export const RateField = ({
  label,
  value,
  placeholder,
  fetchLabel,
  onChange,
  onFetch,
  hint,
  from,
  to,
  hintFor,
  swapLabel,
}: Props) => {
  const theme = useTheme();
  const [flipped, setFlipped] = useState(false);
  const [draft, setDraft] = useState(value);
  const [pushed, setPushed] = useState(value);

  const swappable = Boolean(from && to && hintFor);
  const inverted = swappable && flipped;

  if (pushed !== value) {
    setPushed(value);
    setDraft(inverted ? invertText(value) : value);
  }

  const shown = swappable ? draft : value;

  const write = (text: string) => {
    setDraft(text);

    const stored = inverted ? invertText(text) : text;
    setPushed(stored);
    onChange(stored);
  };

  const flip = () => {
    setFlipped(!flipped);
    setDraft(inverted ? value : invertText(value));
  };

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <View className="flex-row items-center gap-2">
        <Input
          className="flex-1"
          value={shown}
          onChangeText={write}
          placeholder={placeholder}
          keyboardType="decimal-pad"
        />

        {swappable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={swapLabel}
            onPress={flip}
            className="h-11 w-11 items-center justify-center rounded-lg border border-border active:opacity-70"
          >
            <Icon name="ArrowLeftRight" color={theme.foreground} size={18} />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={fetchLabel}
          onPress={onFetch}
          className="h-11 w-11 items-center justify-center rounded-lg border border-border active:opacity-70"
        >
          <Icon name="RefreshCw" color={theme.foreground} size={18} />
        </Pressable>
      </View>

      <Text variant="caption">
        {hintFor && from && to
          ? inverted
            ? hintFor(to, from)
            : hintFor(from, to)
          : hint}
      </Text>
    </View>
  );
};
