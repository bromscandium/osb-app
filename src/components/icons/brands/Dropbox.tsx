import type { LucideProps } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

const MARK =
  'M6 1.807L0 5.629l6 3.822 6.001-3.822L6 1.807zM18 1.807l-6 3.822 6 3.822 6-3.822-6-3.822zM0 13.274l6 3.822 6.001-3.822L6 9.452l-6 3.822zM18 9.452l-6 3.822 6 3.822 6-3.822-6-3.822zM6 18.371l6.001 3.822 6-3.822-6-3.822L6 18.371z';

export const Dropbox = ({ size = 24, color = '#000' }: LucideProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={MARK} fill={String(color)} />
  </Svg>
);
