import { Check, Minus, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { CustomToggleRow } from '@/components/customs/CustomToggleRow';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useTheme } from '@/lib/theme';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
} from '@/lib/theme/typography';
import { themeModes, usePreferencesStore } from '@/store/preferences';

const THEME_LABEL_KEYS = {
  system: 'appearance.themeSystem',
  light: 'appearance.themeLight',
  dark: 'appearance.themeDark',
} as const;

const AppearanceScreen = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const {
    themeMode,
    fontScale,
    useSystemFontScale,
    setThemeMode,
    setFontScale,
    setUseSystemFontScale,
  } = usePreferencesStore();

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 py-4">
      <Card>
        <Text variant="label" tone="muted">
          {t('settings.theme')}
        </Text>
        {themeModes.map((mode) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityState={{ selected: themeMode === mode }}
            className="flex-row items-center py-3 active:opacity-70"
            onPress={() => void setThemeMode(mode)}
          >
            <Text className="flex-1">{t(THEME_LABEL_KEYS[mode])}</Text>
            {themeMode === mode ? (
              <Check color={theme.primary} size={18} strokeWidth={2} />
            ) : null}
          </Pressable>
        ))}
      </Card>

      <Card>
        <Text variant="label" tone="muted">
          {t('appearance.textSize')}
        </Text>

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
      </Card>
    </ScrollView>
  );
};

export default AppearanceScreen;
