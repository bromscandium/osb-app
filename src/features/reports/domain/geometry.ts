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

const FULL = Math.PI * 2;

const at = (angle: number, distance: number, centre: number): Point => ({
  x: centre + Math.cos(angle) * distance,
  y: centre + Math.sin(angle) * distance,
});

const place = (point: Point): string =>
  `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;

/**
 * A sweep of a full turn ends where it began, and SVG draws nothing at all for
 * such an arc. A ring of one category is exactly that, so a whole circle is
 * drawn as two half turns instead.
 */
export const arcPath = (
  slice: Slice,
  radius: number,
  thickness: number,
): string => {
  const inner = radius - thickness;
  const swept = slice.end - slice.start;
  const half = slice.start + Math.PI;

  if (swept >= FULL - 0.0001) {
    return [
      `M${place(at(slice.start, radius, radius))}`,
      `A${radius} ${radius} 0 1 1 ${place(at(half, radius, radius))}`,
      `A${radius} ${radius} 0 1 1 ${place(at(slice.start, radius, radius))}`,
      `M${place(at(slice.start, inner, radius))}`,
      `A${inner} ${inner} 0 1 0 ${place(at(half, inner, radius))}`,
      `A${inner} ${inner} 0 1 0 ${place(at(slice.start, inner, radius))}`,
      'Z',
    ].join(' ');
  }

  const large = swept >= Math.PI ? 1 : 0;

  return [
    `M${place(at(slice.start, radius, radius))}`,
    `A${radius} ${radius} 0 ${large} 1 ${place(at(slice.end, radius, radius))}`,
    `L${place(at(slice.end, inner, radius))}`,
    `A${inner} ${inner} 0 ${large} 0 ${place(at(slice.start, inner, radius))}`,
    'Z',
  ].join(' ');
};
