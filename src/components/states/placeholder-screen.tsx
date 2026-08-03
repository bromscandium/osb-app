import type { IconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/states/empty-state';

interface Props {
  icon: IconName;
  message: string;
  hint?: string;
}

export const PlaceholderScreen = ({ icon, message, hint }: Props) => (
  <Screen>
    <EmptyState icon={icon} title={message} hint={hint} />
  </Screen>
);
