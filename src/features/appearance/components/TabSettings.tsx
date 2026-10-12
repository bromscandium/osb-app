import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icons/Icon';
import type { IconName } from '@/components/icons/names';
import { Press } from '@/components/ui/Press';
import { Choice } from '@/components/ui/Choice';
import { Text } from '@/components/ui/Text';
import { moveTab } from '@/config/tab-config';
import { useTheme } from '@/lib/theme';

export interface TabEntry {
  name: string;
  label: string;
  icon: IconName;
}

interface Props {
  entries: readonly TabEntry[];
  visible: string[];
  onChange: (tabs: string[]) => void;
  canHide: (name: string, visible: readonly string[]) => boolean;
  canShow: (visible: readonly string[]) => boolean;
}

const ROW = 48;
const HOLD_MS = 180;

export const TabSettings = ({
  entries,
  visible,
  onChange,
  canHide,
  canShow,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const [held, setHeld] = useState<string | null>(null);
  const [dragged, setDragged] = useState<string[] | null>(null);

  const lift = useSharedValue(0);
  const slid = useSharedValue(0);
  const base = useSharedValue<string[]>([]);

  const live = dragged ?? visible;

  const place = useCallback(
    (name: string, delta: number) => {
      setDragged(moveTab(base.value, name, delta));
    },
    [base],
  );

  const settle = useCallback(() => {
    setHeld(null);

    setDragged((order) => {
      if (order) onChange(order);

      return null;
    });
  }, [onChange]);

  const ordered = [
    ...live,
    ...entries.map((tab) => tab.name).filter((name) => !live.includes(name)),
  ];

  const dragOf = (name: string, order: readonly string[]) =>
    Gesture.Pan()
      .activateAfterLongPress(HOLD_MS)
      .onStart(() => {
        slid.value = 0;
        lift.value = 0;
        base.value = [...order];
        scheduleOnRN(setHeld, name);
      })
      .onUpdate((event) => {
        const room = event.translationY - slid.value * ROW;
        const at = base.value.indexOf(name) + slid.value;

        if (room > ROW / 2 && at < order.length - 1) {
          slid.value += 1;
          scheduleOnRN(place, name, slid.value);
        } else if (room < -ROW / 2 && at > 0) {
          slid.value -= 1;
          scheduleOnRN(place, name, slid.value);
        }

        lift.value = event.translationY - slid.value * ROW;
      })
      .onFinalize(() => {
        lift.value = withTiming(0, { duration: 120 });
        scheduleOnRN(settle);
      });

  return (
    <View>
      {ordered.map((name) => {
        const definition = entries.find((tab) => tab.name === name);
        if (!definition) return null;

        const on = live.includes(name);
        const switchEnabled = on ? canHide(name, live) : canShow(live);

        return (
          <TabRow
            key={name}
            label={definition.label}
            icon={definition.icon}
            shown={on}
            dragging={held === name}
            lift={lift}
            gesture={on ? dragOf(name, live) : Gesture.Pan()}
            draggable={on && live.length > 1}
            dragLabel={t('appearance.reorder')}
            checkable={switchEnabled}
            theme={theme}
            onToggle={() =>
              onChange(
                on ? live.filter((tab) => tab !== name) : [...live, name],
              )
            }
          />
        );
      })}
    </View>
  );
};

interface RowProps {
  label: string;
  icon: IconName;
  shown: boolean;
  dragging: boolean;
  lift: ReturnType<typeof useSharedValue<number>>;
  gesture: ReturnType<typeof Gesture.Pan>;
  draggable: boolean;
  dragLabel: string;
  checkable: boolean;
  theme: ReturnType<typeof useTheme>;
  onToggle: () => void;
}

const TabRow = ({
  label,
  icon,
  shown,
  dragging,
  lift,
  gesture,
  draggable,
  dragLabel,
  checkable,
  theme,
  onToggle,
}: RowProps) => {
  const float = useAnimatedStyle(() =>
    dragging
      ? { transform: [{ translateY: lift.value }], zIndex: 2, opacity: 0.95 }
      : {},
  );

  return (
    <Reanimated.View style={float}>
      <View className="flex-row items-center gap-3" style={{ height: ROW }}>
        {draggable ? (
          <GestureDetector gesture={gesture}>
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={dragLabel}
              className="h-9 w-7 items-center justify-center"
            >
              <GripVertical size={18} color={theme.mutedForeground} />
            </View>
          </GestureDetector>
        ) : (
          <View className="h-9 w-7" />
        )}

        <Icon
          name={icon}
          size={20}
          strokeWidth={1.75}
          color={shown ? theme.foreground : theme.mutedForeground}
        />

        <Text className="flex-1" tone={shown ? 'default' : 'muted'}>
          {label}
        </Text>

        <Press
          accessibilityRole="checkbox"
          accessibilityLabel={label}
          accessibilityState={{ checked: shown, disabled: !checkable }}
          disabled={!checkable}
          onPress={onToggle}
          className="h-9 w-9 items-center justify-center"
        >
          <Choice checked={shown} disabled={!checkable} />
        </Press>
      </View>
    </Reanimated.View>
  );
};
