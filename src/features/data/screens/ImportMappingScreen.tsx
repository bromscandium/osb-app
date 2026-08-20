import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/Screen';
import { Loader } from '@/components/feedback/Loader';
import { Stack } from '@/components/layout/Stack';
import { PickerSheet } from '@/components/choice/PickerSheet';
import type { OptionSection } from '@/components/choice/OptionList';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { useToast } from '@/components/overlays/Toast';
import { Button } from '@/components/ui/Button';
import { typeLabel } from '@/features/accounts/domain/type-names';
import { importMessage } from '@/features/data/domain/import-summary';
import { importBluecoins } from '@/features/data/domain/importer';
import { readImportPreview } from '@/features/data/domain/fydb-preview';
import {
  NEW_CHOICE,
  SKIP_CHOICE,
  accountChoice,
  accountChoiceFrom,
  accountChoiceValue,
  defaultPlan,
  previewGroups,
  typeChoice,
  typeChoiceFrom,
  typeChoiceValue,
  withAccountChoice,
  withTypeChoice,
  type ImportPlan,
  type ImportPreview,
} from '@/features/data/domain/import-plan';
import { useLiveData } from '@/hooks/useLiveData';
import { useTheme } from '@/lib/theme';
import { Icon } from '@/components/icons/Icon';
import { EntityBadge } from '@/components/rows/EntityBadge';
import { asIconName } from '@/components/icons/names';
import {
  accountListQuery,
  accountTypeListQuery,
} from '@/lib/db/repositories/accounts';
import { reasonFor } from '@/lib/errors';
import { useFormattingStore } from '@/store/formatting';

const EMPTY_PREVIEW: ImportPreview = { types: [], accounts: [] };

type Picking =
  | { kind: 'account'; key: number; currency: string }
  | { kind: 'type'; key: number }
  | null;

const ImportMappingScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const toast = useToast();
  const theme = useTheme();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const setBaseCurrency = useFormattingStore((state) => state.setBaseCurrency);

  const found = useMemo(() => readImportPreview(baseCurrency), [baseCurrency]);
  const preview = found ?? EMPTY_PREVIEW;
  const groups = useMemo(() => previewGroups(preview), [preview]);

  const { data: heldAccounts } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );
  const { data: heldTypes } = useLiveData(
    () => accountTypeListQuery(),
    ['account_types'],
  );

  const accounts = useMemo(
    () =>
      (heldAccounts ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        currency: row.currency,
        icon: row.icon,
        color: row.color,
      })),
    [heldAccounts],
  );
  const types = useMemo(
    () =>
      (heldTypes ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        icon: row.icon,
      })),
    [heldTypes],
  );

  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [picking, setPicking] = useState<Picking>(null);
  const [busy, setBusy] = useState(false);

  const fresh = { icon: 'Save' as const, tint: theme.income };
  const gone = { icon: 'X' as const, tint: theme.destructive };
  const already = { icon: 'Check' as const, tint: theme.primary };

  const MARKS = {
    new: fresh,
    existing: already,
    skip: gone,
  } as const;

  const stateMark = (kind: 'new' | 'existing' | 'skip') => (
    <View
      className="items-center justify-center rounded-full"
      style={{
        width: 22,
        height: 22,
        backgroundColor: `${MARKS[kind].tint}26`,
      }}
    >
      <Icon name={MARKS[kind].icon} size={13} color={MARKS[kind].tint} />
    </View>
  );

  const ownMark = (name: string, icon: string | null, color: string | null) => (
    <EntityBadge
      name={name}
      icon={asIconName(icon)}
      color={color}
      fallback="Wallet"
      size={22}
    />
  );

  const accountMark = (key: number) => {
    const chosen = accountChoice(held, key);
    if (chosen.kind !== 'existing') return stateMark(chosen.kind);

    const mine = accounts.find((row) => row.id === chosen.id);

    return mine
      ? ownMark(mine.name, mine.icon, mine.color)
      : stateMark('existing');
  };

  const typeMark = (key: number) => {
    const chosen = typeChoice(held, key);
    if (chosen.kind !== 'existing') return stateMark(chosen.kind);

    const mine = types.find((row) => row.id === chosen.id);

    return mine
      ? ownMark(typeLabel(mine.name, t), mine.icon, null)
      : stateMark('existing');
  };

  const ready = heldAccounts !== undefined && heldTypes !== undefined;
  const held = plan ?? defaultPlan(preview, accounts, types);

  const accountName = (key: number): string => {
    const chosen = accountChoice(held, key);
    if (chosen.kind === 'new') return t('data.mapNew');
    if (chosen.kind === 'skip') return t('data.mapSkip');

    return (
      accounts.find((row) => row.id === chosen.id)?.name ?? t('data.mapNew')
    );
  };

  const typeName = (key: number): string => {
    const chosen = typeChoice(held, key);
    if (chosen.kind === 'new') return t('data.mapNew');
    if (chosen.kind === 'skip') return t('data.mapSkip');

    const mine = types.find((row) => row.id === chosen.id);

    return mine ? typeLabel(mine.name, t) : t('data.mapNew');
  };

  const accountSections = (
    currency: string,
  ): readonly OptionSection<string>[] => [
    {
      key: 'ways',
      title: t('data.mapNew'),
      data: [
        { value: NEW_CHOICE, label: t('data.mapNew'), ...fresh },
        { value: SKIP_CHOICE, label: t('data.mapSkip'), ...gone },
      ],
    },
    {
      key: 'mine',
      title: t('data.mapExisting'),
      data: accounts
        .filter((row) => row.currency === currency)
        .map((row) => ({
          value: row.id,
          label: row.name,
          hint: row.currency,
          icon: row.icon,
          color: row.color,
        })),
    },
  ];

  const typeSections: readonly OptionSection<string>[] = [
    {
      key: 'ways',
      title: t('data.mapNew'),
      data: [
        { value: NEW_CHOICE, label: t('data.mapNew'), ...fresh },
        { value: SKIP_CHOICE, label: t('data.mapSkip'), ...gone },
      ],
    },
    {
      key: 'mine',
      title: t('data.mapExisting'),
      data: types.map((row) => ({
        value: row.id,
        label: typeLabel(row.name, t),
        icon: row.icon,
      })),
    },
  ];

  const chosenValue =
    picking === null
      ? null
      : picking.kind === 'account'
        ? accountChoiceValue(accountChoice(held, picking.key))
        : typeChoiceValue(typeChoice(held, picking.key));

  const pick = (value: string) => {
    if (!picking) return;

    setPlan(
      picking.kind === 'account'
        ? withAccountChoice(held, picking.key, accountChoiceFrom(value))
        : withTypeChoice(held, picking.key, typeChoiceFrom(value)),
    );
    setPicking(null);
  };

  const start = async () => {
    setBusy(true);

    try {
      const summary = await importBluecoins(baseCurrency, held);
      if (summary.baseCurrency) await setBaseCurrency(summary.baseCurrency);

      const message = importMessage(summary);
      const base = t(message.key, message.values);

      toast(
        message.skippedKey
          ? `${base} ${t(message.skippedKey, { count: message.skipped })}`
          : base,
        'success',
      );
      router.back();
    } catch (failure) {
      toast(reasonFor(failure) ?? String(failure), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (busy)
    return (
      <Screen back title={t('data.mapTitle')}>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );

  return (
    <Screen scroll back title={t('data.mapTitle')}>
      <Stack>
        {groups.map((group) => (
          <Section
            key={group.type ? `type-${group.type.key}` : 'loose'}
            title={group.type ? group.type.name : t('data.mapAccounts')}
          >
            {group.type ? (
              <SelectRow
                name={t('accounts.type')}
                leading={typeMark(group.type.key)}
                trailing={typeName(group.type.key)}
                onPress={() => {
                  if (ready && group.type)
                    setPicking({ kind: 'type', key: group.type.key });
                }}
              />
            ) : null}

            {group.accounts.map((account) => (
              <View key={account.key} className="pl-4">
                <SelectRow
                  name={account.name}
                  subtitle={`${account.currency} · ${account.transactions}`}
                  leading={accountMark(account.key)}
                  trailing={accountName(account.key)}
                  onPress={() => {
                    if (!ready) return;

                    setPicking({
                      kind: 'account',
                      key: account.key,
                      currency: account.currency,
                    });
                  }}
                />
              </View>
            ))}
          </Section>
        ))}

        <Button
          label={t('data.mapStart')}
          disabled={busy || !ready}
          onPress={() => void start()}
        />
      </Stack>

      <PickerSheet
        visible={picking !== null}
        label={t('data.mapChoose')}
        sections={
          picking === null || picking.kind === 'type'
            ? typeSections
            : accountSections(picking.currency)
        }
        value={chosenValue}
        fallbackIcon="Wallet"
        searchPlaceholder={t('common.search')}
        onChange={pick}
        onClose={() => setPicking(null)}
      />
    </Screen>
  );
};

export default ImportMappingScreen;
