import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useUiScale } from '@/hooks/useSquare';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Loader } from '@/components/feedback/Loader';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
  listening: boolean;
  hearing: boolean;
  shown: boolean;
  onPress: () => void;
}

const BEAT = 700;
const SIDE = 52;
const SLIDE = 180;

export const MicButton = ({
  label,
  listening,
  hearing,
  shown,
  onPress,
}: Props) => {
  const theme = useTheme();
  const scale = useUiScale();
  const [pulse] = useState(() => new Animated.Value(0));
  const [room] = useState(() => new Animated.Value(shown ? 1 : 0));

  useEffect(() => {
    const sliding = Animated.timing(room, {
      toValue: shown ? 1 : 0,
      duration: SLIDE,
      easing: Easing.out(Easing.poly(3)),
      useNativeDriver: false,
    });

    sliding.start();

    return () => sliding.stop();
  }, [shown, room]);

  useEffect(() => {
    if (!listening) {
      pulse.setValue(0);
      return;
    }

    const beat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: BEAT,
          easing: Easing.inOut(Easing.poly(2)),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: BEAT,
          easing: Easing.inOut(Easing.poly(2)),
          useNativeDriver: true,
        }),
      ]),
    );

    beat.start();

    return () => beat.stop();
  }, [listening, pulse]);

  const side = Math.round(SIDE * scale);

  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      style={{
        width: room.interpolate({ inputRange: [0, 1], outputRange: [0, side] }),
        opacity: room,
        overflow: 'hidden',
      }}
    >
      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: listening }}
        disabled={hearing}
        onPress={onPress}
        style={{ width: side, height: side }}
        className={cn(
          'items-center justify-center rounded-lg border border-input active:opacity-70',
          listening && 'border-primary bg-secondary',
          hearing && 'opacity-60',
        )}
      >
        {hearing ? (
          <Loader size={20} />
        ) : (
          <Animated.View
            style={{
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.25],
                  }),
                },
              ],
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0.55],
              }),
            }}
          >
            <Icon
              name="Mic"
              size={20}
              color={listening ? theme.primary : theme.mutedForeground}
            />
          </Animated.View>
        )}
      </Press>
    </Animated.View>
  );
};
