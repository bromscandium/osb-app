import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

const FADE_IN = 200;
const FADE_OUT = 140;

/**
 * The one modal presentation in the app: a centred dialog that grows with its
 * content up to a cap, over a backdrop that fades rather than cutting.
 *
 * There is deliberately no bottom sheet variant any more. A half-height panel
 * holding a four-item list was mostly empty space, and maintaining two
 * presentations meant two sets of sizing and keyboard edge cases.
 */
export const CustomOverlay = ({
  visible,
  onClose,
  children,
  className,
}: Props) => {
  // useState, not useRef: the value is read during render to build the
  // interpolations, and reading a ref there is not allowed.
  const [progress] = useState(() => new Animated.Value(0));

  // Percentage heights need a parent with a resolved height, which the
  // animated wrapper does not have. Pixels always resolve.
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? FADE_IN : FADE_OUT,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, progress]);

  const contentStyle = {
    opacity: progress,
    transform: [
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1">
        <Animated.View
          style={[{ position: 'absolute', inset: 0 }, { opacity: progress }]}
          className="bg-black/60"
        />

        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            className="flex-1 items-center justify-center px-5"
            onPress={onClose}
          >
            <Animated.View style={contentStyle} className="w-full">
              <Pressable
                onPress={(event) => event.stopPropagation()}
                style={{ maxHeight: height * 0.8 - insets.top - insets.bottom }}
                className={cn(
                  'w-full rounded-xl border border-border bg-card p-4',
                  className,
                )}
              >
                {children}
              </Pressable>
            </Animated.View>
          </Pressable>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
