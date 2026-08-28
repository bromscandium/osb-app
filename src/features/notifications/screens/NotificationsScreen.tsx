import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import {
  NoticeHeadings,
  NoticeRow,
} from '@/features/notifications/components/NoticeRow';
import { noticeList } from '@/features/notifications/domain/kinds';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';

const NotificationsScreen = () => {
  const { t } = useTranslation();
  const { prefs, set } = useNoticePrefs();
  const router = useRouter();
  const theme = useTheme();

  return (
    <DrawerScreen
      scroll
      title={t('notifications.title')}
      action={
        <IconButton
          icon="Settings"
          label={t('notifications.scheduleTitle')}
          tone={theme.mutedForeground}
          onPress={() => router.push('/notification-schedule')}
        />
      }
    >
      <Stack>
        <Section
          title={t('notifications.title')}
          hint={t('notifications.hint')}
        >
          <NoticeHeadings
            labels={[t('notifications.tabSystem'), t('notifications.tabInApp')]}
          />

          {noticeList.map((entry) => (
            <NoticeRow
              key={entry.key}
              label={t(entry.labelKey)}
              hint={t(entry.hintKey)}
              values={prefs[entry.key]}
              disabled={{ inApp: entry.scheduled }}
              onChange={(channel, value) => void set(entry.key, channel, value)}
            />
          ))}
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default NotificationsScreen;
