import type { IconName } from '@/components/icons/names';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { EmptyState } from '@/components/states/EmptyState';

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
