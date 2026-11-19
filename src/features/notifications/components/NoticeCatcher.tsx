import { useRouter } from 'expo-router';
import { withTries } from '@/lib/async/tries';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { useLiveQuery } from '@/lib/db/live';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/icons/Icon';
import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { useTheme } from '@/lib/theme';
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
  forgetAllNotices,
  forgetNotice,
  forgetStrangers,
  markNoticeHandled,
  noticeListQuery,
} from '@/lib/db/repositories/notices';
import {
  LAST_RESORT_CURRENCY,
  parseNotice,
} from '@/lib/providers/notices/parse';
import { noticeBanks } from '@/lib/providers/notices/banks';
import { syncedSinceQuery } from '@/lib/db/repositories/transactions';
import { TWIN_WINDOW_MS, twinOf } from '@/features/notifications/domain/twin';
import {
  accountFor,
  type NoticeLink,
  currencyFor,
} from '@/features/notifications/domain/links';
import { useFormattingStore } from '@/store/formatting';

const SYNC_LOOKBACK_MS = 604_800_000;

const PAGE = 20;

interface Props {
  onReady: () => void;
}

const settled = (
  caughtReady: boolean,
  known: readonly string[] | null,
  links: readonly NoticeLink[] | null,
): boolean =>
  !catcherReady() || (caughtReady && known !== null && links !== null);

const LoadFailed = ({ shown }: { shown: boolean }) => {
  const { t } = useTranslation();
  if (!shown) return null;

  return (
    <Section title={t('notices.title')}>
      <Text variant="caption" tone="destructive">
        {t('common.loadFailed')}
      </Text>
    </Section>
  );
};

const loadedLists = (
  known: string[] | null,
  links: NoticeLink[] | null,
): [string[], NoticeLink[]] | null =>
  catcherReady() && known && links ? [known, links] : null;

export const NoticeCatcher = ({ onReady }: Props) => {
  const { t } = useTranslation();
  const [shown, setShown] = useState(PAGE);
  const router = useRouter();
  const theme = useTheme();
  const toast = useToast();
  const [clearing, setClearing] = useState(false);
  const [granted, setGranted] = useState(false);
  const [teaching, setTeaching] = useState(false);
  const [heldKnown, setKnown] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [heldLinks, setLinks] = useState<NoticeLink[] | null>(null);
  const { data: caught, ready: caughtReady } = useLiveQuery(noticeListQuery());

  useEffect(() => {
    if (failed || settled(caughtReady, heldKnown, heldLinks)) onReady();
  }, [failed, caughtReady, heldKnown, heldLinks, onReady]);
  const [since, setSince] = useState('');
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const { data: synced } = useLiveQuery(syncedSinceQuery(since));

  const look = useCallback(() => {
    setSince(new Date(Date.now() - SYNC_LOOKBACK_MS).toISOString());
    setGranted(catcherGranted());
    setTeaching(learning());

    void armCatcher();
    void withTries(() => Promise.all([noticePackages(), noticeLinks()])).then(
      ([packages, linked]) => {
        setKnown(packages);
        setLinks(linked);
        setFailed(false);
      },
      () => setFailed(true),
    );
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

  const lists = loadedLists(heldKnown, heldLinks);
  if (!lists) return <LoadFailed shown={failed} />;
  const [known, links] = lists;

  const rows = caught ?? [];
  const mine = rows.filter((row) => known.includes(row.packageName));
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
    <Section title={t('notices.title')}>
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

      {mine.length === 0 ? null : (
        <View>
          {mine.slice(0, shown).map((notice) => {
            const parsed = parseNotice(
              {
                packageName: notice.packageName,
                title: notice.title,
                text: notice.body,
                postedAt: notice.postedAt,
              },
              noticeBanks,
              currencyFor(links, notice.packageName, [], baseCurrency) ??
                LAST_RESORT_CURRENCY,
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
                trailing={twin ? t('notices.synced') : null}
                action={
                  <Press
                    accessibilityRole="button"
                    accessibilityLabel={t('common.delete')}
                    onPress={() => void forgetNotice(notice.id)}
                    className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
                  >
                    <Icon name="Trash2" size={18} color={theme.destructive} />
                  </Press>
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

          {mine.length > shown ? (
            <Button
              variant="outline"
              label={t('common.showAll')}
              onPress={() => setShown(mine.length)}
            />
          ) : null}
        </View>
      )}

      {rows.length === 0 ? null : (
        <Button
          variant="destructive"
          label={t('notices.clearAll')}
          onPress={() => setClearing(true)}
        />
      )}

      <Confirm
        visible={clearing}
        destructive
        onCancel={() => setClearing(false)}
        onConfirm={() => {
          setClearing(false);
          void forgetAllNotices().then(() => toast(t('notices.cleared')));
        }}
      />
    </Section>
  );
};
