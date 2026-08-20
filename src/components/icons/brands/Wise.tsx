import type { LucideProps } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

const MARK =
  'M6.488 7.469 0 15.05h11.585l1.301-3.576H7.922l3.033-3.507.01-.092L8.993 4.48h8.873l-6.878 18.925h4.706L24 .595H2.543l3.945 6.874Z';

export const Wise = ({ size = 24, color = '#000' }: LucideProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={MARK} fill={String(color)} />
  </Svg>
);
