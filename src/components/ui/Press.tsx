import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const Squeezable = Animated.createAnimatedComponent(Pressable);

const DOWN = {
  duration: 140,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};
const UP = { damping: 26, stiffness: 180, mass: 0.9 };

const SCALE = 0.975;
const DIM = 0.78;

interface Props extends PressableProps {
  style?: StyleProp<ViewStyle>;
  scale?: number;
  dim?: number;
}

export const Press = ({
  scale = SCALE,
  dim = DIM,
  style,
  onPressIn,
  onPressOut,
  disabled,
  children,
  ...props
}: Props) => {
  const held = useSharedValue(0);

  const pressing = useAnimatedStyle(() => ({
    opacity: 1 - held.value * (1 - dim),
    transform: [{ scale: 1 - held.value * (1 - scale) }],
  }));

  return (
    <Squeezable
      disabled={disabled}
      onPressIn={(event) => {
        held.value = withTiming(1, DOWN);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        held.value = withSpring(0, UP);
        onPressOut?.(event);
      }}
      style={[style, pressing]}
      {...props}
    >
      {children}
    </Squeezable>
  );
};
