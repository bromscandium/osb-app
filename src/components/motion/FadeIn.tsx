import type { ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
} from 'react-native-reanimated';

interface Props {
  children: React.ReactNode;
  from?: number;
  duration?: number;
  delay?: number;
  style?: ViewStyle;
}

const EASE = Easing.bezier(0.22, 1, 0.36, 1);

export const FadeIn = ({
  children,
  from = 12,
  duration = 340,
  delay = 0,
  style,
}: Props) => (
  <Animated.View
    style={style}
    entering={FadeInDown.withInitialValues({
      opacity: 0,
      transform: [{ translateY: from }],
    })
      .duration(duration)
      .delay(delay)
      .easing(EASE)}
    layout={LinearTransition.duration(260).easing(EASE)}
  >
    {children}
  </Animated.View>
);
