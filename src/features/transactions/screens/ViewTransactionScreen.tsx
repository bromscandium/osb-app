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
import { HeaderActions } from '@/components/navigation/HeaderActions';
import { DetailList } from '@/features/transactions/components/DetailList';
import { BoughtItemsCard } from '@/features/transactions/components/BoughtItemsCard';
import { PickerSheet } from '@/components/choice/PickerSheet';
import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';
import { STATUS_MARKS } from '@/features/transactions/domain/status';
import {
  detailsOf,
  moneyDetailsOf,
  whenDetailOf,
} from '@/features/transactions/domain/details';
import { pricedItems } from '@/features/transactions/domain/priced-items';
import { isNamedByType } from '@/features/transactions/domain/direction';
import { holdRow } from '@/features/transactions/domain/held-row';
import {
  balanceLines,
  correctionMovement,
  decorateDetails,
  draftPartsOf,
  viewReady,
  chargedFee,
  viewSource,
  type AccountFace,
  type BalanceReading,
  type SplitSibling,
  type StandingAccount,
  type TagName,
  type ViewedRow,
} from '@/features/transactions/domain/view-details';
import { DraftParts } from '@/features/ai/components/DraftParts';
import {
  deleteTransaction,
  setTransactionStatus,
} from '@/lib/db/repositories/transactions';
import { useViewedTransaction } from '@/features/transactions/hooks/useViewedTransaction';
import { microsFromRaw } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { useFormattingStore } from '@/store/formatting';

