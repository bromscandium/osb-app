import Svg, { Rect } from 'react-native-svg';

import { useTheme } from '@/lib/theme';

const BARS = [
  { translateX: 270, translateY: 560, height: 216 },
  { translateX: 456, translateY: 440, height: 336 },
  { translateX: 642, translateY: 290, height: 486 },
];

interface Props {
  size?: number;
  color?: string;
}

export const BrandMark = ({ size = 28, color }: Props) => {
  const theme = useTheme();

  return (
    <Svg width={size} height={size} viewBox="270 290 484 486">
      {BARS.map((bar) => (
        <Rect
          key={bar.translateX}
          transform={[
            { translateX: bar.translateX },
            { translateY: bar.translateY },
          ]}
          width={112}
          height={bar.height}
          rx={56}
          fill={color ?? theme.primary}
        />
      ))}
    </Svg>
  );
};
