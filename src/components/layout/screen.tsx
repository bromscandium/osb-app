import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Props {
  title?: string;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export const Screen = ({ title, action, className, children }: Props) => (
  <SafeAreaView edges={['top']} className="flex-1 bg-background">
    {title ? (
      <View className="flex-row items-center justify-between px-4 pb-2 pt-2">
        <Text variant="title">{title}</Text>
        {action}
      </View>
    ) : null}
    <View className={cn('flex-1', className)}>{children}</View>
  </SafeAreaView>
);
