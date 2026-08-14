import Svg, { Path } from 'react-native-svg';

import { arcPath, slicesOf } from '@/features/reports/domain/geometry';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';

interface Slice {
  name: string;
  color: string | null;
  total: number;
}

interface Props {
  data: Slice[];
  size?: number;
  thickness?: number;
}

export const CategoryRing = ({ data, size = 148, thickness = 22 }: Props) => {
  const radius = size / 2;
  const slices = slicesOf(data.map((entry) => entry.total));

  return (
    <Svg width={size} height={size}>
      {slices.map((slice, index) => {
        const entry = data[index];
        if (!entry) return null;

        return (
          <Path
            key={entry.name}
            d={arcPath(slice, radius, thickness)}
            fill={
              isEntityColor(entry.color)
                ? entry.color
                : colorForName(entry.name)
            }
          />
        );
      })}
    </Svg>
  );
};
