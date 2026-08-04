import { Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import {
  colorVisionModes,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';
import { AccentGrid } from '@/features/appearance/AccentGrid';
import { TabSettings } from '@/features/appearance/TabSettings';
import { ThemePreview } from '@/features/appearance/ThemePreview';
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
    customHue,
    visibleTabs,
    setThemeMode,
    setFontScale,
    setUseSystemFontScale,
    setAccent,
    setSaturation,
    setColorVision,
    setSurfaceMode,
    setCustomHue,
    setVisibleTabs,
  } = usePreferencesStore();

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.appearance')}
    >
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

        <CustomSection
          title={t('appearance.accent')}
          hint={accent === 'custom' ? t('appearance.customHueHint') : undefined}
        >
          <View className="pt-2">
            <AccentGrid
              scheme={scheme}
              accent={accent}
              customHue={customHue}
              label={(name) => t(`appearance.accents.${name}`)}
              onSelectAccent={(value) => void setAccent(value)}
              onSelectHue={(hue) => void setCustomHue(hue)}
            />
          </View>
        </CustomSection>

        <CustomSection
          title={t('appearance.tabs')}
          hint={t('appearance.tabsHint')}
        >
          <View className="pt-1">
            <TabSettings
              visible={visibleTabs}
              onChange={(tabs) => void setVisibleTabs(tabs)}
            />
          </View>
        </CustomSection>

        <CustomSection title={t('appearance.preview')}>
          <View className="pt-2">
            <ThemePreview />
          </View>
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
    </DrawerScreen>
  );
};

export default AppearanceScreen;
