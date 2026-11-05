import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { cn } from '@/lib/cn';
import { useTextScale } from '@/hooks/useTextScale';
import { FONT_SIZES } from '@/lib/theme/typography';

const HEADER_ROW = 44;
const TIGHT = 1.1;

interface Props {
  leading?: React.ReactNode;
  title?: string;
  titleSlot?: React.ReactNode;
  subtitle?: string;
  action?: React.ReactNode;
}

export const ScreenHeader = ({
  leading,
  title,
  titleSlot,
  subtitle,
  action,
}: Props) => {
  const { scale } = useTextScale();

  return (
    <View className={cn(LAYOUT.screenX, 'bg-background pb-4 pt-4')}>
      <View
        className={cn('flex-row items-center', LAYOUT.inlineGap)}
        style={{ minHeight: HEADER_ROW }}
      >
        {leading}
        <View className="flex-1">
          {titleSlot ?? (
            <Text
              variant="title"
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={{ lineHeight: FONT_SIZES.title * scale * TIGHT }}
            >
              {title}
            </Text>
          )}
          {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
        </View>
        {action}
      </View>
    </View>
  );
};
