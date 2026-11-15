import { useCallback, useEffect, useState } from 'react';
import { withTries } from '@/lib/async/tries';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { PickerSheet } from '@/components/choice/PickerSheet';
import { Segmented } from '@/components/choice/Segmented';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Text } from '@/components/ui/Text';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { asIconName } from '@/components/icons/names';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
import {
  dropPackage,
  installedBanks,
  linkNotices,
  noticeLinks,
  ownPackages,
  unlinkNotices,
} from '@/features/notifications/domain/catcher';
import {
  linksFor,
  type NoticeLink,
} from '@/features/notifications/domain/links';
import {
  holdingOf,
  institutions,
  type Holding,
} from '@/features/banks/domain/institutions';
import { noticeBanks } from '@/lib/providers/notices/banks';
import type { TranslationKey } from '@/lib/i18n/keys';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useLiveQuery } from '@/lib/db/live';

const NONE = '#none';

const institutionFor = (packageName: string): string | null =>
  noticeBanks.find((template) => template.packages.includes(packageName))
    ?.institutionId ?? null;

interface Kind {
  holds: Holding;
  labelKey: TranslationKey;
}

const KINDS: readonly Kind[] = [
  { holds: 'bank', labelKey: 'connections.banksTab' },
  { holds: 'crypto', labelKey: 'connections.cryptosTab' },
];

interface BankRowProps {
  packageName: string;
  linked: string;
  own: boolean;
  divided: boolean;
  onDrop: () => void;
  onPick: () => void;
}

const BankRow = ({
  packageName,
  linked,
  own,
  divided,
  onDrop,
  onPick,
}: BankRowProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const id = institutionFor(packageName);
  const bank = institutions.find((one) => one.id === id) ?? null;
  const name = bank?.name ?? packageName;

  return (
    <SelectRow
      name={name}
      subtitle={packageName}
      leading={
        <EntityBadge
          name={name}
          icon={asIconName(bank?.icon ?? null)}
          color={null}
          fallback="Landmark"
          size={32}
        />
      }
      trailing={linked.length > 0 ? linked : null}
      tag={own ? t('notices.custom') : null}
      divided={divided}
      action={
        own ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.delete')}
            onPress={onDrop}
            className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Trash2" size={18} color={theme.destructive} />
          </Pressable>
        ) : null
      }
      onPress={onPick}
    />
  );
};

interface Props {
  onReady: () => void;
}

export const BankLinks = ({ onReady }: Props) => {
  const { t } = useTranslation();
  const [apps, setApps] = useState<string[] | null>(null);
  const [links, setLinks] = useState<NoticeLink[] | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [own, setOwn] = useState<string[]>([]);
  const [holds, setHolds] = useState<Holding>('bank');
  const { data: accounts } = useLiveQuery(accountListQuery());

  const [failed, setFailed] = useState(false);

  const look = useCallback(() => {
    void withTries(async () => {
      const mine = await ownPackages();

      return {
        mine,
        found: [...new Set([...installedBanks(), ...mine])],
        linked: await noticeLinks(),
      };
    }).then(
      ({ mine, found, linked }) => {
        setOwn(mine);
        setApps(found);
        setLinks(linked);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, []);

  useEffect(() => {
    const timer = setTimeout(look, 0);

    return () => clearTimeout(timer);
  }, [look]);

  useEffect(() => {
    if (failed || (apps !== null && links !== null && accounts)) onReady();
  }, [failed, apps, links, accounts, onReady]);

  if (failed && apps === null)
    return (
      <Section title={t('notices.apps')}>
        <Text variant="caption">{t('common.loadFailed')}</Text>
      </Section>
    );

  const held = (kind: Holding): string[] =>
    (apps ?? []).filter(
      (packageName) => holdingOf(institutionFor(packageName)) === kind,
    );

  const there = KINDS.filter((kind) => held(kind.holds).length > 0);
  const showing = there.some((kind) => kind.holds === holds)
    ? holds
    : (there[0]?.holds ?? 'bank');

  const mine = held(showing);

  const named = (id: string | null): string | null =>
    (accounts ?? []).find((account) => account.id === id)?.name ?? null;

  const pick = (accountId: string) => {
    if (!picking) return;

    const done = () => {
      setPicking(null);
      look();
    };

    if (accountId === NONE) {
      void unlinkNotices(picking, null).then(done);
      return;
    }

    const already = linksFor(links ?? [], picking).some(
      (one) => one.accountId === accountId,
    );

    if (already) {
      void unlinkNotices(picking, null, accountId).then(done);
      return;
    }

    void linkNotices({ packageName: picking, card: null, accountId }).then(
      done,
    );
  };

  return (
    <Section title={t('notices.apps')}>
      {there.length > 1 ? (
        <Segmented
          value={showing}
          onChange={setHolds}
          options={there.map((kind) => ({
            value: kind.holds,
            label: t(kind.labelKey),
          }))}
        />
      ) : null}

      {mine.length === 0 ? (
        <Text variant="caption">{t('notices.noApps')}</Text>
      ) : (
        <View>
          {mine.map((packageName, at) => (
            <BankRow
              key={packageName}
              packageName={packageName}
              linked={linksFor(links ?? [], packageName)
                .map((one) => named(one.accountId))
                .filter(Boolean)
                .join(' · ')}
              own={own.includes(packageName)}
              divided={at < mine.length - 1}
              onDrop={() => void dropPackage(packageName).then(look)}
              onPick={() => setPicking(packageName)}
            />
          ))}
        </View>
      )}

      <PickerSheet
        visible={picking !== null}
        label={t('transactions.account')}
        sections={[
          {
            key: 'none',
            title: t('common.clear'),
            data: [{ value: NONE, label: t('common.none') }],
          },
          {
            key: 'accounts',
            title: t('tabs.accounts'),
            data: (accounts ?? [])
              .filter((account) => !account.archived)
              .map((account) => ({
                value: account.id,
                label: account.name,
                hint: account.currency,
                icon: account.icon,
                color: account.color,
              })),
          },
        ]}
        value={null}
        fallbackIcon="Wallet"
        searchPlaceholder={t('common.search')}
        onChange={pick}
        onClose={() => setPicking(null)}
      />
    </Section>
  );
};
