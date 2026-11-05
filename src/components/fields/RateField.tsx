import { useState } from 'react';
import { View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { SquareButton } from '@/components/ui/SquareButton';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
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

const pairOf = (
  from: string | undefined,
  to: string | undefined,
  swappable: boolean,
  inverted: boolean,
): [string, string] | null => {
  if (!swappable || !from || !to) return null;

  return inverted ? [to, from] : [from, to];
};

const RateLabel = ({
  label,
  pair,
}: {
  label: string;
  pair: [string, string] | null;
}) => {
  const theme = useTheme();

  if (!pair) return <Text variant="label">{label}</Text>;

  return (
    <View className="flex-row items-center gap-1.5">
      <Text variant="label">{pair[0]}</Text>
      <Icon name="ArrowLeftRight" size={14} color={theme.mutedForeground} />
      <Text variant="label">{pair[1]}</Text>
    </View>
  );
};

const RateHint = ({ hint }: { hint: string | undefined }) =>
  hint ? <Text variant="caption">{hint}</Text> : null;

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
      <RateLabel label={label} pair={pairOf(from, to, swappable, inverted)} />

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
            side={52}
            look="field"
            onPress={flip}
          />
        ) : null}

        <SquareButton
          icon="RefreshCw"
          label={fetchLabel}
          side={52}
          look="field"
          onPress={onFetch}
        />
      </View>

      <RateHint hint={swappable ? undefined : hint} />
    </View>
  );
};
