import { useId, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { hiddenEdges } from '@/features/navigation/domain/chip-layout';
import { useTheme } from '@/lib/theme';

const SHADE_WIDTH = 32;
const SHADE_DEPTH = 0.3;

interface ShadeProps {
  side: 'start' | 'end';
  strength: number;
}

export const EdgeShade = ({ side, strength }: ShadeProps) => {
  const theme = useTheme();
  const id = `edge-shade-${side}-${useId()}`;
  const [from, to] = side === 'start' ? [SHADE_DEPTH, 0] : [0, SHADE_DEPTH];

  if (strength <= 0) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: SHADE_WIDTH,
        opacity: strength,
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

export const ShadedRow = ({
  children,
  className,
  inset = 0,
}: {
  children: React.ReactNode;
  className?: string;
  inset?: number;
}) => {
  const [frame, setFrame] = useState(0);
  const [content, setContent] = useState(0);
  const [scrolled, setScrolled] = useState(0);
  const edges = hiddenEdges(scrolled, Math.max(content, frame), frame);

  return (
    <View className={className}>
      <ScrollView
        horizontal
        nestedScrollEnabled
        contentContainerStyle={{ paddingHorizontal: inset }}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onLayout={(event) => setFrame(event.nativeEvent.layout.width)}
        onContentSizeChange={(width) => setContent(width)}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.x)}
      >
        {children}
      </ScrollView>

      <EdgeShade side="start" strength={edges.start} />
      <EdgeShade side="end" strength={edges.end} />
    </View>
  );
};
