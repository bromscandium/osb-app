import { View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';

interface Props extends React.ComponentProps<typeof Input> {
  label: string;
  error?: string;
}

export const Field = ({ label, error, ...props }: Props) => (
  <View className="gap-1">
    <Text variant="label">{label}</Text>
    <Input {...props} />
    {error ? (
      <Text variant="caption" tone="destructive">
        {error}
      </Text>
    ) : null}
  </View>
);
