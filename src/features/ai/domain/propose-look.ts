import {
  accentNames,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';

import { argOneOf, changed, type Builder } from './proposal-kit';
import type { ToolCall } from './tools';

export const LOOK_THEMES = ['system', 'light', 'dark'] as const;

export const LOOK_ACCENTS = accentNames.filter(
  (name) => name !== 'custom' && name !== 'system',
);

export interface LookWanted {
  theme: (typeof LOOK_THEMES)[number] | null;
  accent: (typeof LOOK_ACCENTS)[number] | null;
  saturation: (typeof saturationLevels)[number] | null;
  surface: (typeof surfaceModes)[number] | null;
}

export const lookWanted = (call: ToolCall): LookWanted => ({
  theme: argOneOf(call, 'theme', LOOK_THEMES),
  accent: argOneOf(call, 'accent', LOOK_ACCENTS),
  saturation: argOneOf(call, 'saturation', saturationLevels),
  surface: argOneOf(call, 'surface', surfaceModes),
});

const key = (prefix: string, value: string | null): string | null =>
  value === null ? null : `${prefix}.${value}`;

export const restyled: Builder = (call, ledger) => {
  const wanted = lookWanted(call);
  const held = ledger.look;

  const changes = [
    ...changed(
      'ai.changes.theme',
      key('appearance.theme', held.theme),
      key('appearance.theme', wanted.theme),
      { keys: true },
    ),
    ...changed(
      'appearance.accent',
      key('appearance.accents', held.accent),
      key('appearance.accents', wanted.accent),
      { keys: true },
    ),
    ...changed(
      'appearance.saturation',
      key('appearance.saturations', held.saturation),
      key('appearance.saturations', wanted.saturation),
      { keys: true },
    ),
    ...changed(
      'appearance.surface',
      key('appearance.surfaces', held.surface),
      key('appearance.surfaces', wanted.surface),
      { keys: true },
    ),
  ];

  return changes.length > 0 ? { title: '', changes } : null;
};
