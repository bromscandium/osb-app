import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { asIconName } from '@/components/icons/names';
import { Screen } from '@/components/layout/Screen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { useToast } from '@/components/overlays/Toast';
import { reasonFor } from '@/lib/errors';
import { Text } from '@/components/ui/Text';
import { WalletRow } from '@/features/accounts/components/WalletRow';
import { flowOf } from '@/features/accounts/domain/cash-flow';
import { useLiveData } from '@/hooks/useLiveData';
import {
  accountListQuery,
  accountTypeListQuery,
  setAccountSpendable,
  setTypeSpendable,
} from '@/lib/db/repositories/accounts';
import { flowBetweenQuery } from '@/lib/db/repositories/transactions';
import { formatMoney, formatUnsigned, microsFromRaw } from '@/lib/money';
import { useFormattingStore } from '@/store/formatting';
import { addMonths, startOfMonth } from '@/lib/time/day';

const CashFlowScreen = () => {
  const { t, i18n } = useTranslation();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const toast = useToast();

  const span = useMemo(() => {
    const from = startOfMonth(new Date());

    return { from: from.toISOString(), to: addMonths(from, 1).toISOString() };
  }, []);

  const { data: types } = useLiveData(
    () => accountTypeListQuery(),
    ['account_types'],
  );

  const { data: accounts } = useLiveData(
    () => accountListQuery(),
    ['accounts', 'account_types'],
  );

  const { data: rows } = useLiveData(
    () => flowBetweenQuery(span.from, span.to),
    ['transactions', 'accounts'],
    [span.from, span.to],
  );

  const spendable = useMemo(
    () =>
      new Set(
        (types ?? []).filter((type) => type.spendable).map((type) => type.id),
      ),
    [types],
  );

  const flow = useMemo(
    () =>
      flowOf(
        (rows ?? []).map((row) => ({
          type: row.type,
          amount: Number(row.amount ?? 0),
          fxRate: row.fxRate,
          accountTypeId: row.accountTypeId,
          accountSpendable: row.accountSpendable,
          counterAccountTypeId: row.counterAccountTypeId,
          counterAccountSpendable: row.counterAccountSpendable,
        })),
        spendable,
      ),
    [rows, spendable],
  );

  const money = (value: number) =>
    formatUnsigned(microsFromRaw(value), baseCurrency, {
      locale: i18n.language,
    });

  return (
    <Screen scroll back title={t('cashFlow.title')}>
      <Stack>
        <Section title={t('cashFlow.thisMonth')}>
          <View className="flex-row items-center justify-between">
            <Text variant="caption">{t('cashFlow.incoming')}</Text>
            <Text tone="income">{money(Number(flow.incoming))}</Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Text variant="caption">{t('cashFlow.outgoing')}</Text>
            <Text tone="expense">{money(Number(flow.outgoing))}</Text>
          </View>

          <View className="flex-row items-center justify-between border-t border-border pt-3">
            <Text variant="label">{t('cashFlow.net')}</Text>
            <Text
              variant="label"
              tone={Number(flow.net) < 0 ? 'expense' : 'income'}
            >
              {formatMoney(flow.net, baseCurrency, { locale: i18n.language })}
            </Text>
          </View>
        </Section>

        <Section>
          {(types ?? []).map((type) => (
            <View key={type.id}>
              <WalletRow
                name={type.name}
                icon={asIconName(type.icon)}
                color={null}
                size={26}
                value={type.spendable}
                onChange={(value) => {
                  setTypeSpendable(type.id, value).catch((failure: unknown) =>
                    toast(reasonFor(failure) ?? String(failure), 'error'),
                  );
                }}
              />

              {(accounts ?? [])
                .filter(
                  (account) => !account.archived && account.typeId === type.id,
                )
                .map((account) => (
                  <View key={account.id} className="pl-8">
                    <WalletRow
                      name={account.name}
                      icon={asIconName(account.icon)}
                      color={account.color}
                      size={22}
                      value={account.spendable ?? spendable.has(account.typeId)}
                      onChange={(value) =>
                        void setAccountSpendable(account.id, value)
                      }
                    />
                  </View>
                ))}
            </View>
          ))}
        </Section>
      </Stack>
    </Screen>
  );
};

export default CashFlowScreen;
