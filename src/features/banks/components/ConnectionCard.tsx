import { Text } from '@/components/ui/Text';
import type { TranslationKey } from '@/lib/i18n/keys';
import { withTries } from '@/lib/async/tries';
import { useLiveQuery } from '@/lib/db/live';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { useToast } from '@/components/overlays/Toast';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { readCredentials } from '@/features/banks/domain/credentials';
import { institutionById } from '@/features/banks/domain/institutions';
import { Icon } from '@/components/icons/Icon';
import { useTheme } from '@/lib/theme';
import { FAILURE_LABELS, listAccounts } from '@/features/banks/domain/sync';
import {
  CONNECTION_GONE,
  linkAccount,
  linkedAccountsQuery,
  unlinkAccount,
} from '@/lib/db/repositories/connections';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { reasonFor } from '@/lib/errors';
import type { ExternalAccount } from '@/lib/providers/types';
import {
  readReported,
  rememberReported,
} from '@/features/banks/domain/reported';
import { AccountLinkOverlay } from './AccountLinkOverlay';
import { ConnectionSheet } from './ConnectionSheet';

export interface ConnectionRow {
  id: string;
  providerId: string;
  institutionId: string;
  label: string;
  seenThrough: string | null;
  lastCheckedAt: string | null;
  enabled: boolean;
}

interface Props {
  connection: ConnectionRow;
  onReady: (connectionId: string) => void;
}

interface Problem {
  key: TranslationKey;
  error: boolean;
}

const NOT_CONNECTED = 'credentials';

const problemFor = (error: unknown): Problem => {
  const kind = error instanceof Error ? error.message : '';

  if (kind === NOT_CONNECTED)
    return { key: 'connections.notConnected', error: false };

  return {
    key:
      kind in FAILURE_LABELS
        ? FAILURE_LABELS[kind as keyof typeof FAILURE_LABELS]
        : 'common.loadFailed',
    error: true,
  };
};

export const ConnectionCard = ({ connection, onReady }: Props) => {
  const { t } = useTranslation();
  const toast = useToast();
  const theme = useTheme();
  const institution = institutionById(connection.institutionId);

  const { data: linked } = useLiveQuery(linkedAccountsQuery(connection.id));
  const { data: own } = useLiveQuery(accountListQuery());

  const [busy, setBusy] = useState(false);
  const [reported, setReported] = useState<ExternalAccount[] | null>(null);
  const [linking, setLinking] = useState<ExternalAccount | null>(null);
  const [tuning, setTuning] = useState(false);
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    if (tried && linked && own) onReady(connection.id);
  }, [tried, linked, own, onReady, connection.id]);

  const credentials = async (): Promise<Record<string, string> | null> => {
    const state = await readCredentials(connection.id, connection.providerId);

    if (state.kind === 'open') return { ...state.values };

    toast(t('connections.errorCredentials'), 'error');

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
    setProblem(null);
    await rememberReported(connection.id, found.value);

    if (found.value.length === 0) toast(t('connections.noAccountsReported'));
  };

  const fetchReported = async (): Promise<ExternalAccount[]> => {
    const state = await readCredentials(connection.id, connection.providerId);
    if (state.kind !== 'open') throw new Error(NOT_CONNECTED);

    const found = await listAccounts(connection.providerId, {
      ...state.values,
    });
    if (!found.ok) throw new Error(found.error.kind);

    await rememberReported(connection.id, found.value);

    return found.value;
  };

  useEffect(() => {
    let alive = true;

    const settle = (held: ExternalAccount[] | null, error?: unknown) => {
      if (!alive) return;
      if (held) setReported(held);
      else setProblem(problemFor(error));
      setTried(true);
    };

    void withTries(async () => {
      const held = await readReported(connection.id);

      return held && held.length > 0 ? held : fetchReported();
    }, 2).then(settle, (error: unknown) => settle(null, error));

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.id]);

  const linkedFor = (externalId: string) =>
    (linked ?? []).find((row) => row.externalId === externalId) ?? null;

  return (
    <Section
      title={connection.label}
      large
      leading={
        <Icon
          name={institution?.icon ?? 'Landmark'}
          size={26}
          color={theme.primary}
        />
      }
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Settings"
            label={t('settings.title')}
            tone={theme.mutedForeground}
            onPress={() => setTuning(true)}
          />
          <IconButton
            icon="RefreshCw"
            label={t('connections.loadAccounts')}
            tone={theme.primary}
            disabled={busy}
            onPress={() => void load()}
          />
        </View>
      }
    >
      {reported === null && problem ? (
        <Text
          variant="caption"
          tone={problem.error ? 'destructive' : 'muted'}
          className="pt-2"
        >
          {t(problem.key)}
        </Text>
      ) : null}

      {reported?.length === 0 ? (
        <Text variant="caption" className="pt-2">
          {t('connections.noAccountsReported')}
        </Text>
      ) : null}

      {reported === null ? null : (
        <View className="pt-2">
          {reported.map((account, at) => {
            const match = linkedFor(account.externalId);

            return (
              <SelectRow
                key={account.externalId}
                divided={at < reported.length - 1}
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

      <ConnectionSheet
        connectionId={connection.id}
        institutionId={connection.institutionId}
        providerId={connection.providerId}
        label={connection.label}
        visible={tuning}
        onClose={() => setTuning(false)}
      />
    </Section>
  );
};
