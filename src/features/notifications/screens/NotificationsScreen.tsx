import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { ToggleRow } from '@/components/rows/ToggleRow';
import {
  noticeChannels,
  noticeList,
  type NoticeChannel,
} from '@/features/notifications/domain/kinds';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { useEdgeSwipeOnly } from '@/hooks/useDrawerSwipe';
import { BackgroundSection } from '@/features/background/components/BackgroundSection';

const CHANNEL_LABELS: Record<NoticeChannel, 'tabSystem' | 'tabInApp'> = {
  system: 'tabSystem',
  inApp: 'tabInApp',
};

const NotificationsScreen = () => {
  useEdgeSwipeOnly();

  const { t } = useTranslation();
  const { prefs, set } = useNoticePrefs();
  const [channel, setChannel] = useState<NoticeChannel>('system');

  return (
    <DrawerScreen scroll title={t('notifications.title')}>
      <Stack>
        <Segmented
          value={channel}
          onChange={setChannel}
          options={noticeChannels.map((value) => ({
            value,
            label: t(`notifications.${CHANNEL_LABELS[value]}`),
          }))}
        />

        <Section
          title={t('notifications.title')}
          hint={t(
            channel === 'system'
              ? 'notifications.systemHint'
              : 'notifications.inAppHint',
          )}
        >
          {noticeList.map((entry) => (
            <ToggleRow
              key={entry.key}
              label={t(entry.labelKey)}
              hint={t(entry.hintKey)}
              value={prefs[entry.key][channel]}
              disabled={channel === 'inApp' && entry.scheduled}
              onValueChange={(value) => void set(entry.key, channel, value)}
            />
          ))}
        </Section>

        <BackgroundSection />
      </Stack>
    </DrawerScreen>
  );
};

export default NotificationsScreen;
