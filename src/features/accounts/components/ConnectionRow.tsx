import { useEffect, useState } from 'react';

import { useLiveQuery } from '@/lib/db/live';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/icons/Icon';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { institutionById } from '@/features/banks/domain/institutions';
import {
  connectionListQuery,
  unlinkAccount,
} from '@/lib/db/repositories/connections';
import { noticeLinks } from '@/features/notifications/domain/catcher';
import type { NoticeLink } from '@/features/notifications/domain/links';
import { noticeTemplates } from '@/lib/providers/notices/templates';
import { useTheme } from '@/lib/theme';

interface Props {
  accountId: string;
  connectionId: string | null;
}

export const ConnectionRow = ({ accountId, connectionId }: Props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  const { data: connections } = useLiveQuery(connectionListQuery());
  const connection =
    (connections ?? []).find((row) => row.id === connectionId) ?? null;
  const institution = institutionById(connection?.institutionId ?? '');

  const [watching, setWatching] = useState<NoticeLink[]>([]);

  useEffect(() => {
    void noticeLinks().then((held) =>
      setWatching(held.filter((one) => one.accountId === accountId)),
    );
  }, [accountId]);

  return (
    <Section title={t('connections.banksTitle')}>
      <SelectRow
        name={connection?.label ?? t('connections.notLinked')}
        subtitle={
          connection
            ? t('connections.linkedTo', { name: connection.label })
            : t('connections.linkAccountsHint')
        }
        trailing={connection ? t('connections.unlink') : t('connections.add')}
        leading={
          <Icon
            name={institution?.icon ?? 'Landmark'}
            size={18}
            color={connection ? theme.primary : theme.mutedForeground}
          />
        }
        onPress={() => {
          if (connection) void unlinkAccount(accountId);
          else router.push('/banks');
        }}
      />

      {watching.map((link) => {
        const watched = institutionById(
          noticeTemplates.find((one) => one.packages.includes(link.packageName))
            ?.institutionId ?? '',
        );

        return (
          <SelectRow
            key={`${link.packageName}:${link.card ?? ''}`}
            name={watched?.name ?? link.packageName}
            subtitle={t('connections.readsNotices')}
            trailing={link.card ?? undefined}
            leading={
              <Icon
                name={watched?.icon ?? 'Bell'}
                size={18}
                color={theme.primary}
              />
            }
            onPress={() => router.push('/banks')}
          />
        );
      })}
    </Section>
  );
};
