import { Stack } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';

import { EmptyState } from '@/components/states/empty-state';

interface Props {
  title: string;
  icon: LucideIcon;
  message: string;
  hint?: string;
}

export const PlaceholderScreen = ({ title, icon, message, hint }: Props) => (
  <>
    <Stack.Screen options={{ title }} />
    <EmptyState icon={icon} title={message} hint={hint} />
  </>
);
