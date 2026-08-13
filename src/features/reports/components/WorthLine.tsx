import Svg, { Circle, Path } from 'react-native-svg';

import { pathThrough, pointsIn } from '@/features/reports/domain/geometry';
import { useTheme } from '@/lib/theme';

interface Props {
  values: number[];
  width: number;
  height?: number;
}

export const WorthLine = ({ values, width, height = 140 }: Props) => {
  const theme = useTheme();

  const inset = 6;
  const points = pointsIn(values, {
    width: width - inset * 2,
    height: height - inset * 2,
  }).map((point) => ({ x: point.x + inset, y: point.y + inset }));

  const last = points[points.length - 1];

  return (
    <Svg width={width} height={height}>
      <Path
        d={pathThrough(points)}
        stroke={theme.primary}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />

      {last ? (
        <Circle cx={last.x} cy={last.y} r={4} fill={theme.primary} />
      ) : null}
    </Svg>
  );
};
