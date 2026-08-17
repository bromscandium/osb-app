import { useLiveQuery } from '@/lib/db/live';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Confirm } from '@/components/overlays/Confirm';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  forgetCredentials,
  readCredentials,
} from '@/features/banks/domain/credentials';
import {
  ACCESS_LABELS,
  institutionById,
} from '@/features/banks/domain/institutions';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
import {
  DEFAULT_RANGE_DAYS,
  FAILURE_LABELS,
  listAccounts,
  syncConnection,
} from '@/features/banks/domain/sync';
import {
  CONNECTION_GONE,
  deleteConnection,
  linkAccount,
  linkedAccountsQuery,
  unlinkAccount,
} from '@/lib/db/repositories/connections';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { reasonFor } from '@/lib/errors';
import type { ExternalAccount } from '@/lib/providers/types';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import {
  forgetReported,
  readReported,
  rememberReported,
} from '@/features/banks/domain/reported';
import { Segmented } from '@/components/choice/Segmented';
import { AccountLinkOverlay } from './AccountLinkOverlay';

const RANGES = [7, 30, 90] as const;

export interface ConnectionRow {
  id: string;
  providerId: string;
  institutionId: string;
  label: string;
  lastSyncedAt: string | null;
  enabled: boolean;
}

interface Props {
  connection: ConnectionRow;
}

export const ConnectionCard = ({ connection }: Props) => {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);
  const theme = useTheme();
  const institution = institutionById(connection.institutionId);

  const { data: linked } = useLiveQuery(linkedAccountsQuery(connection.id));
  const { data: own } = useLiveQuery(accountListQuery());

  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState<ExternalAccount[] | null>(null);
  const [linking, setLinking] = useState<ExternalAccount | null>(null);
  const [removing, setRemoving] = useState(false);
  const [days, setDays] = useState<number>(DEFAULT_RANGE_DAYS);

  const credentials = async (): Promise<Record<string, string> | null> => {
    const state = await readCredentials(connection.id, connection.providerId);

    if (state.kind === 'open') return { ...state.values };

    toast(
      t(
        state.kind === 'locked'
          ? 'security.keysLocked'
          : 'connections.errorCredentials',
      ),
      'error',
    );

    return null;
  };

  const said = (kind: keyof typeof FAILURE_LABELS, detail?: string) =>
    [t(FAILURE_LABELS[kind]), detail].filter(Boolean).join(' · ');

  const load = async () => {
    setBusy(true);
    const held = await credentials();

    if (!held) {
      setBusy(false);
      return;
    }

    const found = await listAccounts(connection.providerId, held);
    setBusy(false);

    if (!found.ok) {
      toast(said(found.error.kind, found.error.detail), 'error');
      return;
    }

    setReported(found.value);
    await rememberReported(connection.id, found.value);

    if (found.value.length === 0) toast(t('connections.noAccountsReported'));
  };

  useEffect(() => {
    let alive = true;

    void readReported(connection.id).then((held) => {
      if (!alive) return;
      if (held && held.length > 0) setReported(held);
      else void load();
    });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.id]);

  const sync = async () => {
    setBusy(true);
    const held = await credentials();

    if (!held) {
      setBusy(false);
      return;
    }

    const report = await syncConnection(
      {
        connectionId: connection.id,
        providerId: connection.providerId,
        days,
        table,
        baseCurrency,
        now: new Date(),
      },
      held,
    );

    setBusy(false);

    if (!report.ok) {
      toast(said(report.failure), 'error');
      return;
    }

    const { written, skipped, unlinked } = report.outcome;

    if (written === 0 && skipped === 0) {
      toast(t('connections.syncedNothing'));
      return;
    }

    toast(t('connections.syncedSome', { written, skipped }), 'success');

    if (unlinked > 0) toast(t('connections.syncedUnlinked', { unlinked }));
  };

  const when = connection.lastSyncedAt
    ? new Date(connection.lastSyncedAt).toLocaleString(i18n.language)
    : null;

  const linkedFor = (externalId: string) =>
    (linked ?? []).find((row) => row.externalId === externalId) ?? null;

  return (
    <Section
      title={connection.label}
      hint={
        when
          ? t('connections.lastSynced', { when })
          : t('connections.linkAccountsHint')
      }
      action={
        <View className="flex-row items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('connections.loadAccounts')}
            disabled={busy}
            onPress={() => void load()}
            className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon
              name="RefreshCw"
              size={18}
              color={busy ? theme.mutedForeground : theme.foreground}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('connections.disconnect')}
            onPress={() => setRemoving(true)}
            className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Trash2" size={18} color={theme.destructive} />
          </Pressable>
        </View>
      }
    >
      <View className="flex-row items-center gap-2 pb-1">
        <Icon
          name={institution?.icon ?? 'Landmark'}
          size={16}
          color={theme.primary}
        />
        <Text variant="caption">
          {institution ? t(ACCESS_LABELS[institution.access]) : ''}
        </Text>
      </View>

      <Segmented
        value={String(days)}
        onChange={(value) => setDays(Number(value))}
        options={RANGES.map((value) => ({
          value: String(value),
          label: `${value} ${t('connections.days')}`,
        }))}
      />

      <Button
        label={busy ? t('connections.syncing') : t('connections.syncNow')}
        disabled={busy || (linked ?? []).length === 0}
        onPress={() => void sync()}
      />

      {reported === null ? null : (
        <View className="pt-2">
          {reported.map((account) => {
            const match = linkedFor(account.externalId);

            return (
              <SelectRow
                key={account.externalId}
                name={`${account.name} · ${account.currency}`}
                subtitle={
                  match
                    ? t('connections.linkedTo', { name: match.name })
                    : t('connections.notLinked')
                }
                trailing={
                  match ? t('connections.unlink') : t('connections.link')
                }
                onPress={() => {
                  if (match) void unlinkAccount(match.id);
                  else setLinking(account);
                }}
              />
            );
          })}
        </View>
      )}

      <AccountLinkOverlay
        account={linking}
        accounts={own ?? []}
        onClose={() => setLinking(null)}
        onChoose={(accountId) => {
          const chosen = linking;
          setLinking(null);

          if (!chosen) return;

          void linkAccount(accountId, connection.id, chosen.externalId).then(
            () => toast(t('connections.linked'), 'success'),
            (error: unknown) =>
              toast(
                error instanceof Error && error.message === CONNECTION_GONE
                  ? t('connections.errorGone')
                  : [t('connections.linkFailed'), reasonFor(error)]
                      .filter(Boolean)
                      .join(' · '),
                'error',
              ),
          );
        }}
      />

      <Confirm
        visible={removing}
        title={connection.label}
        hint={t('connections.disconnectHint')}
        confirmLabel={t('connections.disconnect')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          setRemoving(false);
          await forgetCredentials(connection.id);
          await forgetReported(connection.id);
          await deleteConnection(connection.id);
        }}
      />
    </Section>
  );
};
