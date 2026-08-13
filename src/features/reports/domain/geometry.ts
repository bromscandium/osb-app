export interface Box {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Slice {
  start: number;
  end: number;
  share: number;
}

const TAU = Math.PI * 2;

/**
 * Where a value sits between the smallest and the largest, from zero at the
 * bottom to one at the top. A row of equal values sits at the top rather than
 * collapsing to nothing, which is what a bare division by the range would do.
 */
export const scaleOf = (values: readonly number[]) => {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const span = high - low;

  return (value: number): number => (span === 0 ? 0 : (value - low) / span);
};

export const barsIn = (
  values: readonly number[],
  box: Box,
  gap = 0.25,
): { x: number; y: number; width: number; height: number }[] => {
  if (values.length === 0) return [];

  const scale = scaleOf(values);
  const step = box.width / values.length;
  const width = Math.max(1, step * (1 - gap));
  const zero = box.height * (1 - scale(0));

  return values.map((value, index) => {
    const top = box.height * (1 - scale(value));

    return {
      x: index * step + (step - width) / 2,
      y: Math.min(top, zero),
      width,
      height: Math.max(1, Math.abs(zero - top)),
    };
  });
};

export const pointsIn = (values: readonly number[], box: Box): Point[] => {
  if (values.length === 0) return [];
  if (values.length === 1) {
    return [{ x: box.width / 2, y: box.height / 2 }];
  }

  const scale = scaleOf(values);
  const step = box.width / (values.length - 1);

  return values.map((value, index) => ({
    x: index * step,
    y: box.height * (1 - scale(value)),
  }));
};

export const pathThrough = (points: readonly Point[]): string =>
  points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(' ');

export const slicesOf = (values: readonly number[]): Slice[] => {
  const total = values.reduce((sum, value) => sum + Math.abs(value), 0);
  if (total === 0) return [];

  let angle = -Math.PI / 2;

  return values.map((value) => {
    const share = Math.abs(value) / total;
    const start = angle;

    angle += share * TAU;

    return { start, end: angle, share };
  });
};

export const arcPath = (
  slice: Slice,
  radius: number,
  thickness: number,
): string => {
  const inner = radius - thickness;
  const sweep = slice.end - slice.start >= Math.PI ? 1 : 0;

  const at = (angle: number, distance: number): Point => ({
    x: radius + Math.cos(angle) * distance,
    y: radius + Math.sin(angle) * distance,
  });

  const outerStart = at(slice.start, radius);
  const outerEnd = at(slice.end, radius);
  const innerEnd = at(slice.end, inner);
  const innerStart = at(slice.start, inner);

  return [
    `M${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A${radius} ${radius} 0 ${sweep} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A${inner} ${inner} 0 ${sweep} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
};
