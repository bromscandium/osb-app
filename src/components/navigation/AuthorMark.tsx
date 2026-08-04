import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/lib/theme';

interface Props {
  size?: number;
}

export const AuthorMark = ({ size = 28 }: Props) => {
  const theme = useTheme();

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={20} fill={theme.muted} />
      <Circle cx={20} cy={16} r={6} fill={theme.mutedForeground} />
      <Path
        d="M8 36c0-6.6 5.4-12 12-12s12 5.4 12 12z"
        fill={theme.mutedForeground}
      />
    </Svg>
  );
};
