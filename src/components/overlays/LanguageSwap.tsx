import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Loader } from '@/components/feedback/Loader';
import { useLanguageSwap } from '@/store/language-swap';

const FADE = {
  duration: 260,
  easing: Easing.bezier(0.32, 0.72, 0, 1),
};

export const LanguageSwap = () => {
  const swapping = useLanguageSwap((state) => state.swapping);
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withTiming(swapping ? 1 : 0, FADE);
  }, [shown, swapping]);

  const fading = useAnimatedStyle(() => ({
    opacity: shown.value,
    pointerEvents: shown.value > 0 ? 'auto' : 'none',
  }));

  return (
    <Animated.View
      className="absolute inset-0 items-center justify-center bg-background"
      style={fading}
    >
      <View>
        <Loader size={48} />
      </View>
    </Animated.View>
  );
};
