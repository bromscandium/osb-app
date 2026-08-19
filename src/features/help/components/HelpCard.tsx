import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import type { HelpSection } from '@/features/help/domain/articles';

interface Props {
  section: HelpSection;
  onPress: () => void;
}

export const HelpCard = ({ section, onPress }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="aspect-square flex-1 items-center justify-center gap-3 rounded-xl border border-border bg-card p-4 active:opacity-70"
    >
      <Icon name={section.icon} size={56} color={theme.primary} />

      <Text variant="heading" numberOfLines={2} className="w-full text-center">
        {t(section.title)}
      </Text>
    </Pressable>
  );
};