const ViewActions = ({
  row,
  rows,
  tagRows,
  onCorrect,
  onRemove,
}: {
  row: ViewedRow;
  rows: ViewedRow[];
  tagRows: TagName[] | undefined;
  onCorrect: () => void;
  onRemove: () => void;
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();

  return (
    <HeaderActions
      items={[
        {
          key: 'edit',
          icon: 'Pencil',
          sf: 'pencil',
          label: t('common.edit'),
          tone: theme.mutedForeground,
          onPress: () => {
            if (row.type === 'correction') onCorrect();
            else {
              holdRow(row.id, rows, tagRows ?? null);
              router.push(`/transaction/edit/${row.id}`);
            }
          },
        },
        {
          key: 'delete',
          icon: 'Trash2',
          sf: 'trash',
          label: t('common.delete'),
          tone: theme.destructive,
          onPress: onRemove,
        },
      ]}
    />
  );
};

const StatusSheet = ({
  row,
  visible,
  onClose,
}: {
  row: ViewedRow;
  visible: boolean;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const statusOptions = STATUS_MARKS.map((mark) => ({
    value: mark.status,
    label: t(mark.labelKey),
    icon: mark.icon,
    tint: theme[mark.tone],
  }));

  return (
    <PickerSheet
      visible={visible}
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
      onClose={onClose}
    />
  );
};

const RowCorrection = ({
  row,
  accounts,
  visible,
  onClose,
}: {
  row: ViewedRow;
  accounts: StandingAccount[] | undefined;
  visible: boolean;
  onClose: () => void;
}) => {
  const standing =
    (accounts ?? []).find((one) => one.id === row.accountId) ?? null;

  return (
    <CorrectionOverlay
      visible={visible}
      accountId={row.accountId}
      currency={row.currency}
      opening={standing?.openingBalance ?? 0}
      counted={row.counted}
      movement={correctionMovement(standing, row)}
      correctionId={row.id}
      accounts={(accounts ?? []).map((one) => ({
        value: one.id,
        label: one.name,
        hint: one.currency,
        icon: one.icon,
        color: one.color,
      }))}
      onClose={onClose}
    />
  );
};

interface ViewedProps {
  row: ViewedRow;
  rows: ViewedRow[];
  faces: AccountFace[] | undefined;
  balances: BalanceReading[] | undefined;
  accounts: StandingAccount[] | undefined;
  lines: { name: string; amount: number | null }[] | undefined;
  tagRows: TagName[] | undefined;
  groupId: string | null;
  siblings: SplitSibling[] | undefined;
}

const useStatusLabels = (row: ViewedRow) => {
  const { t } = useTranslation();

  return {
    status: t(`transactions.statuses.${row.status}`),
    recurrence: row.recurrenceFrequency
      ? t(`recurring.frequencies.${row.recurrenceFrequency}`)
      : null,
  };
};

const useDetailRows = (
  { row, faces, balances, tagRows }: ViewedProps,
  split: boolean,
  flipped: boolean,
  itemised: boolean,
) => {
  const { i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const theme = useTheme();

  const face = (accountId: string | null) =>
    (faces ?? []).find((one) => one.id === accountId) ?? null;
  const mine = face(row.accountId);
  const labels = useStatusLabels(row);
  const tags = tagRows ?? [];

  const source = viewSource(row, {
    locale: i18n.language,
    baseCurrency,
    accountCurrency: mine?.currency ?? null,
    flipped,
    account: mine?.name ?? null,
    counterAccount: face(row.counterAccountId)?.name ?? null,
    ...balanceLines(row, balances ?? [], i18n.language),
    tags: tags.map((entry) => entry.name).join(', '),
    ...labels,
  });
  const shown = itemised ? { ...source, fee: null } : source;
  const decor = {
    row,
    split,
    mine,
    counter: face(row.counterAccountId),
    tags,
    palette: theme,
  };

  return {
    details: decorateDetails(detailsOf(shown), decor),
    money: decorateDetails(moneyDetailsOf(shown), decor),
    when: whenDetailOf(shown),
  };
};

const ViewedTransaction = (props: ViewedProps) => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { row, rows, lines, groupId, siblings } = props;

  const [removing, setRemoving] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [staging, setStaging] = useState(false);
  const [correcting, setCorrecting] = useState(false);

  const parts = groupId ? (siblings ?? []) : [];
  const split = parts.length > 1;
  const own = microsFromRaw(row.amount);
  const bought = split ? [] : pricedItems(lines ?? [], own);
  const { details, money, when } = useDetailRows(
    props,
    split,
    flipped,
    bought.length > 0,
  );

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
        <ViewActions
          row={row}
          rows={rows}
          tagRows={props.tagRows}
          onCorrect={() => setCorrecting(true)}
          onRemove={() => setRemoving(true)}
        />
      }
    >
      <Confirm
        visible={removing}
        destructive
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          void deleteTransaction(row.id).then(() => router.back());
        }}
      />

      <StatusSheet
        row={row}
        visible={staging}
        onClose={() => setStaging(false)}
      />

      <RowCorrection
        row={row}
        accounts={props.accounts}
        visible={correcting}
        onClose={() => setCorrecting(false)}
      />

      <Stack>
        {bought.length > 0 ? (
          <BoughtItemsCard
            bought={bought}
            own={own}
            currency={row.currency}
            locale={i18n.language}
            dot={row.categoryColor ?? undefined}
            fee={chargedFee(row)}
          />
        ) : null}
        {split ? (
          <Card>
            <DraftParts
              {...draftPartsOf(parts)}
              currency={row.currency}
              locale={i18n.language}
            />
          </Card>
        ) : null}

        <Card className="px-4 py-1">
          <DetailList
            rows={details}
            onPressRow={(rowId) => {
              if (rowId === 'status') setStaging(true);
            }}
          />
        </Card>

        {money.length > 0 ? (
          <Card className="px-4 py-1">
            <DetailList
              rows={money}
              onPressRow={(rowId) => {
                if (rowId === 'rate') setFlipped((was) => !was);
              }}
            />
          </Card>
        ) : null}

        <Card className="px-4 py-1">
          <DetailList rows={when} />
        </Card>
      </Stack>
    </Screen>
  );
};

const ViewTransactionScreen = () => {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const viewed = useViewedTransaction(id);
  const { rows, row } = viewed;

  if (rows === undefined || (row !== null && !viewReady({ ...viewed, row }))) {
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

  return <ViewedTransaction {...viewed} rows={rows} row={row} />;
};

export default ViewTransactionScreen;
