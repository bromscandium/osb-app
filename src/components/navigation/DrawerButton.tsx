import { useNavigation } from 'expo-router';

import { IconButton } from '@/components/ui/IconButton';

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

export const DrawerButton = ({ label }: Props) => {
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
    <IconButton icon="Menu" label={label} size={22} plain onPress={open} />
  );
};
