import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/lib/theme';

interface Props {
  icon: LucideIcon;
  title: string;
  hint?: string;
}

export const EmptyState = ({ icon: Icon, title, hint }: Props) => {
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      <Icon size={40} color={mutedColor} strokeWidth={1.5} />
      <Text variant="heading" className="w-full text-center">
        {title}
      </Text>
      {hint ? (
        <Text variant="caption" className="w-full text-center">
          {hint}
        </Text>
      ) : null}
    </View>
  );
};
