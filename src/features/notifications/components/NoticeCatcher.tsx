import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { useLiveQuery } from '@/lib/db/live';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  armCatcher,
  askForNotices,
  catcherGranted,
  catcherReady,
  collectNotices,
  learning,
  noticePackages,
  startLearning,
  stopLearning,
  takePackage,
  noticeLinks,
} from '@/features/notifications/domain/catcher';
import {
  forgetNotice,
  forgetStrangers,
  markNoticeHandled,
  noticeListQuery,
} from '@/lib/db/repositories/notices';
import { parseAnyNotice } from '@/lib/providers/notices/parse';
import { noticeTemplates } from '@/lib/providers/notices/templates';
import { syncedSinceQuery } from '@/lib/db/repositories/transactions';
import { TWIN_WINDOW_MS, twinOf } from '@/features/notifications/domain/twin';
import {
  accountFor,
  type NoticeLink,
} from '@/features/notifications/domain/links';
import { holdingOf, type Holding } from '@/features/banks/domain/institutions';

const SYNC_LOOKBACK_MS = 604_800_000;

const institutionFor = (packageName: string): string | null =>
  noticeTemplates.find((template) => template.packages.includes(packageName))
    ?.institutionId ?? null;

interface Props {
  holds: Holding;
}

export const NoticeCatcher = ({ holds }: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [granted, setGranted] = useState(false);
  const [teaching, setTeaching] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  const { data: caught } = useLiveQuery(noticeListQuery());
  const [since, setSince] = useState('');
  const [links, setLinks] = useState<NoticeLink[]>([]);
  const { data: synced } = useLiveQuery(syncedSinceQuery(since));

  const look = useCallback(() => {
    setSince(new Date(Date.now() - SYNC_LOOKBACK_MS).toISOString());
    setGranted(catcherGranted());
    setTeaching(learning());

    void armCatcher();
    void noticePackages().then(setKnown);
    void noticeLinks().then(setLinks);
    void collectNotices();
  }, []);

  useEffect(() => {
    const timer = setTimeout(look, 0);
    const beat = setInterval(look, 15_000);

    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });

    return () => {
      clearTimeout(timer);
      clearInterval(beat);
      watch.remove();
    };
  }, [look]);

  if (!catcherReady()) return null;

  const rows = caught ?? [];
  const mine = rows.filter(
    (row) =>
      known.includes(row.packageName) &&
      holdingOf(institutionFor(row.packageName)) === holds,
  );
  const strangers = rows.filter((row) => !known.includes(row.packageName));

  const teach = () => {
    if (teaching) {
      stopLearning();
      setTeaching(false);
      void forgetStrangers(known);
      return;
    }

    startLearning();
    setTeaching(true);
  };

  return (
    <Section title={t('notices.title')} hint={t('notices.hint')}>
      {granted ? null : (
        <Button
          variant="outline"
          label={t('notices.allow')}
          onPress={askForNotices}
        />
      )}

      {!granted ? null : (
        <Button
          variant="outline"
          label={teaching ? t('notices.learningStop') : t('notices.learn')}
          onPress={teach}
        />
      )}

      {strangers.length === 0 ? null : (
        <View>
          <Text variant="label">{t('notices.unknown')}</Text>

          {strangers.map((notice) => (
            <SelectRow
              key={notice.id}
              name={notice.body || notice.title}
              subtitle={notice.packageName}
              trailing={t('notices.mine')}
              onPress={() => {
                void takePackage(notice.packageName).then(() =>
                  noticePackages().then(setKnown),
                );
              }}
            />
          ))}
        </View>
      )}

      {mine.length === 0 ? (
        <Text variant="caption">{t('notices.empty')}</Text>
      ) : (
        <View>
          {mine.map((notice) => {
            const parsed = parseAnyNotice(
              {
                packageName: notice.packageName,
                title: notice.title,
                text: notice.body,
                postedAt: notice.postedAt,
              },
              noticeTemplates,
            );

            const twin = parsed
              ? twinOf(
                  {
                    amount: parsed.amount,
                    currency: parsed.currency,
                    direction: parsed.direction,
                    occurredAt: parsed.occurredAt,
                  },
                  synced ?? [],
                  TWIN_WINDOW_MS,
                )
              : null;

            return (
              <SelectRow
                key={notice.id}
                name={notice.body || notice.title}
                subtitle={
                  parsed
                    ? [
                        `${parsed.amount} ${parsed.currency}`,
                        parsed.merchant,
                        parsed.card,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : notice.packageName
                }
                trailing={
                  twin
                    ? t('notices.synced')
                    : parsed
                      ? t('transactions.new')
                      : t('common.delete')
                }
                onPress={() => {
                  if (twin) {
                    void markNoticeHandled(notice.id, twin.id);
                    return;
                  }

                  if (!parsed) {
                    void forgetNotice(notice.id);
                    return;
                  }

                  void markNoticeHandled(notice.id);

                  router.push({
                    pathname: '/transaction/new',
                    params: {
                      type: parsed.direction,
                      amount: String(parsed.amount),
                      currency: parsed.currency,
                      payee: parsed.merchant ?? '',
                      occurredAt: parsed.occurredAt,
                      accountId:
                        accountFor(links, notice.packageName, parsed.card) ??
                        '',
                    },
                  });
                }}
              />
            );
          })}
        </View>
      )}
    </Section>
  );
};
