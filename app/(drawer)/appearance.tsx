import { Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import {
  ACCENTS,
  accentNames,
  colorVisionModes,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
} from '@/lib/theme/typography';
import { themeModes, usePreferencesStore } from '@/store/preferences';

const AppearanceScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useResolvedScheme();
  const {
    themeMode,
    fontScale,
    useSystemFontScale,
    accent,
    saturation,
    colorVision,
    surfaceMode,
    setThemeMode,
    setFontScale,
    setUseSystemFontScale,
    setAccent,
    setSaturation,
    setColorVision,
    setSurfaceMode,
  } = usePreferencesStore();

  return (
    <Screen scroll className="px-4 py-4">
      <View className="gap-4">
        <CustomSection title={t('settings.theme')}>
          <CustomOptionList
            selected={themeMode}
            onSelect={(value) => void setThemeMode(value)}
            options={themeModes.map((mode) => ({
              value: mode,
              label: t(`appearance.theme.${mode}`),
            }))}
          />
        </CustomSection>

        <CustomSection title={t('appearance.accent')}>
          <CustomOptionList
            selected={accent}
            onSelect={(value) => void setAccent(value)}
            options={accentNames.map((name) => ({
              value: name,
              label: t(`appearance.accents.${name}`),
              swatch: ACCENTS[name][scheme].primary,
            }))}
          />
        </CustomSection>

        <CustomSection
          title={t('appearance.surface')}
          hint={t('appearance.surfaceHint')}
        >
          <CustomOptionList
            selected={surfaceMode}
            onSelect={(value) => void setSurfaceMode(value)}
            options={surfaceModes.map((mode) => ({
              value: mode,
              label: t(`appearance.surfaces.${mode}`),
            }))}
          />
        </CustomSection>

        <CustomSection title={t('appearance.saturation')}>
          <CustomOptionList
            selected={saturation}
            onSelect={(value) => void setSaturation(value)}
            options={saturationLevels.map((level) => ({
              value: level,
              label: t(`appearance.saturations.${level}`),
            }))}
          />
        </CustomSection>

        <CustomSection
          title={t('appearance.colorVision')}
          hint={t('appearance.colorVisionHint')}
        >
          <CustomOptionList
            selected={colorVision}
            onSelect={(value) => void setColorVision(value)}
            options={colorVisionModes.map((mode) => ({
              value: mode,
              label: t(`appearance.colorVisions.${mode}`),
            }))}
          />
          <View className="mt-2 flex-row gap-4">
            <Text tone="income">+ 1 250.00</Text>
            <Text tone="expense">- 342.60</Text>
            <Text tone="transfer">→ 500.00</Text>
          </View>
        </CustomSection>

        <CustomSection title={t('appearance.textSize')}>
          <CustomToggleRow
            label={t('appearance.useSystemTextSize')}
            hint={t('appearance.useSystemTextSizeHint')}
            value={useSystemFontScale}
            onValueChange={(value) => {
              void setUseSystemFontScale(value);
            }}
          />

          <View className="flex-row items-center gap-4 py-2">
            <Button
              size="icon"
              variant="outline"
              accessibilityLabel={t('appearance.decrease')}
              disabled={useSystemFontScale || fontScale <= FONT_SCALE_MIN}
              onPress={() => void setFontScale(fontScale - FONT_SCALE_STEP)}
            >
              <Minus color={theme.foreground} size={18} />
            </Button>

            <View className="flex-1 items-center">
              <Text variant="heading">{Math.round(fontScale * 100)}%</Text>
            </View>

            <Button
              size="icon"
              variant="outline"
              accessibilityLabel={t('appearance.increase')}
              disabled={useSystemFontScale || fontScale >= FONT_SCALE_MAX}
              onPress={() => void setFontScale(fontScale + FONT_SCALE_STEP)}
            >
              <Plus color={theme.foreground} size={18} />
            </Button>
          </View>

          <View className="rounded-lg border border-border p-3">
            <Text variant="caption">{t('appearance.preview')}</Text>
            <Text variant="heading">{t('appearance.previewHeading')}</Text>
            <Text>{t('appearance.previewBody')}</Text>
          </View>
        </CustomSection>
      </View>
    </Screen>
  );
};

export default AppearanceScreen;
