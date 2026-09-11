import { router, useNavigation } from 'expo-router';

import { IconButton } from '@/components/ui/IconButton';
import { openTheDrawer } from '@/features/navigation/domain/drawer-control';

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

const nearby = (from: unknown): boolean => {
  let current = from;

  while (current) {
    if (canOpenDrawer(current)) {
      current.openDrawer();

      return true;
    }

    const parent = (current as { getParent?: () => unknown }).getParent?.();
    if (!parent || parent === current) return false;

    current = parent;
  }

  return false;
};

export const DrawerButton = ({ label }: Props) => {
  const navigation = useNavigation();

  const open = () => {
    if (nearby(navigation)) return;

    if (router.canGoBack()) router.dismissAll();

    openTheDrawer();
  };

  return <IconButton icon="Menu" label={label} size={22} plain onPress={open} />;
};
