import { Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OptionList } from '@/components/choice/OptionList';
import { PickerField } from '@/components/fields/PickerField';
import { Segmented } from '@/components/choice/Segmented';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import {
  availableTimeZones,
  clockFormats,
  dateFormats,
  deviceTimeZone,
  formatDate,
  SYSTEM_TIME_ZONE,
} from '@/lib/time/display';
import { Button } from '@/components/ui/Button';
import { useMemo, useState } from 'react';
import { Text } from '@/components/ui/Text';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import {
  colorVisionModes,
  saturationLevels,
  surfaceModes,
} from '@/lib/theme/palettes';
import { AccentGrid } from '@/features/appearance/components/AccentGrid';
import { AppIconField } from '@/features/appearance/components/AppIconField';
import { TabSettings } from '@/features/appearance/components/TabSettings';
import { ThemePreview } from '@/features/appearance/components/ThemePreview';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
} from '@/lib/theme/typography';
import { themeModes, useAppearanceStore } from '@/store/appearance';
import { useFormattingStore } from '@/store/formatting';
import { useNavigationStore } from '@/store/navigation';

const SAMPLE_DATE = new Date(2026, 2, 9);

const AppearanceScreen = () => {
  const { t, i18n } = useTranslation();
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
    customSaturation,
    customLightness,
    appIcon,
    setThemeMode,
    setFontScale,
    setUseSystemFontScale,
    setAccent,
    setSaturation,
    setColorVision,
    setSurfaceMode,
    setCustomHue,
    setCustomShade,
    setAppIcon,
  } = useAppearanceStore();

  const { clock, setClock, timeZone, setTimeZone, dateFormat, setDateFormat } =
    useFormattingStore();

  const { visibleTabs, setVisibleTabs, keepDrawerOpen, setKeepDrawerOpen } =
    useNavigationStore();

  const [previewOpen, setPreviewOpen] = useState(false);

  const dateFormatOptions = useMemo(
    () =>
      dateFormats.map((value) => ({
        value,
        label: t(`appearance.dateFormats.${value}`),
        hint: formatDate(SAMPLE_DATE, i18n.language, {
          clock: 'system',
          timeZone: SYSTEM_TIME_ZONE,
          dateFormat: value,
        }),
      })),
    [i18n.language, t],
  );

  const timeZoneOptions = useMemo(
    () => [
      {
        value: SYSTEM_TIME_ZONE,
        label: t('appearance.systemTimeZone'),
        hint: deviceTimeZone(),
      },
      ...availableTimeZones().map((zone) => ({ value: zone, label: zone })),
    ],
    [t],
  );
  const previewHeight = useWindowDimensions().height * 0.62;

  return (
    <DrawerScreen scroll title={t('settings.appearance')}>
      <View className="gap-4">
        <Section title={t('settings.theme')} hint={t('appearance.themeHint')}>
          <OptionList
            selected={themeMode}
            onSelect={(value) => void setThemeMode(value)}
            options={themeModes.map((mode) => ({
              value: mode,
              label: t(`appearance.theme.${mode}`),
            }))}
          />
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

        <Section title={t('appearance.clock')} hint={t('appearance.clockHint')}>
          <Segmented
            value={clock}
            onChange={(value) => void setClock(value)}
            options={clockFormats.map((value) => ({
              value,
              label: t(`appearance.clocks.${value}`),
            }))}
          />

          <View className="pt-3">
            <PickerField
              label={t('appearance.dateFormat')}
              placeholder={t('appearance.dateFormat')}
              searchPlaceholder={t('common.search')}
              options={dateFormatOptions}
              value={dateFormat}
              onChange={(value) => void setDateFormat(value)}
            />
          </View>

          <View className="pt-3">
            <PickerField
              label={t('appearance.timeZone')}
              placeholder={t('appearance.timeZone')}
              searchPlaceholder={t('common.search')}
              options={timeZoneOptions}
              value={timeZone}
              onChange={(value) => void setTimeZone(value)}
            />
          </View>
        </Section>

        <Section
          title={t('appearance.appIcon')}
          hint={t('appearance.appIconHint')}
        >
          <AppIconField
            value={appIcon}
            onChange={(name) => void setAppIcon(name)}
          />
        </Section>

        <Section
          title={t('appearance.drawer')}
          hint={t('appearance.drawerHint')}
        >
          <ToggleRow
            label={t('appearance.keepDrawerOpen')}
            hint={t('appearance.keepDrawerOpenHint')}
            value={keepDrawerOpen}
            onValueChange={(value) => void setKeepDrawerOpen(value)}
          />
        </Section>

        <Section title={t('appearance.tabs')} hint={t('appearance.tabsHint')}>
          <View className="pt-1">
            <TabSettings
              visible={visibleTabs}
              onChange={(tabs) => void setVisibleTabs(tabs)}
            />
          </View>
        </Section>

        <Section
          title={t('appearance.textSize')}
          hint={t('appearance.textSizeHint')}
        >
          <ToggleRow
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
        </Section>

        <Section
          title={t('appearance.preview')}
          hint={t('appearance.previewHint')}
        >
          <Button
            variant="outline"
            label={t('appearance.openPreview')}
            onPress={() => setPreviewOpen(true)}
          />
        </Section>
      </View>

      <Overlay visible={previewOpen} onClose={() => setPreviewOpen(false)}>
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
      </Overlay>
    </DrawerScreen>
  );
};

export default AppearanceScreen;
