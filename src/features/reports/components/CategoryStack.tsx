import { Pressable, View } from 'react-native';

import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';

const BAR_HEIGHT = 28;
const LEAST_SHARE = 0.015;

export interface StackSlice {
  key: string;
  name: string;
  color: string | null;
  total: number;
}

interface Props {
  data: readonly StackSlice[];
  chosen: string | null;
  onPick: (key: string) => void;
}

export const CategoryStack = ({ data, chosen, onPick }: Props) => {
  const whole = data.reduce((sum, slice) => sum + Math.abs(slice.total), 0);

  if (whole === 0) return null;

  return (
    <View
      className="flex-row overflow-hidden rounded-lg"
      style={{ height: BAR_HEIGHT }}
    >
      {data.map((slice) => {
        const share = Math.max(LEAST_SHARE, Math.abs(slice.total) / whole);
        const paint = isEntityColor(slice.color)
          ? slice.color
          : colorForName(slice.name);

        return (
          <Pressable
            key={slice.key}
            accessibilityRole="button"
            accessibilityLabel={slice.name}
            accessibilityState={{ selected: slice.key === chosen }}
            onPress={() => onPick(slice.key)}
            style={{
              flexGrow: share,
              flexBasis: 0,
              backgroundColor: paint,
              opacity: chosen === null || chosen === slice.key ? 1 : 0.4,
            }}
          />
        );
      })}
    </View>
  );
};
