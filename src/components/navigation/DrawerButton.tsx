import { useNavigation } from 'expo-router';
import type { DrawerNavigationProp } from 'expo-router/drawer';

import { IconButton } from '@/components/ui/IconButton';

type Routes = Record<string, object | undefined>;

interface Props {
  label: string;
}

export const DrawerButton = ({ label }: Props) => {
  const navigation = useNavigation<DrawerNavigationProp<Routes>>();

  return (
    <IconButton
      icon="Menu"
      label={label}
      size={22}
      plain
      onPress={() => navigation.openDrawer()}
    />
  );
};
