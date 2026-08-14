import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

interface Props {
  children: React.ReactNode;
}

export const OverlayTitle = ({ children }: Props) => (
  <View className="mb-3 border-b border-border pb-3">
    <Text variant="heading">{children}</Text>
  </View>
);
