import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Slider } from '@/components/fields/Slider';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Text } from '@/components/ui/Text';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
} from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';

export const TextSizeSection = () => {
  const { t } = useTranslation();

  const { fontScale, useSystemFontScale, setFontScale, setUseSystemFontScale } =
    useAppearanceStore();

  return (
    <Section
      title={t('appearance.textSize')}
      hint={t('appearance.textSizeHint')}
    >
      <ToggleRow
        label={t('appearance.useSystemTextSize')}
        hint={t('appearance.useSystemTextSizeHint')}
        value={useSystemFontScale}
        onValueChange={(value) => void setUseSystemFontScale(value)}
      />

      <View className="gap-2 py-2">
        <Text variant="heading" className="text-center">
          {`${String(Math.round(fontScale * 100))}%`}
        </Text>

        <Slider
          label={t('appearance.textSize')}
          value={fontScale}
          min={FONT_SCALE_MIN}
          max={FONT_SCALE_MAX}
          step={FONT_SCALE_STEP}
          disabled={useSystemFontScale}
          onChange={(scale) => void setFontScale(scale)}
        />
      </View>
    </Section>
  );
};
