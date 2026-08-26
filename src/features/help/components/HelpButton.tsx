import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { faqLink } from '@/features/help/domain/entry';
import { useTheme } from '@/lib/theme';

interface Props {
  section: string;
  from: string;
}

export const HelpButton = ({ section, from }: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  return (
    <IconButton
      icon="Info"
      label={t('settings.faq')}
      tone={theme.mutedForeground}
      onPress={() => router.push(faqLink(section, from) as Href)}
    />
  );
};
