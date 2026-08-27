import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

interface Props {
  children: React.ReactNode;
  action?: React.ReactNode;
}

export const OverlayTitle = ({ children, action }: Props) => (
  <View className="mb-3 flex-row items-center justify-between gap-2 border-b border-border pb-3">
    <Text variant="heading" className="flex-1">
      {children}
    </Text>
    {action}
  </View>
);
