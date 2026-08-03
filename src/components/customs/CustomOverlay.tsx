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

export const overlayVariants = ['sheet', 'dialog'] as const;
export type OverlayVariant = (typeof overlayVariants)[number];

interface Props {
  visible: boolean;
  variant?: OverlayVariant;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

const FADE_IN = 220;
const FADE_OUT = 160;

const SHEET_BOTTOM_PADDING = 16;

/**
 * The single dimmed-backdrop presentation in the app. A sheet rises from the
 * bottom and a dialog scales in, but both share one backdrop that fades rather
 * than appearing instantly — the abrupt cut was what made the old sheets feel
 * cheap next to the calendar.
 *
 * Safe-area padding for sheets is applied here, once, so no caller has to
 * remember it and no sheet ends up flush against the system navigation bar.
 */
export const CustomOverlay = ({
  visible,
  variant = 'sheet',
  onClose,
  children,
  className,
}: Props) => {
  // useState, not useRef: the value is read during render to build the
  // interpolations, which reading a ref there is not allowed to do.
  const [progress] = useState(() => new Animated.Value(0));

  // Percentage heights need a parent with a resolved height, which an
  // absolutely sized animated wrapper does not have. Pixels always resolve.
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const sheetBounds =
    variant === 'sheet'
      ? {
          minHeight: height * 0.55,
          maxHeight: height * 0.88,
          paddingBottom: insets.bottom + SHEET_BOTTOM_PADDING,
        }
      : undefined;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? FADE_IN : FADE_OUT,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, progress]);

  const backdropStyle = {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
  };

  const contentStyle =
    variant === 'sheet'
      ? {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [48, 0],
              }),
            },
          ],
        }
      : {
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
          style={[{ position: 'absolute', inset: 0 }, backdropStyle]}
          className="bg-black/60"
        />

        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            className={cn(
              'flex-1',
              variant === 'sheet'
                ? 'justify-end'
                : 'items-center justify-center px-6',
            )}
            onPress={onClose}
          >
            <Animated.View style={contentStyle} className="w-full">
              <Pressable
                onPress={(event) => event.stopPropagation()}
                style={sheetBounds}
                className={cn(
                  'border-border bg-card',
                  variant === 'sheet'
                    ? 'rounded-t-xl border-t px-4 pt-5'
                    : 'rounded-xl border p-4',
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
