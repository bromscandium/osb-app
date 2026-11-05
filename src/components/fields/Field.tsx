import { View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { FieldLabel } from './FieldLabel';

interface Props extends React.ComponentProps<typeof Input> {
  label: string;
  quiet?: boolean;
  error?: string;
}

export const Field = ({ label, quiet = false, error, ...props }: Props) => (
  <View className="gap-1">
    <FieldLabel label={label} quiet={quiet} />
    <Input
      accessibilityLabel={label}
      placeholder={quiet ? label : undefined}
      {...props}
    />
    {error ? (
      <Text variant="caption" tone="destructive">
        {error}
      </Text>
    ) : null}
  </View>
);
