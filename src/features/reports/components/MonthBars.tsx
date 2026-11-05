import Svg, { Rect } from 'react-native-svg';

import { barsIn } from '@/features/reports/domain/geometry';
import { useTheme } from '@/lib/theme';

interface Props {
  earned: number[];
  spent: number[];
  height?: number;
  width: number;
}

export const MonthBars = ({ earned, spent, width, height = 140 }: Props) => {
  const theme = useTheme();

  const box = { width, height };
  const paired = earned.flatMap((value, index) => [value, spent[index] ?? 0]);
  const bars = barsIn(paired, box, 0.35);

  return (
    <Svg width={width} height={height}>
      {bars.map((bar, index) => (
        <Rect
          key={index}
          transform={[{ translateX: bar.x }, { translateY: bar.y }]}
          width={bar.width}
          height={bar.height}
          rx={2}
          fill={index % 2 === 0 ? theme.income : theme.expense}
        />
      ))}
    </Svg>
  );
};
