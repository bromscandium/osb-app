export interface Hsl {
  h: number;
  s: number;
  l: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const hexToHsl = (hex: string): Hsl => {
  const normalised = hex.replace('#', '');
  const r = parseInt(normalised.slice(0, 2), 16) / 255;
  const g = parseInt(normalised.slice(2, 4), 16) / 255;
  const b = parseInt(normalised.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) return { h: 0, s: 0, l: l * 100 };

  const s = delta / (1 - Math.abs(2 * l - 1));

  let h: number;
  if (max === r) h = ((g - b) / delta) % 6;
  else if (max === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;

  return { h: (h * 60 + 360) % 360, s: s * 100, l: l * 100 };
};

type Rgb = readonly [number, number, number];

const SECTORS: readonly ((c: number, x: number) => Rgb)[] = [
  (c, x) => [c, x, 0],
  (c, x) => [x, c, 0],
  (c, x) => [0, c, x],
  (c, x) => [0, x, c],
  (c, x) => [x, 0, c],
  (c, x) => [c, 0, x],
];

const LAST_SECTOR = 5;

const sectorOf = (h: number): number =>
  h < 360 ? Math.max(0, Math.floor(h / 60)) : LAST_SECTOR;

export const hslToHex = ({ h, s, l }: Hsl): string => {
  const saturation = clamp(s, 0, 100) / 100;
  const lightness = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lightness - c / 2;

  const toRgb = SECTORS[sectorOf(h)];
  const [r, g, b]: Rgb = toRgb ? toRgb(c, x) : [c, 0, x];

  const toHex = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r ?? 0)}${toHex(g ?? 0)}${toHex(b ?? 0)}`;
};

export const adjustSaturation = (hex: string, factor: number): string => {
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, s: hsl.s * factor });
};
