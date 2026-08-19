import Svg, { Path } from 'react-native-svg';

import { Icon } from '@/components/icons/Icon';
import { CURRENCY_MARKS, MARK_BY_CURRENCY } from './marks';

interface Props {
  code: string;
  size?: number;
  color: string;
}

export const CurrencyMark = ({ code, size = 18, color }: Props) => {
  const name = code ? MARK_BY_CURRENCY[code.toUpperCase()] : undefined;
  const paths = name ? CURRENCY_MARKS[name] : undefined;

  if (!paths) return <Icon name="Banknote" size={size} color={color} />;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {paths.map((drawn) => (
        <Path
          key={drawn}
          d={drawn}
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
};
