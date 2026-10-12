import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useState } from 'react';

import { Loader } from '@/components/feedback/Loader';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Confirm } from '@/components/overlays/Confirm';
import { EmptyState } from '@/components/states/EmptyState';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { DetailList } from '@/features/transactions/components/DetailList';
import { PickerSheet } from '@/components/choice/PickerSheet';
import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';
import { STATUS_MARKS } from '@/features/transactions/domain/status';
import { asIconName } from '@/components/icons/names';
import { Text } from '@/components/ui/Text';
import {
  detailsOf,
  rateLine,
  syncDetailsOf,
} from '@/features/transactions/domain/details';
import { itemsForQuery } from '@/lib/db/repositories/items';
import {
  NO_PRICE,
  pricedItems,
  pricedTotal,
} from '@/features/transactions/domain/priced-items';
import {
  directionOf,
  isNamedByType,
  SPLIT_ICON,
} from '@/features/transactions/domain/direction';
import { useLiveData } from '@/hooks/useLiveData';
import {
  heldRow,
  heldTags,
  holdRow,
} from '@/features/transactions/domain/held-row';
import { DraftParts } from '@/features/ai/components/DraftParts';
import {
  deleteTransaction,
  setTransactionStatus,
  tagNamesForQuery,
  splitGroupQuery,
  transactionQuery,
} from '@/lib/db/repositories/transactions';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { formatUnsigned, fromMicros, microsFromRaw } from '@/lib/money';
import { baseAmount } from '@/lib/money/base-amount';
import { useTheme } from '@/lib/theme';
import { paintOf } from '@/features/appearance/domain/entity-colors';
import { useFormattingStore } from '@/store/formatting';

const ViewTransactionScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();

  const [removing, setRemoving] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [staging, setStaging] = useState(false);
  const [correcting, setCorrecting] = useState(false);

  const statusOptions = STATUS_MARKS.map((mark) => ({
    value: mark.status,
    label: t(mark.labelKey),
    icon: mark.icon,
    tint: theme[mark.tone],
  }));

  const { data: rows } = useLiveData(
    () => transactionQuery(id),
    ['transactions'],
    [id],
    true,
    heldRow(id),
  );
  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['accounts'],
  );
  const { data: lines } = useLiveData(
    () => itemsForQuery([id]),
    ['transaction_items', 'items'],
    [id],
  );

  const { data: tagRows } = useLiveData(
    () => tagNamesForQuery([id]),
    ['transaction_tags'],
    [id],
    true,
    heldTags(id),
  );

  const groupId = rows?.[0]?.splitGroupId ?? null;

  const { data: siblings } = useLiveData(
    () => splitGroupQuery(groupId ?? ''),
    ['transactions'],
    [groupId],
    groupId !== null,
  );

  const row = rows?.[0] ?? null;
  const standing =
    (accounts ?? []).find((one) => one.id === rows?.[0]?.accountId) ?? null;

  if (rows === undefined) {
    return (
      <Screen back title={t('transactions.view')}>
        <View className="flex-1 items-center justify-center">
          <Loader />
        </View>
      </Screen>
    );
  }

  if (!row) {
    return (
      <Screen back title={t('transactions.view')}>
        <EmptyState icon="Receipt" title={t('transactions.notFound')} />
      </Screen>
    );
  }

  const parts = groupId ? (siblings ?? []) : [];
  const split = parts.length > 1;
  const groupTotal = parts.reduce((sum, part) => sum + Number(part.amount), 0);

  const named = (accountId: string | null) =>
    (accounts ?? []).find((account) => account.id === accountId)?.name ?? null;

  const dates = (value: string, withTime: boolean) =>
    new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'full',
      ...(withTime ? { timeStyle: 'short' } : {}),
    }).format(new Date(value));

  const own = microsFromRaw(row.amount);
  const inBase = baseAmount(row, baseCurrency);
  const category = row.parentCategoryName
    ? `${row.parentCategoryName} › ${row.categoryName ?? ''}`
    : row.categoryName;

  const tagNames = (tagRows ?? []).map((entry) => entry.name).join(', ');

  const bought = split ? [] : pricedItems(lines ?? [], own);
  const countedUp = pricedTotal(bought);

  const accountCurrency =
    (accounts ?? []).find((account) => account.id === row.accountId)
      ?.currency ?? null;

  const charged = row.accountAmount === null ? 0 : Math.abs(row.accountAmount);
  const spent = Math.abs(row.amount);

  const accountRate =
    accountCurrency === null ||
    accountCurrency === row.currency ||
    charged === 0 ||
    spent === 0
      ? null
      : charged / spent;

  const synced = row.connectionLabel !== null;

  const source = {
    ownAmount: formatUnsigned(own, row.currency, { locale: i18n.language }),
    baseAmount:
      row.currency === baseCurrency
        ? null
        : formatUnsigned(inBase, baseCurrency, { locale: i18n.language }),
    received:
      row.counterAmount === null
        ? null
        : formatUnsigned(microsFromRaw(row.counterAmount), row.currency, {
            locale: i18n.language,
          }),
    fee:
      row.fee === null || row.feeCurrency === null
        ? null
        : [
            formatUnsigned(microsFromRaw(row.fee), row.feeCurrency, {
              locale: i18n.language,
            }),
            ...(accountCurrency === null ||
            accountCurrency === row.feeCurrency ||
            row.feeAccountAmount === null
              ? []
              : [
                  formatUnsigned(
                    microsFromRaw(row.feeAccountAmount),
                    accountCurrency,
                    { locale: i18n.language },
                  ),
                ]),
          ].join(' · '),
    rate:
      accountRate === null
        ? null
        : rateLine(
            row.currency,
            accountCurrency ?? baseCurrency,
            accountRate,
            flipped,
          ),
    account: named(row.accountId),
    counterAccount: named(row.counterAccountId),
    category,
    payee: null,
    tags: tagNames,
    when: dates(row.occurredAt, true),
    status: t(`transactions.statuses.${row.status}`),
    origin: t(`transactions.sources.${row.source}`),
    connection: row.connectionLabel,
    recurrence: row.recurrenceFrequency
      ? t(`recurring.frequencies.${row.recurrenceFrequency}`)
      : null,
    reference: row.externalId,
    created: synced && row.createdAt ? dates(row.createdAt, true) : null,
    note: row.note,
  };

  const bankRows = syncDetailsOf(source);

  const details = detailsOf({
    ...source,
    origin: synced ? null : source.origin,
  }).map((detail) => {
    const mark = STATUS_MARKS.find((one) => one.status === row.status);

    if (detail.id === 'status' && mark)
      return { ...detail, icon: mark.icon, tint: theme[mark.tone] };

    if (detail.id === 'category')
      return {
        ...detail,
        icon: split
          ? SPLIT_ICON
          : (asIconName(row.categoryIcon) ?? detail.icon),
        tint: split ? theme.primary : (row.categoryColor ?? theme.primary),
      };

    if (detail.id === 'account')
      return {
        ...detail,
        icon: asIconName(standing?.icon ?? null) ?? detail.icon,
        tint: standing?.color ?? theme.primary,
      };

    if (detail.id === 'tags')
      return {
        ...detail,
        chips: (tagRows ?? []).map((tag) => ({
          key: tag.tagId,
          label: tag.name,
          color: paintOf(tag),
        })),
      };

    if (detail.id === 'ownAmount') {
      const way = directionOf(row.type, row.amount);

      return { ...detail, tint: theme[way.tone], mark: way.icon };
    }

    return detail;
  });

  return (
    <Screen
      scroll
      back
      title={
        isNamedByType(row.type)
          ? t(`transactions.type.${row.type}`)
          : t('transactions.view')
      }
      action={
        <View className="flex-row items-center gap-2">
          <IconButton
            icon="Pencil"
            label={t('common.edit')}
            tone={theme.mutedForeground}
            onPress={() => {
              if (row.type === 'correction') setCorrecting(true);
              else {
                holdRow(row.id, rows, tagRows ?? null);
                router.push(`/transaction/edit/${row.id}`);
              }
            }}
          />

          <IconButton
            icon="Trash2"
            label={t('common.delete')}
            tone={theme.destructive}
            onPress={() => setRemoving(true)}
          />
        </View>
      }
    >
      <Confirm
        visible={removing}
        destructive
        title={t('transactions.deleted')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          void deleteTransaction(row.id).then(() => router.back());
        }}
      />

      <PickerSheet
        visible={staging}
        label={t('transactions.status')}
        sections={[
          {
            key: 'statuses',
            title: t('transactions.status'),
            data: statusOptions,
          },
        ]}
        value={row.status}
        fallbackIcon="Check"
        onChange={(next) => {
          void setTransactionStatus(row.id, next);
        }}
        onClose={() => setStaging(false)}
      />

      <CorrectionOverlay
        visible={correcting}
        accountId={row.accountId}
        currency={row.currency}
        opening={standing?.openingBalance ?? 0}
        counted={row.counted}
        movement={
          (standing?.movement ?? 0) +
          (standing?.counterMovement ?? 0) -
          (row.accountAmount ?? 0) -
          (row.counterAmount ?? 0)
        }
        correctionId={row.id}
        accounts={(accounts ?? []).map((one) => ({
          value: one.id,
          label: one.name,
          hint: one.currency,
          icon: one.icon,
          color: one.color,
        }))}
        onClose={() => setCorrecting(false)}
      />

      <Stack>
        {bought.length > 0 ? (
          <Card>
            <View className="gap-3">
              <Text variant="subheading">{t('settings.items')}</Text>

              {bought.map((item, at) => (
                <View
                  key={`bought-${String(at)}`}
                  className="flex-row items-center gap-3"
                >
                  <View
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: theme.primary }}
                  />
                  <Text variant="label" className="flex-1">
                    {item.name}
                  </Text>
                  <Text
                    variant="label"
                    tone={item.amount === null ? 'muted' : undefined}
                  >
                    {item.amount === null
                      ? NO_PRICE
                      : formatUnsigned(
                          microsFromRaw(item.amount),
                          row.currency,
                          {
                            locale: i18n.language,
                          },
                        )}
                  </Text>
                </View>
              ))}

              {countedUp === null ? null : (
                <View className="gap-2 border-t border-border pt-3">
                  <View className="flex-row items-center gap-3">
                    <Text variant="label" tone="muted" className="flex-1">
                      {t('transactions.itemsTotal')}
                    </Text>
                    <Text variant="label">
                      {formatUnsigned(microsFromRaw(countedUp), row.currency, {
                        locale: i18n.language,
                      })}
                    </Text>
                  </View>

                  {countedUp === Math.abs(own) ? null : (
                    <View className="flex-row items-center gap-3">
                      <Text variant="caption" className="flex-1">
                        {t('transactions.amount')}
                      </Text>
                      <Text variant="caption">
                        {formatUnsigned(own, row.currency, {
                          locale: i18n.language,
                        })}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </Card>
        ) : null}
        {split ? (
          <Card>
            <DraftParts
              parts={parts.map((part) => ({
                amount: Math.abs(fromMicros(microsFromRaw(part.amount))),
                income: part.amount > 0,
                categoryId: part.categoryId,
                accountId: part.accountId,
                note: part.note,
              }))}
              faces={parts.map((part) => ({
                accountCurrency: part.accountCurrency,
                rate:
                  part.accountAmount === null || part.amount === 0
                    ? 1
                    : Math.abs(part.accountAmount / part.amount),
                categoryName: part.categoryName,
                categoryIcon: part.categoryIcon,
                categoryColor: part.categoryColor,
                accountName: part.accountName,
              }))}
              total={Math.abs(fromMicros(microsFromRaw(groupTotal)))}
              currency={row.currency}
              locale={i18n.language}
            />
          </Card>
        ) : null}

        <Card>
          <DetailList
            rows={details}
            onPressRow={(rowId) => {
              if (rowId === 'rate') setFlipped((was) => !was);
              if (rowId === 'status') setStaging(true);
            }}
          />
        </Card>

        {bankRows.length > 0 ? (
          <Card>
            <DetailList rows={bankRows} />
          </Card>
        ) : null}
      </Stack>
    </Screen>
  );
};

export default ViewTransactionScreen;
