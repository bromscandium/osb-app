import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Animated, Easing, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { useTheme, type Palette } from '@/lib/theme';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';

export type ToastTone = 'success' | 'error' | 'info';

interface Toast {
  message: string;
  tone: ToastTone;
}

type Show = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<Show>(() => undefined);

const VISIBLE_FOR = 2600;
const HEADER_HEIGHT = 64;
const BELOW_HEADER = 12;
const ARRIVES_FROM = 40;
const ARRIVES_IN = 180;
const LEAVES_IN = 200;
const MOST_WAITING = 3;

const TONE_COLOURS: Record<ToastTone, (palette: Palette) => string> = {
  success: (palette) => palette.income,
  error: (palette) => palette.destructive,
  info: (palette) => palette.warning,
};

const TONE_ICONS: Record<ToastTone, IconName> = {
  success: 'Check',
  error: 'Ban',
  info: 'Info',
};

export const useToast = (): Show => useContext(ToastContext);

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [waiting, setWaiting] = useState<Toast[]>([]);
  const [progress] = useState(() => new Animated.Value(0));

  const show = useCallback<Show>((message, tone = 'info') => {
    setWaiting((held) =>
      held.length > 0 && held[0]?.message === message
        ? held
        : [...held, { message, tone }].slice(-MOST_WAITING),
    );
  }, []);

  const toast = waiting[0] ?? null;

  const leave = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: LEAVES_IN,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setWaiting((held) => held.slice(1));
    });
  }, [progress]);

  useEffect(() => {
    if (!toast) return;

    progress.setValue(0);

    Animated.timing(progress, {
      toValue: 1,
      duration: ARRIVES_IN,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(leave, VISIBLE_FOR);

    return () => clearTimeout(timer);
  }, [toast, progress, leave]);

  return (
    <ToastContext.Provider value={show}>
      {children}

      {toast ? (
        <Modal
          visible
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="none"
          onRequestClose={leave}
        >
          <Animated.View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: insets.top + HEADER_HEIGHT + BELOW_HEADER,
              opacity: progress,
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [ARRIVES_FROM, 0],
                  }),
                },
              ],
            }}
            className={cn('items-end', LAYOUT.screenX)}
          >
            <Pressable
              accessibilityRole="alert"
              accessibilityLabel={toast.message}
              onPress={leave}
              className={cn(
                'max-w-full flex-row items-center rounded-2xl border bg-card px-4 py-2.5',
                LAYOUT.inlineGap,
              )}
              style={{ borderColor: TONE_COLOURS[toast.tone](theme) }}
            >
              <Icon
                name={TONE_ICONS[toast.tone]}
                size={16}
                color={TONE_COLOURS[toast.tone](theme)}
              />

              <View className="flex-shrink">
                <Text
                  variant="caption"
                  numberOfLines={4}
                  style={{ color: TONE_COLOURS[toast.tone](theme) }}
                >
                  {toast.message}
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        </Modal>
      ) : null}
    </ToastContext.Provider>
  );
};
