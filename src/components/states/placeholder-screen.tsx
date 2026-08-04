import type { IconName } from '@/components/icons/names';
import { DrawerScreen } from '@/components/layout/drawer-screen';
import { EmptyState } from '@/components/states/empty-state';

interface Props {
  title: string;
  icon: IconName;
  message: string;
  hint?: string;
}

export const PlaceholderScreen = ({ title, icon, message, hint }: Props) => (
  <DrawerScreen title={title}>
    <EmptyState icon={icon} title={message} hint={hint} />
  </DrawerScreen>
);
