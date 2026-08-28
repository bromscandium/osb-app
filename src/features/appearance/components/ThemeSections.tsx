import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { OptionList } from '@/components/choice/OptionList';
import { TimeField } from '@/components/fields/TimeField';
import { Section } from '@/components/rows/Section';
import { useResolvedScheme } from '@/lib/theme';
import {
  colorVisionModes,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';
import { themeModes, useAppearanceStore } from '@/store/appearance';
import {
  asClock,
  minutesOf,
} from '@/features/appearance/domain/theme-schedule';
import { AccentGrid } from './AccentGrid';

export const ThemeSections = () => {
  const { t, i18n } = useTranslation();
  const scheme = useResolvedScheme();

  const {
    themeMode,
    darkFrom,
    darkTo,
    surfaceMode,
    saturation,
    colorVision,
    accent,
    customHue,
    customSaturation,
    customLightness,
    setThemeMode,
    setDarkWindow,
    setSurfaceMode,
    setSaturation,
    setColorVision,
    setAccent,
    setCustomHue,
    setCustomShade,
  } = useAppearanceStore();

  return (
    <>
      <Section title={t('settings.theme')} hint={t('appearance.themeHint')}>
        <OptionList
          selected={themeMode}
          onSelect={(value) => void setThemeMode(value)}
          options={themeModes.map((mode) => ({
            value: mode,
            label: t(`appearance.theme.${mode}`),
          }))}
        />

        {themeMode === 'schedule' ? (
          <View className="gap-3 py-2">
            <TimeField
              label={t('appearance.darkFrom')}
              value={asClock(darkFrom)}
              locale={i18n.language}
              nowLabel={t('common.now')}
              closeLabel={t('common.close')}
              saveLabel={t('common.save')}
              onChange={(iso) =>
                void setDarkWindow(minutesOf(new Date(iso)), darkTo)
              }
            />

            <TimeField
              label={t('appearance.darkTo')}
              value={asClock(darkTo)}
              locale={i18n.language}
              nowLabel={t('common.now')}
              closeLabel={t('common.close')}
              saveLabel={t('common.save')}
              onChange={(iso) =>
                void setDarkWindow(darkFrom, minutesOf(new Date(iso)))
              }
            />
          </View>
        ) : null}
      </Section>

      <Section
        title={t('appearance.surface')}
        hint={t('appearance.surfaceHint')}
      >
        <OptionList
          selected={surfaceMode}
          onSelect={(value) => void setSurfaceMode(value)}
          options={surfaceModes.map((mode) => ({
            value: mode,
            label: t(`appearance.surfaces.${mode}`),
          }))}
        />
      </Section>

      <Section
        title={t('appearance.saturation')}
        hint={t('appearance.saturationHint')}
      >
        <OptionList
          selected={saturation}
          onSelect={(value) => void setSaturation(value)}
          options={saturationLevels.map((level) => ({
            value: level,
            label: t(`appearance.saturations.${level}`),
          }))}
        />
      </Section>

      <Section
        title={t('appearance.accent')}
        hint={
          accent === 'custom'
            ? t('appearance.customHueHint')
            : t('appearance.accentHint')
        }
      >
        <AccentGrid
          scheme={scheme}
          accent={accent}
          customHue={customHue}
          customSaturation={customSaturation}
          customLightness={customLightness}
          label={(name) => t(`appearance.accents.${name}`)}
          onSelectAccent={(value) => void setAccent(value)}
          onSelectHue={(hue) => void setCustomHue(hue)}
          onSelectShade={(s, l) => void setCustomShade(s, l)}
        />
      </Section>

      <Section
        title={t('appearance.colorVision')}
        hint={t('appearance.colorVisionHint')}
      >
        <OptionList
          selected={colorVision}
          onSelect={(value) => void setColorVision(value)}
          options={colorVisionModes.map((mode) => ({
            value: mode,
            label: t(`appearance.colorVisions.${mode}`),
          }))}
        />
      </Section>
    </>
  );
};
