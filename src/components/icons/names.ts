export const ICON_NAMES = [
  'Bot',
  'CalendarDays',
  'ChartPie',
  'DatabaseBackup',
  'FileUp',
  'Globe',
  'Info',
  'Landmark',
  'Palette',
  'Plus',
  'Receipt',
  'Settings',
  'Shapes',
  'ShieldCheck',
  'Tags',
  'Target',
  'Wallet',
] as const;

export type IconName = (typeof ICON_NAMES)[number];
