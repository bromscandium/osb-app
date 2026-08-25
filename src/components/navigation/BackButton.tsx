import { useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { Pressable } from 'react-native';

import { useTheme } from '@/lib/theme';

interface Props {
  label: string;
}

export const BackButton = ({ label }: Props) => {
  const theme = useTheme();
  const router = useRouter();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        if (router.canGoBack()) router.back();
      }}
      className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
      hitSlop={8}
    >
      <ChevronLeft color={theme.foreground} size={24} />
    </Pressable>
  );
};
