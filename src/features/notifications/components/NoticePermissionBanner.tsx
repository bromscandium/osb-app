import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';

interface Props {
  message: string;
  action: string;
  onPress: () => void;
}

export const NoticePermissionBanner = ({ message, action, onPress }: Props) => {
  const theme = useTheme();

  return (
    <View
      style={{ backgroundColor: `${theme.destructive}1a` }}
      className="flex-row items-center gap-3 rounded-lg p-3"
    >
      <Icon name="Bell" size={20} color={theme.destructive} />

      <Text variant="caption" className="flex-1">
        {message}
      </Text>

      <Button variant="outline" label={action} onPress={onPress} />
    </View>
  );
};
