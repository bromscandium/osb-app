import { readSetting } from '@/lib/db/repositories/settings';
import { accentPairFor } from '@/lib/theme/build';
import {
  accentNames,
  DEFAULT_CUSTOM_HUE,
  normaliseHue,
  type AccentName,
} from '@/lib/theme/palettes';

export const ON_ACCENT = '#0A0A0A';

const known = (value: string | null): AccentName =>
  value !== null && (accentNames as readonly string[]).includes(value)
    ? (value as AccentName)
    : 'teal';

export const widgetAccent = async (): Promise<string> => {
  const [accent, hue, saturation, lightness] = await Promise.all([
    readSetting('preferences.accent'),
    readSetting('preferences.customHue'),
    readSetting('preferences.customSaturation'),
    readSetting('preferences.customLightness'),
  ]);

  return accentPairFor(known(accent), 'dark', {
    hue: hue ? normaliseHue(Number(hue)) : DEFAULT_CUSTOM_HUE,
    saturation: saturation ? Number(saturation) : undefined,
    lightness: lightness ? Number(lightness) : undefined,
  }).accent;
};
