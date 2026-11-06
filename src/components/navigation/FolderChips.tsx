import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  ScrollView,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { definitionFor } from '@/config/tab-config';
import {
  centredScroll,
  chipLayout,
  hiddenEdges,
} from '@/features/navigation/domain/chip-layout';
import { useTheme } from '@/lib/theme';
import { useUiScale } from '@/hooks/useSquare';
import type { Position } from '@/store/tabs';

export const FOLDER_CHIPS_HEIGHT = 48;

const CHIP_PADDING = 16;
const SHADE_WIDTH = 32;
const SHADE_DEPTH = 0.3;

interface Props {
  folders: readonly string[];
  active: string;
  position: Position | null;
  onPick: (name: string) => void;
}

const Shade = ({ side, height }: { side: 'start' | 'end'; height: number }) => {
  const theme = useTheme();
  const id = `folder-shade-${side}`;
  const [from, to] = side === 'start' ? [SHADE_DEPTH, 0] : [0, SHADE_DEPTH];

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        width: SHADE_WIDTH,
        height,
        [side === 'start' ? 'left' : 'right']: 0,
      }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={theme.shade} stopOpacity={from} />
            <Stop offset="1" stopColor={theme.shade} stopOpacity={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
};

const useNaturalWidths = (count: number) => {
  const [natural, setNatural] = useState<number[]>([]);

  const measure = (at: number, width: number) =>
    setNatural((current) => {
      if (Math.abs((current[at] ?? 0) - width) < 1) return current;

      const next = Array.from({ length: count }, (_, i) => current[i] ?? 0);
      next[at] = width;

      return next;
    });

  const ready = natural.length === count && natural.every((one) => one > 0);

  return { natural, measure, ready };
};

export const FolderChips = ({ folders, active, position, onPick }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const [span, setSpan] = useState(0);
  const [scrolled, setScrolled] = useState(0);
  const HEIGHT = Math.round(FOLDER_CHIPS_HEIGHT * useUiScale());

  const shown = folders.flatMap((name) => {
    const definition = definitionFor(name);

    return definition ? [{ name, label: t(definition.labelKey) }] : [];
  });
  const { natural, measure, ready } = useNaturalWidths(shown.length);

  const layout = useMemo(
    () =>
      chipLayout(
        ready ? natural : Array.from({ length: shown.length }, () => 0),
        span,
      ),
    [natural, ready, shown.length, span],
  );
  const at = Math.max(
    0,
    shown.findIndex((one) => one.name === active),
  );

  useEffect(() => {
    if (layout.fits) return;

    scroll.current?.scrollTo({ x: centredScroll(layout, at, span) });
  }, [layout, at, span]);

  const count = Math.max(1, shown.length);
  const steps = shown.map((_one, i) => i + 1);
  const place = (values: readonly number[], fallback: number) =>
    position && count > 1
      ? position.interpolate({
          inputRange: steps,
          outputRange: [...values],
          extrapolate: 'clamp',
        })
      : fallback;

  const slide = place(layout.offsets, layout.offsets[at] ?? 0);
  const stretch = place(layout.widths, layout.widths[at] ?? 0);
  const edges = layout.fits
    ? { start: false, end: false }
    : hiddenEdges(scrolled, layout.total, span);

  return (
    <View
      onLayout={(event) => setSpan(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      <ScrollView
        horizontal
        pointerEvents="none"
        style={{ position: 'absolute', opacity: 0, height: 0 }}
      >
        {shown.map((one, i) => (
          <View
            key={one.name}
            style={{ paddingHorizontal: CHIP_PADDING }}
            onLayout={(event) => measure(i, event.nativeEvent.layout.width)}
          >
            <Text variant="label" numberOfLines={1}>
              {one.label}
            </Text>
          </View>
        ))}
      </ScrollView>

      <ScrollView
        ref={scroll}
        horizontal
        scrollEnabled={!layout.fits}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.x)}
      >
        {span > 0 && ready ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: 1,
              height: HEIGHT,
              backgroundColor: `${theme.primary}1F`,
              transformOrigin: 'left',
              transform: [{ translateX: slide }, { scaleX: stretch }],
            }}
          />
        ) : null}

        {shown.map((one, i) => {
          const chosen = one.name === active;

          return (
            <Press
              key={one.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: chosen }}
              onPress={() => onPick(one.name)}
              className="justify-center"
              style={{
                height: HEIGHT,
                width: layout.widths[i] || undefined,
                paddingHorizontal: layout.fits ? 4 : CHIP_PADDING,
              }}
            >
              <Text
                variant="label"
                numberOfLines={layout.fits ? 2 : 1}
                className="text-center"
                tone={chosen ? 'primary' : 'muted'}
              >
                {one.label}
              </Text>
            </Press>
          );
        })}
      </ScrollView>

      {edges.start ? <Shade side="start" height={HEIGHT} /> : null}
      {edges.end ? <Shade side="end" height={HEIGHT} /> : null}
    </View>
  );
};
