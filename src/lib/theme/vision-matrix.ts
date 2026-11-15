import type { ColorVisionMode } from './palettes';

type Matrix3 = readonly (readonly number[])[];

const at = (matrix: Matrix3, row: number, column: number): number =>
  matrix[row]?.[column] ?? 0;

const SIMULATED: Record<'protanopia' | 'deuteranopia' | 'tritanopia', Matrix3> =
  {
    protanopia: [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
    deuteranopia: [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.01182, 0.04294, 0.968881],
    ],
    tritanopia: [
      [1.255528, -0.076749, -0.178779],
      [-0.078411, 0.930809, 0.147602],
      [0.004733, 0.691367, 0.3039],
    ],
  };

const RED_GREEN_SHIFT: Matrix3 = [
  [0, 0, 0],
  [0.7, 1, 0],
  [0.7, 0, 1],
];

const BLUE_SHIFT: Matrix3 = [
  [1, 0, 0.7],
  [0, 1, 0.7],
  [0, 0, 0],
];

const LUMA = [0.2126, 0.7152, 0.0722] as const;

const identity = (row: number, column: number): number =>
  row === column ? 1 : 0;

const times = (a: Matrix3, b: Matrix3, row: number, column: number): number =>
  [0, 1, 2].reduce((sum, k) => sum + at(a, row, k) * at(b, k, column), 0);

const corrected = (simulated: Matrix3, shift: Matrix3): number[][] => {
  const lost = [0, 1, 2].map((row) =>
    [0, 1, 2].map(
      (column) => identity(row, column) - at(simulated, row, column),
    ),
  );

  return [0, 1, 2].map((row) =>
    [0, 1, 2].map(
      (column) => identity(row, column) + times(shift, lost, row, column),
    ),
  );
};

const asColorMatrix = (rows: readonly (readonly number[])[]): number[] =>
  rows.flatMap((row) => [...row, 0, 0]).concat([0, 0, 0, 1, 0]);

export const visionMatrix = (mode: ColorVisionMode): number[] | null => {
  if (mode === 'default') return null;

  if (mode === 'achromatopsia') return asColorMatrix([LUMA, LUMA, LUMA]);

  const shift = mode === 'tritanopia' ? BLUE_SHIFT : RED_GREEN_SHIFT;

  return asColorMatrix(corrected(SIMULATED[mode], shift));
};
