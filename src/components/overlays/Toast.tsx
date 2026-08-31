import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
const HEADER_CENTRE = 38;
const TOAST_HEIGHT = 38;
const LEAVE_IN = 200;
const ARRIVES_FROM = 16;

const TONE_COLOURS: Record<ToastTone, (palette: Palette) => string> = {
  success: (palette) => palette.income,
  error: (palette) => palette.destructive,
  info: (palette) => palette.warning,
};

export const useToast = (): Show => useContext(ToastContext);

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [toast, setToast] = useState<Toast | null>(null);
  const [progress] = useState(() => new Animated.Value(0));

  const show = useCallback<Show>((message, tone = 'info') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;

    Animated.timing(progress, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(progress, {
        toValue: 0,
        duration: LEAVE_IN,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setToast(null);
      });
    }, VISIBLE_FOR);

    return () => clearTimeout(timer);
  }, [toast, progress]);

  return (
    <ToastContext.Provider value={show}>
      {children}

      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: insets.top + HEADER_CENTRE - TOAST_HEIGHT / 2,
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-(TOAST_HEIGHT + ARRIVES_FROM), 0],
                }),
              },
            ],
          }}
          className={cn('items-center', LAYOUT.screenX)}
        >
          <View
            className="max-w-full rounded-2xl border bg-card px-4 py-2.5"
            style={{ borderColor: TONE_COLOURS[toast.tone](theme) }}
          >
            <Text
              variant="caption"
              numberOfLines={4}
              style={{ color: TONE_COLOURS[toast.tone](theme) }}
            >
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
};
