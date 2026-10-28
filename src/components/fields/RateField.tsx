import { useState } from 'react';
import { View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { SquareButton } from '@/components/ui/SquareButton';
import { Text } from '@/components/ui/Text';
import { invertText } from '@/features/transactions/domain/rate-fields';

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

const rateHint = ({
  hint,
  from,
  to,
  hintFor,
  inverted,
}: Pick<Props, 'hint' | 'from' | 'to' | 'hintFor'> & {
  inverted: boolean;
}): string | undefined => {
  if (!hintFor || !from || !to) return hint;

  return inverted ? hintFor(to, from) : hintFor(from, to);
};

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
  swapLabel = '',
}: Props) => {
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
          <SquareButton
            icon="ArrowLeftRight"
            label={swapLabel}
            side={44}
            onPress={flip}
          />
        ) : null}

        <SquareButton
          icon="RefreshCw"
          label={fetchLabel}
          side={44}
          onPress={onFetch}
        />
      </View>

      <Text variant="caption">
        {rateHint({ hint, from, to, hintFor, inverted })}
      </Text>
    </View>
  );
};
