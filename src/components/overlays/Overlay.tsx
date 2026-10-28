import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/cn';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { LAYOUT, SPACE } from '@/config/spacing';
import { useLockUi } from '@/store/lock-ui';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  anchor?: 'center' | 'bottom';
  className?: string;
}

const FADE_IN = 280;
const FADE_OUT = 180;
const RISE = 28;
const CENTRED_SHARE = 0.66;
const BOTTOM_SHARE = 0.82;

const PLACEMENTS: Record<
  NonNullable<Props['anchor']>,
  { share: number; outer: string; frame: string; padded: boolean }
> = {
  bottom: {
    share: BOTTOM_SHARE,
    outer: 'justify-end',
    frame: 'rounded-t-xl border-b-0',
    padded: true,
  },
  center: {
    share: CENTRED_SHARE,
    outer: `items-center justify-center ${LAYOUT.screenX}`,
    frame: 'rounded-xl',
    padded: false,
  },
};

export const Overlay = ({
  visible,
  onClose,
  children,
  anchor = 'center',
  className,
}: Props) => {
  const [progress] = useState(() => new Animated.Value(0));
  const away = useLockUi((state) => state.locked);
  const [mounted, setMounted] = useState(visible);
  const [shown, setShown] = useState(children);

  if (visible && !mounted) setMounted(true);
  if (visible && children !== shown) setShown(children);

  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();

  const placement = PLACEMENTS[anchor];
  const share = placement.share;
  const standing = height * share - insets.top - insets.bottom;

  const free = Animated.subtract(
    height - insets.top - insets.bottom - SPACE.section,
    keyboard,
  );

  const room = free.interpolate({
    inputRange: [0, standing],
    outputRange: [0, standing],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? FADE_IN : FADE_OUT,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    });

    const run = () => {
      animation.start(({ finished }) => {
        if (finished && !visible) setMounted(false);
      });
    };

    if (!visible) {
      run();

      return () => animation.stop();
    }

    let outer = 0;
    const inner = requestAnimationFrame(() => {
      outer = requestAnimationFrame(run);
    });

    return () => {
      cancelAnimationFrame(inner);
      cancelAnimationFrame(outer);
      animation.stop();
    };
  }, [visible, progress]);

  const contentStyle = {
    opacity: progress,
    transform: [
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [RISE, 0],
        }),
      },
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.98, 1],
        }),
      },
    ],
  };

  return (
    <Modal
      visible={mounted && !away}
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

        <View className="flex-1">
          <Pressable
            className={cn('flex-1', placement.outer)}
            onPress={onClose}
          >
            <Animated.View style={contentStyle} className="w-full">
              <Animated.View
                style={{ maxHeight: room, marginBottom: keyboard }}
                className="w-full overflow-hidden"
              >
                <Pressable
                  onPress={(event) => event.stopPropagation()}
                  style={{
                    flexShrink: 1,
                    paddingBottom: placement.padded
                      ? insets.bottom + SPACE.section
                      : undefined,
                  }}
                  className={cn(
                    'w-full border border-border bg-card p-4',
                    placement.frame,
                    className,
                  )}
                >
                  {shown}
                </Pressable>
              </Animated.View>
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
