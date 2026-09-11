import { useEffect } from 'react';
import { Canvas, Path, Skia } from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { arcPath, slicesOf } from '@/features/reports/domain/geometry';
import {
  colorForName,
  isEntityColor,
} from '@/features/appearance/domain/entity-colors';

interface Slice {
  name: string;
  color: string | null;
  total: number;
}

interface Props {
  data: Slice[];
  size?: number;
  thickness?: number;
}

const SWEEP_MS = 620;
const STEP_MS = 70;

export const CategoryRing = ({ data, size = 148, thickness = 22 }: Props) => {
  const radius = size / 2;
  const slices = slicesOf(data.map((entry) => entry.total));
  const drawn = useSharedValue(0);
  const spread = data.length;

  useEffect(() => {
    drawn.value = 0;
    drawn.value = withTiming(1, {
      duration: SWEEP_MS + STEP_MS * spread,
      easing: Easing.out(Easing.cubic),
    });
  }, [drawn, spread]);

  return (
    <Canvas style={{ width: size, height: size }}>
      {slices.map((slice, index) => {
        const entry = data[index];
        if (!entry) return null;

        const held = Skia.Path.MakeFromSVGString(
          arcPath(slice, radius, thickness),
        );

        if (!held) return null;

        return (
          <RingSlice
            key={entry.name}
            path={held}
            at={index}
            of={spread}
            drawn={drawn}
            color={
              isEntityColor(entry.color)
                ? entry.color
                : colorForName(entry.name)
            }
          />
        );
      })}
    </Canvas>
  );
};

interface SliceProps {
  path: ReturnType<typeof Skia.Path.Make>;
  at: number;
  of: number;
  drawn: ReturnType<typeof useSharedValue<number>>;
  color: string;
}

const RingSlice = ({ path, at, of, drawn, color }: SliceProps) => {
  const shown = useDerivedValue(() => {
    const starts = of <= 1 ? 0 : at / of;
    const held = (drawn.value - starts) / Math.max(0.0001, 1 - starts);

    return Math.min(1, Math.max(0, held));
  });

  return <Path path={path} color={color} start={0} end={shown} />;
};
