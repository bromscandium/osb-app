import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { LAYOUT } from '@/lib/spacing';
import { cn } from '@/lib/utils';

export type ToastTone = 'default' | 'destructive';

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

export const useToast = (): Show => useContext(ToastContext);

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<Toast | null>(null);
  const [progress] = useState(() => new Animated.Value(0));

  const show = useCallback<Show>((message, tone = 'default') => {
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
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [48, 0],
                }),
              },
            ],
          }}
          className={cn('items-end', LAYOUT.screenX)}
        >
          <View className="rounded-full border border-border bg-card px-4 py-2.5">
            <Text
              variant="caption"
              tone={toast.tone === 'destructive' ? 'destructive' : 'default'}
            >
              {toast.message}
            </Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
};
