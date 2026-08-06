import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';

import { EntityBadge } from '@/components/rows/EntityBadge';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';

interface Props {
  name: string;
  icon: string | null;
  color: string | null;
  usage: number;
  onPress: () => void;
}

export const TagRow = ({ name, icon, color, usage, onPress }: Props) => {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      className={`flex-row items-center border-b border-border py-3 active:opacity-70 ${LAYOUT.inlineGap}`}
    >
      <EntityBadge
        name={name}
        icon={icon}
        color={color}
        fallback="Tags"
        size={30}
      />
      <Text className="flex-1">{name}</Text>
      <Text variant="caption">{t('tags.usage', { count: usage })}</Text>
    </Pressable>
  );
};
