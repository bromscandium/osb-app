import { Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { CustomOverlay } from '@/components/customs/CustomOverlay';
import { CustomOptionList } from '@/components/customs/CustomOptionList';
import { CustomSection } from '@/components/customs/CustomSection';
import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { LAYOUT } from '@/lib/spacing';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Text } from '@/components/ui/text';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import {
  colorVisionModes,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';
import { AccentGrid } from '@/features/appearance/AccentGrid';
import { AppIconField } from '@/features/appearance/AppIconField';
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
    customSaturation,
    customLightness,
    setCustomShade,
    setVisibleTabs,
    keepDrawerOpen,
    setKeepDrawerOpen,
    appIcon,
    setAppIcon,
  } = usePreferencesStore();

  const [previewOpen, setPreviewOpen] = useState(false);
  const previewHeight = useWindowDimensions().height * 0.62;

  return (
    <DrawerScreen
      scroll
      className={LAYOUT.screen}
      title={t('settings.appearance')}
    >
      <View className="gap-4">
        <CustomSection
          title={t('settings.theme')}
          hint={t('appearance.themeHint')}
        >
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

        <CustomSection
          title={t('appearance.saturation')}
          hint={t('appearance.saturationHint')}
        >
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
        </CustomSection>

        <CustomSection
          title={t('appearance.appIcon')}
          hint={t('appearance.appIconHint')}
        >
          <AppIconField
            value={appIcon}
            onChange={(name) => void setAppIcon(name)}
          />
        </CustomSection>

        <CustomSection
          title={t('appearance.drawer')}
          hint={t('appearance.drawerHint')}
        >
          <CustomToggleRow
            label={t('appearance.keepDrawerOpen')}
            hint={t('appearance.keepDrawerOpenHint')}
            value={keepDrawerOpen}
            onValueChange={(value) => void setKeepDrawerOpen(value)}
          />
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

        <CustomSection
          title={t('appearance.textSize')}
          hint={t('appearance.textSizeHint')}
        >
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
        </CustomSection>

        <CustomSection
          title={t('appearance.preview')}
          hint={t('appearance.previewHint')}
        >
          <Button
            variant="outline"
            label={t('appearance.openPreview')}
            onPress={() => setPreviewOpen(true)}
          />
        </CustomSection>
      </View>

      <CustomOverlay
        visible={previewOpen}
        onClose={() => setPreviewOpen(false)}
      >
        <ScrollView style={{ height: previewHeight }}>
          <ThemePreview />
        </ScrollView>
        <View className="pt-3">
          <Button
            variant="outline"
            label={t('common.close')}
            onPress={() => setPreviewOpen(false)}
          />
        </View>
      </CustomOverlay>
    </DrawerScreen>
  );
};

export default AppearanceScreen;
