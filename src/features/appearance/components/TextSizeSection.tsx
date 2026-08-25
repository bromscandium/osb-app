import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
} from '@/lib/theme/typography';
import { useAppearanceStore } from '@/store/appearance';

export const TextSizeSection = () => {
  const { t } = useTranslation();
  const theme = useTheme();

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
  );
};
