import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { topicLink } from '@/features/help/domain/entry';
import { useTheme } from '@/lib/theme';

interface Props {
  section: string;
}

export const HelpButton = ({ section }: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  return (
    <IconButton
      icon="Info"
      label={t('settings.faq')}
      tone={theme.mutedForeground}
      onPress={() => router.push(topicLink(section))}
    />
  );
};
