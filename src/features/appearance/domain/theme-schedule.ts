export interface LightWindow {
  from: number;
  to: number;
}

export const DEFAULT_LIGHT_WINDOW: LightWindow = { from: 7 * 60, to: 20 * 60 };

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

export const darkAt = (at: Date, window: LightWindow): boolean => {
  const now = minutesOf(at);

  if (window.from === window.to) return false;
  if (window.from < window.to) return now < window.from || now >= window.to;

  return now >= window.to && now < window.from;
};

export const asClock = (minutes: number): string => {
  const held = new Date();
  held.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);

  return held.toISOString();
};

export interface SchemeChoice {
  mode: 'system' | 'light' | 'dark' | 'schedule';
  system: string | null | undefined;
  window: LightWindow;
}

export const schemeFor = (
  { mode, system, window }: SchemeChoice,
  at: Date,
): 'light' | 'dark' => {
  if (mode === 'schedule') return darkAt(at, window) ? 'dark' : 'light';
  if (mode === 'system') return system === 'dark' ? 'dark' : 'light';

  return mode;
};
