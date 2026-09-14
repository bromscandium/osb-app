import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { OptionList } from '@/components/choice/OptionList';
import { SearchBar } from '@/components/choice/SearchBar';
import { Segmented } from '@/components/choice/Segmented';
import { SideRail } from '@/components/choice/SideRail';
import { EntityRow } from '@/components/rows/EntityRow';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { ToggleRow } from '@/components/rows/ToggleRow';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Choice } from '@/components/ui/Choice';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { DetailList } from '@/features/transactions/components/DetailList';
import { TransactionCard } from '@/features/transactions/components/TransactionCard';
import { PeriodBar } from '@/features/reports/components/PeriodBar';
import { detailsOf } from '@/features/transactions/domain/details';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import { useTheme, type ThemeColor } from '@/lib/theme';

const SWATCHES: ThemeColor[] = [
  'background',
  'card',
  'cardElevated',
  'primary',
  'accent',
  'muted',
  'border',
  'income',
  'expense',
  'transfer',
  'destructive',
];

const SPENT = -342_600_000;
const EARNED = 1_250_000_000;
const CURRENCY = 'UAH';

type Kind = 'expense' | 'income';

export const ThemePreview = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const locale = i18n.language;

  const [kind, setKind] = useState<Kind>('expense');
  const [picked, setPicked] = useState<Kind>('expense');
  const [chips, setChips] = useState<string[]>(['weekly']);
  const [on, setOn] = useState(true);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('overview');

  const spent = microsFromRaw(SPENT);
  const earned = microsFromRaw(EARNED);

  const details = detailsOf({
    ownAmount: formatUnsigned(spent, CURRENCY, { locale }),
    baseAmount: null,
    received: null,
    rate: null,
    account: t('tabs.accounts'),
    counterAccount: null,
    category: t('appearance.previewHeading'),
    payee: null,
    tags: null,
    when: new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(
      new Date(),
    ),
    type: t('transactions.type.expense'),
    status: t('transactions.statuses.accepted'),
    origin: t('transactions.sources.manual'),
    connection: null,
    recurrence: null,
    reference: null,
    created: null,
    note: null,
  }).map((detail) =>
    detail.id === 'ownAmount' ? { ...detail, tint: theme.expense } : detail,
  );

  return (
    <View className="gap-4">
      <PeriodBar
        label={t('appearance.preview')}
        previousLabel={t('reports.previousPeriod')}
        nextLabel={t('reports.nextPeriod')}
        latest
        onStep={() => undefined}
        onPress={() => undefined}
      />

      <SearchBar
        inline
        value={query}
        placeholder={t('common.search')}
        clearLabel={t('common.close')}
        createLabel={t('common.save')}
        onChange={setQuery}
        onCreate={() => undefined}
      />

      <Card>
        <TransactionCard
          locale={locale}
          face={{
            type: 'expense',
            title: t('appearance.previewHeading'),
            categoryName: t('appearance.previewHeading'),
            categoryIcon: 'ShoppingBag',
            accountName: t('tabs.accounts'),
            amount: spent,
            currency: CURRENCY,
          }}
        />
      </Card>

      <Card>
        <DetailList rows={details} />
      </Card>

      <Card>
        <Segmented
          value={kind}
          onChange={setKind}
          options={[
            { value: 'expense', label: t('transactions.type.expense') },
            { value: 'income', label: t('transactions.type.income') },
          ]}
        />

        <View className="flex-row gap-2 pt-3">
          <View className="flex-1">
            <Button label={t('common.save')} />
          </View>
          <View className="flex-1">
            <Button variant="outline" label={t('common.cancel')} />
          </View>
        </View>

        <View className="flex-row items-center gap-2 pt-3">
          <Button variant="secondary" size="sm" label={t('common.edit')} />
          <Button variant="destructive" size="sm" label={t('common.delete')} />
          <IconButton
            icon="Pencil"
            label={t('common.edit')}
            tone={theme.mutedForeground}
            onPress={() => undefined}
          />
        </View>
      </Card>

      <Card>
        <EntityRow
          name={t('tabs.accounts')}
          subtitle={t('appearance.previewBody')}
          trailing={formatUnsigned(earned, CURRENCY, { locale })}
          fallback="Wallet"
          onPress={() => undefined}
        />

        <SelectRow
          name={t('transactions.type.income')}
          trailing={formatUnsigned(earned, CURRENCY, { locale })}
          leading={<Choice checked />}
          selected
          divided={false}
          onPress={() => undefined}
        />
      </Card>

      <Section title={t('appearance.preview')}>
        <OptionList
          selected={picked}
          onSelect={setPicked}
          options={[
            { value: 'expense', label: t('transactions.type.expense') },
            { value: 'income', label: t('transactions.type.income') },
          ]}
        />

        <ToggleRow
          label={t('appearance.previewHeading')}
          value={on}
          onValueChange={setOn}
        />

        <ChipGroup
          options={[
            { value: 'weekly', label: t('recurring.frequencies.weekly') },
            { value: 'monthly', label: t('recurring.frequencies.monthly') },
            { value: 'yearly', label: t('recurring.frequencies.yearly') },
          ]}
          selected={chips}
          onToggle={(value) =>
            setChips((held) =>
              held.includes(value)
                ? held.filter((one) => one !== value)
                : [...held, value],
            )
          }
        />
      </Section>

      <Card>
        <View className="h-40 flex-row">
          <SideRail
            value={tab}
            onChange={setTab}
            options={[
              {
                value: 'overview',
                label: t('reports.tabOverview'),
                icon: 'LayoutDashboard',
              },
              {
                value: 'flow',
                label: t('reports.tabFlow'),
                icon: 'ArrowLeftRight',
              },
            ]}
          />

          <View className="flex-1 items-center justify-center">
            <TransactionCard
              locale={locale}
              face={{
                type: 'income',
                title: t('transactions.type.income'),
                amount: earned,
                currency: CURRENCY,
              }}
            />
          </View>
        </View>
      </Card>

      <Card>
        <View className="flex-row flex-wrap gap-3">
          {SWATCHES.map((token) => (
            <View key={token} className="items-center gap-1">
              <View
                className="h-10 w-10 rounded-lg border border-border"
                style={{ backgroundColor: theme[token] }}
              />
              <Text variant="caption">{token}</Text>
            </View>
          ))}
        </View>
      </Card>
    </View>
  );
};
