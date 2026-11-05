import type { LucideProps } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

const MARK =
  'M3.375 3.375v17.25h17.25V3.375H3.375zM0 0h24v24H0V0zm5.25 18.225 9.15-12.45h4.35L9.6 18.225H5.25z';

export const DeutscheBank = ({ size = 24, color = '#000' }: LucideProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={MARK} fill={String(color)} />
  </Svg>
);
