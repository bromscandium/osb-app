import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import { useTheme, type Palette } from '@/lib/theme';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { useNoticeUi } from '@/store/notices';

export type ToastTone = 'success' | 'error' | 'info';

interface Toast {
  message: string;
  tone: ToastTone;
}

type Show = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<Show>(() => undefined);

const VISIBLE_FOR = 2600;
const FROM_TOP = 8;
const ARRIVES_FROM = -28;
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

  const confirmations = useNoticeUi((state) => state.confirmations);

  const show = useCallback<Show>(
    (message, tone = 'info') => {
      if (tone !== 'error' && !confirmations) return;

      setWaiting((held) =>
        held.length > 0 && held[0]?.message === message
          ? held
          : [...held, { message, tone }].slice(-MOST_WAITING),
      );
    },
    [confirmations],
  );

  const toast = waiting[0] ?? null;

  const leave = useCallback(() => {
    Animated.timing(progress, {
      toValue: 0,
      duration: LEAVES_IN,
      easing: Easing.in((value) => Easing.cubic(value)),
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
      easing: Easing.out((value) => Easing.cubic(value)),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(leave, VISIBLE_FOR);

    return () => clearTimeout(timer);
  }, [toast, progress, leave]);

  return (
    <ToastContext.Provider value={show}>
      {children}

      {toast ? (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: insets.top + FROM_TOP,
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [ARRIVES_FROM, 0],
                }),
              },
            ],
          }}
          className={cn('items-center', LAYOUT.screenX)}
        >
          <Press
            accessibilityRole="alert"
            accessibilityLabel={toast.message}
            onPress={leave}
            className={cn(
              'max-w-full flex-row items-center rounded-full px-4 py-2.5',
              LAYOUT.inlineGap,
            )}
            style={{
              backgroundColor: TONE_COLOURS[toast.tone](theme),
              elevation: 8,
            }}
          >
            <Icon
              name={TONE_ICONS[toast.tone]}
              size={17}
              color={theme.onColor}
              strokeWidth={2.2}
            />

            <View className="flex-shrink">
              <Text
                variant="label"
                numberOfLines={4}
                style={{ color: theme.onColor }}
              >
                {toast.message}
              </Text>
            </View>
          </Press>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
};
