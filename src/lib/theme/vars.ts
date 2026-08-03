import { hexToHsl } from './color';
import type { Palette } from './build';

const triple = (hex: string): string => {
  const { h, s, l } = hexToHsl(hex);
  return `${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%`;
};

const readableOn = (hex: string): string =>
  hexToHsl(hex).l > 60 ? '0 0% 8%' : '0 0% 100%';

export const paletteToVars = (palette: Palette): Record<string, string> => ({
  '--background': triple(palette.background),
  '--foreground': triple(palette.foreground),
  '--card': triple(palette.card),
  '--card-foreground': triple(palette.foreground),
  '--popover': triple(palette.cardElevated),
  '--popover-foreground': triple(palette.foreground),
  '--primary': triple(palette.primary),
  '--primary-foreground': readableOn(palette.primary),
  '--secondary': triple(palette.cardElevated),
  '--secondary-foreground': triple(palette.foreground),
  '--muted': triple(palette.muted),
  '--muted-foreground': triple(palette.mutedForeground),
  '--accent': triple(palette.accent),
  '--accent-foreground': readableOn(palette.accent),
  '--destructive': triple(palette.destructive),
  '--destructive-foreground': readableOn(palette.destructive),
  '--income': triple(palette.income),
  '--expense': triple(palette.expense),
  '--transfer': triple(palette.transfer),
  '--border': triple(palette.border),
  '--input': triple(palette.border),
  '--ring': triple(palette.accent),
});
