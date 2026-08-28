export interface DarkWindow {
  from: number;
  to: number;
}

export const DEFAULT_DARK_WINDOW: DarkWindow = { from: 20 * 60, to: 7 * 60 };

const DAY = 24 * 60;

export const minutesOf = (at: Date): number =>
  at.getHours() * 60 + at.getMinutes();

export const readMinutes = (
  stored: string | null,
  fallback: number,
): number => {
  if (!stored) return fallback;

  const held = Math.trunc(Number(stored));

  return Number.isFinite(held) && held >= 0 && held < DAY ? held : fallback;
};

export const darkAt = (at: Date, window: DarkWindow): boolean => {
  const now = minutesOf(at);

  if (window.from === window.to) return false;
  if (window.from < window.to) return now >= window.from && now < window.to;

  return now >= window.from || now < window.to;
};

export const asClock = (minutes: number): string => {
  const held = new Date();
  held.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);

  return held.toISOString();
};
