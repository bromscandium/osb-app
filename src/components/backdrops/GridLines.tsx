import { StyleSheet } from 'react-native';
import { Defs, Path, Pattern, Rect, Svg } from 'react-native-svg';

interface Props {
  color: string;
  spacing?: number;
  width?: number;
  opacity?: number;
}

export const GridLines = ({
  color,
  spacing = 28,
  width = 0.5,
  opacity = 0.25,
}: Props) => (
  <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <Pattern
        id="grid-lines"
        width={spacing}
        height={spacing}
        patternUnits="userSpaceOnUse"
      >
        <Path
          d={`M ${spacing} 0 L 0 0 0 ${spacing}`}
          fill="none"
          stroke={color}
          strokeWidth={width}
        />
      </Pattern>
    </Defs>

    <Rect
      width="100%"
      height="100%"
      fill="url(#grid-lines)"
      opacity={opacity}
    />
  </Svg>
);
