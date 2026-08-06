import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';

interface Props {
  rates: [string, number][];
  emptyHint: string;
}

const readable = (rate: number): string =>
  rate < 0.01 ? rate.toPrecision(4) : rate.toFixed(4);

export const RateList = ({ rates, emptyHint }: Props) => {
  if (rates.length === 0) return <Text variant="caption">{emptyHint}</Text>;

  return (
    <View>
      {rates.map(([code, rate]) => (
        <View key={code} className={`flex-row items-center ${LAYOUT.rowY}`}>
          <Text className="flex-1">{code}</Text>
          <Text variant="caption">{readable(rate)}</Text>
        </View>
      ))}
    </View>
  );
};
