import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { TimeField } from '@/components/fields/TimeField';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { LAYOUT } from '@/config/spacing';
import { noticeList } from '@/features/notifications/domain/kinds';
import { MOST_DAYS, timingOf } from '@/features/notifications/domain/schedule';
import { useNoticeSchedule } from '@/features/notifications/hooks/useNoticeSchedule';

const atTime = (hour: number, minute: number): string => {
  const held = new Date();
  held.setHours(hour, minute, 0, 0);

  return held.toISOString();
};

const NoticeScheduleScreen = () => {
  const { t, i18n } = useTranslation();
  const { schedule, set } = useNoticeSchedule();

  return (
    <Screen scroll back title={t('notifications.scheduleTitle')}>
      <Stack>
        {noticeList
          .filter((entry) => entry.scheduled)
          .map((entry) => {
            const timing = timingOf(schedule, entry.key);

            return (
              <Section key={entry.key} title={t(entry.labelKey)}>
                <View
                  className={`flex-row items-start py-2 ${LAYOUT.inlineGap}`}
                >
                  <View className="flex-1">
                    <Field
                      label={t(entry.daysKey ?? 'notifications.everyDays')}
                      keyboardType="numeric"
                      value={String(timing.days)}
                      onChangeText={(typed) => {
                        const days = Math.trunc(Number(typed));
                        if (!Number.isFinite(days)) return;

                        void set(entry.key, {
                          ...timing,
                          days: Math.min(MOST_DAYS, Math.max(1, days)),
                        });
                      }}
                    />
                  </View>

                  <View className="flex-1">
                    <TimeField
                      label={t('notifications.atTime')}
                      value={atTime(timing.hour, timing.minute)}
                      locale={i18n.language}
                      nowLabel={t('common.now')}
                      closeLabel={t('common.close')}
                      saveLabel={t('common.save')}
                      onChange={(iso) => {
                        const held = new Date(iso);

                        void set(entry.key, {
                          ...timing,
                          hour: held.getHours(),
                          minute: held.getMinutes(),
                        });
                      }}
                    />
                  </View>
                </View>
              </Section>
            );
          })}
      </Stack>
    </Screen>
  );
};

export default NoticeScheduleScreen;
