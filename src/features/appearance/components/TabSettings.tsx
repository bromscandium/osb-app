import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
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

  const drag: DragShared = {
    slid,
    lift,
    base,
    hold: setHeld,
    place,
    settle,
  };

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
            name={name}
            order={live}
            drag={drag}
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

interface DragShared {
  slid: SharedValue<number>;
  lift: SharedValue<number>;
  base: SharedValue<string[]>;
  hold: (name: string) => void;
  place: (name: string, delta: number) => void;
  settle: () => void;
}

interface GripProps {
  name: string;
  order: readonly string[];
  drag: DragShared;
  label: string;
  color: string;
}

const DragGrip = ({ name, order, drag, label, color }: GripProps) => {
  const { slid, lift, base, hold, place, settle } = drag;

  const gesture = usePanGesture({
    activateAfterLongPress: HOLD_MS,
    onActivate: () => {
      'worklet';
      slid.set(0);
      lift.set(0);
      base.set([...order]);
      scheduleOnRN(hold, name);
    },
    onUpdate: (event) => {
      'worklet';
      const room = event.translationY - slid.get() * ROW;
      const at = base.get().indexOf(name) + slid.get();

      if (room > ROW / 2 && at < order.length - 1) {
        slid.set(slid.get() + 1);
        scheduleOnRN(place, name, slid.get());
      } else if (room < -ROW / 2 && at > 0) {
        slid.set(slid.get() - 1);
        scheduleOnRN(place, name, slid.get());
      }

      lift.set(event.translationY - slid.get() * ROW);
    },
    onFinalize: () => {
      'worklet';
      lift.set(withTiming(0, { duration: 120 }));
      scheduleOnRN(settle);
    },
  });

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        className="h-9 w-7 items-center justify-center"
      >
        <GripVertical size={18} color={color} />
      </View>
    </GestureDetector>
  );
};

interface RowProps {
  label: string;
  icon: IconName;
  shown: boolean;
  dragging: boolean;
  lift: SharedValue<number>;
  name: string;
  order: readonly string[];
  drag: DragShared;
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
  name,
  order,
  drag,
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
          <DragGrip
            name={name}
            order={order}
            drag={drag}
            label={dragLabel}
            color={theme.mutedForeground}
          />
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
