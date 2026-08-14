import { useTranslation } from 'react-i18next';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import {
  NoticeHeadings,
  NoticeRow,
} from '@/features/notifications/components/NoticeRow';
import { noticeList } from '@/features/notifications/domain/kinds';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';

const NotificationsScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();
  const { prefs, set } = useNoticePrefs();

  return (
    <DrawerScreen scroll title={t('notifications.title')}>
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

        <Section>
          <Stack gap="inline">
            <Text variant="label">{t('notifications.tabSystem')}</Text>
            <Text variant="caption">{t('notifications.systemHint')}</Text>
            <Text variant="label">{t('notifications.tabInApp')}</Text>
            <Text variant="caption">{t('notifications.inAppHint')}</Text>
          </Stack>
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default NotificationsScreen;
