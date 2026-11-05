import { syncBackgroundTask } from '@/features/background/register';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { SecretField } from '@/components/fields/SecretField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stack } from '@/components/layout/Stack';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/overlays/Toast';
import type { Institution } from '@/features/banks/domain/institutions';
import { writeCredentials } from '@/features/banks/domain/credentials';
import { FAILURE_LABELS, listAccounts } from '@/features/banks/domain/sync';
import {
  connectionForInstitution,
  createConnection,
} from '@/lib/db/repositories/connections';
import { providerById } from '@/lib/providers/registry';
import { useTheme } from '@/lib/theme';
import { useTransactionPrefs } from '@/store/transaction-prefs';

interface Props {
  institution: Institution;
  connected: boolean;
  onConnected: (connectionId: string) => void;
}

export const BankConnectRow = ({
  institution,
  connected,
  onConnected,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const toast = useToast();
  const draftFirst = useTransactionPrefs((state) => state.bankDraftFirst);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const provider = providerById(institution.providerId ?? null);
  const fields = provider?.fields ?? [];
  const ready =
    provider !== null &&
    fields.every((field) => (typed[field.id] ?? '').trim().length > 0);

  const connect = async () => {
    if (!provider) return;

    setBusy(true);
    const found = await listAccounts(provider.id, typed);

    if (!found.ok) {
      setBusy(false);
      toast(t(FAILURE_LABELS[found.error.kind]), 'error');
      return;
    }

    const held = await connectionForInstitution(institution.id);

    const id =
      held ??
      (await createConnection({
        providerId: provider.id,
        institutionId: institution.id,
        label: institution.name,
        writeAs: draftFirst ? 'draft' : 'accepted',
      }));

    await writeCredentials(id, typed);

    await syncBackgroundTask();

    setBusy(false);
    setTyped({});
    onConnected(id);
  };

  return (
    <Card>
      <Stack gap="field">
        <View className="flex-row items-center gap-2">
          <Icon name={institution.icon} size={18} color={theme.primary} />
          <Text variant="label" className="shrink">
            {institution.name}
          </Text>
          {connected ? (
            <Icon name="CircleCheck" size={16} color={theme.income} />
          ) : null}
        </View>

        {fields.map((field, at) => {
          const set = (value: string) =>
            setTyped((held) => ({ ...held, [field.id]: value }));

          const input = field.secret ? (
            <SecretField
              revealLabel={t('security.reveal')}
              hideLabel={t('security.hide')}
              placeholder={t(field.labelKey)}
              value={typed[field.id] ?? ''}
              onChangeText={set}
            />
          ) : (
            <Input
              placeholder={t(field.labelKey)}
              value={typed[field.id] ?? ''}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={set}
            />
          );

          return (
            <View key={field.id} className="flex-row items-stretch gap-2">
              <View className="flex-1">{input}</View>

              {at === fields.length - 1 ? (
                <Button
                  variant="outline"
                  disabled={!ready || busy}
                  label={t('apiKeys.check')}
                  onPress={() => void connect()}
                />
              ) : null}
            </View>
          );
        })}
      </Stack>
    </Card>
  );
};
