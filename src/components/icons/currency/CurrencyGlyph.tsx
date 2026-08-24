import Svg, { Path } from 'react-native-svg';

import { CURRENCY_MARKS, type CurrencyIconName } from './marks';

interface Props {
  name: CurrencyIconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export const CurrencyGlyph = ({
  name,
  size = 18,
  color,
  strokeWidth = 2,
}: Props) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {(CURRENCY_MARKS[name] as readonly string[]).map((drawn) => (
      <Path
        key={drawn}
        d={drawn}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ))}
  </Svg>
);
