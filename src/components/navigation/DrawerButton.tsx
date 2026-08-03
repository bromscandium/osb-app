import { useNavigation } from 'expo-router';
import { Menu } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { useTheme } from '@/lib/theme';

interface DrawerCapable {
  openDrawer: () => void;
}

const canOpenDrawer = (value: unknown): value is DrawerCapable =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Record<string, unknown>).openDrawer === 'function';

interface Props {
  label: string;
}

/**
 * Android reserves the outer edge of the screen for its own back gesture, so a
 * swipe that starts right at the edge never reaches the drawer. This button is
 * the reliable way in; the swipe remains as a shortcut.
 */
export const DrawerButton = ({ label }: Props) => {
  const theme = useTheme();
  const navigation = useNavigation();

  const open = () => {
    let current: unknown = navigation;

    while (current) {
      if (canOpenDrawer(current)) {
        current.openDrawer();
        return;
      }

      const parent = (current as { getParent?: () => unknown }).getParent?.();
      if (!parent || parent === current) return;
      current = parent;
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={open}
      className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
      hitSlop={8}
    >
      <Menu color={theme.foreground} size={22} />
    </Pressable>
  );
};
