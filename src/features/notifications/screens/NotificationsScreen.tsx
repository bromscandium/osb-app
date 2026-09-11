import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/lib/theme';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { NoticePermissionBanner } from '@/features/notifications/components/NoticePermissionBanner';
import {
  NoticeHeadings,
  NoticeRow,
} from '@/features/notifications/components/NoticeRow';
import { noticeList } from '@/features/notifications/domain/kinds';
import { useNoticePermission } from '@/features/notifications/hooks/useNoticePermission';
import { useNoticePrefs } from '@/features/notifications/hooks/useNoticePrefs';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { useNoticeUi } from '@/store/notices';

const NotificationsScreen = () => {
  const { t } = useTranslation();
  const { prefs, set } = useNoticePrefs();
  const { granted, ask } = useNoticePermission();
  const confirmations = useNoticeUi((state) => state.confirmations);
  const setConfirmations = useNoticeUi((state) => state.setConfirmations);
  const router = useRouter();
  const theme = useTheme();

  const blocked = granted === false;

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
        {blocked ? (
          <NoticePermissionBanner
            message={t('notifications.permission')}
            action={t('notifications.allow')}
            onPress={() => void ask()}
          />
        ) : null}

        <Section title={t('notifications.general')}>
          <NoticeHeadings
            labels={[t('notifications.tabSystem'), t('notifications.tabInApp')]}
          />

          <View style={{ opacity: blocked ? 0.5 : 1 }}>
            {noticeList.map((entry) => (
              <NoticeRow
                key={entry.key}
                label={t(entry.labelKey)}
                hint={t(entry.hintKey)}
                values={prefs[entry.key]}
                disabled={{ system: blocked, inApp: entry.scheduled }}
                onChange={(channel, value) =>
                  void set(entry.key, channel, value)
                }
              />
            ))}
          </View>
        </Section>

        <Section title={t('notifications.tabInApp')}>
          <ToggleRow
            label={t('notifications.confirmations')}
            hint={t('notifications.confirmationsHint')}
            value={confirmations}
            onValueChange={(value) => void setConfirmations(value)}
          />
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default NotificationsScreen;
