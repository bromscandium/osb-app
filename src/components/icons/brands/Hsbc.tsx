import type { LucideProps } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

const MARK =
  'm24 12.007-5.996 5.997V5.996L24 12.007zm-5.996-6.01H6.01l5.996 6.01 5.997-6.01zM0 12.006l6.01 5.997V5.996L0 12.007zm6.01 5.997h11.994l-5.997-5.997-5.996 5.997z';

export const Hsbc = ({ size = 24, color = '#000' }: LucideProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={MARK} fill={String(color)} />
  </Svg>
);
