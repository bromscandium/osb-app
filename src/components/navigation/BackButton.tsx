import { useRouter } from 'expo-router';

import { IconButton } from '@/components/ui/IconButton';
import { slideBack } from '@/features/navigation/hooks/useSystemBack';

interface Props {
  label: string;
  onPress?: () => void;
}

export const BackButton = ({ label, onPress }: Props) => {
  const router = useRouter();

  return (
    <IconButton
      icon="ChevronLeft"
      plain
      label={label}
      size={24}
      onPress={() => {
        if (onPress) {
          onPress();
          return;
        }

        if (router.canGoBack()) slideBack();
      }}
    />
  );
};
