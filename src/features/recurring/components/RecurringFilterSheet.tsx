import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ChipGroup } from '@/components/choice/ChipGroup';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { AmountBoundField } from '@/features/transactions/components/AmountBoundField';
import { toggle } from '@/features/transactions/domain/filter';
import { typeTint } from '@/features/transactions/domain/type-chips';
import { useFilterOptions } from '@/features/transactions/hooks/useFilterOptions';
import { recurrenceFrequencies } from '@/lib/db';
import { useTheme } from '@/lib/theme';
import {
  emptyRecurringFilter,
  recurringFilterCount,
  type RecurringFilter,
  type RecurringKind,
} from '../domain/filter';

const KINDS: RecurringKind[] = ['expense', 'income'];

interface Props {
  visible: boolean;
  filter: RecurringFilter;
  onChange: (filter: RecurringFilter) => void;
  onClose: () => void;
}

const AmountRange = ({
  filter,
  onChange,
}: Pick<Props, 'filter' | 'onChange'>) => {
  const { t } = useTranslation();

  return (
    <Stack gap="inline">
      <Text variant="label" tone="muted">
        {t('transactions.amountRange')}
      </Text>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <AmountBoundField
            placeholder={t('transactions.minAmount')}
            value={filter.minAmount}
            onChange={(minAmount) => onChange({ ...filter, minAmount })}
          />
        </View>
        <View className="flex-1">
          <AmountBoundField
            placeholder={t('transactions.maxAmount')}
            value={filter.maxAmount}
            onChange={(maxAmount) => onChange({ ...filter, maxAmount })}
          />
        </View>
      </View>
    </Stack>
  );
};

export const RecurringFilterSheet = ({
  visible,
  filter,
  onChange,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { accounts, categoriesByKind } = useFilterOptions();
  const count = recurringFilterCount(filter);

  return (
    <Overlay visible={visible} onClose={onClose}>
      <OverlayTitle
        action={
          count > 0 ? (
            <Text variant="label" tone="primary">
              {count}
            </Text>
          ) : null
        }
      >
        {t('transactions.filters')}
      </OverlayTitle>

      <SheetScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-6">
          <ChipGroup
            title={t('transactions.period')}
            expanded
            options={recurrenceFrequencies.map((frequency) => ({
              value: frequency,
              label: t(`recurring.frequencies.${frequency}`),
            }))}
            selected={filter.periods}
            onToggle={(period) =>
              onChange({ ...filter, periods: toggle(filter.periods, period) })
            }
          />

          <AmountRange filter={filter} onChange={onChange} />

          <ChipGroup
            title={t('transactions.filterTypes')}
            expanded
            options={KINDS.map((kind) => ({
              value: kind,
              label: t(`transactions.type.${kind}`),
              tint: typeTint(kind, theme),
            }))}
            selected={filter.types}
            onToggle={(kind) =>
              onChange({ ...filter, types: toggle(filter.types, kind) })
            }
          />

          {accounts.length > 0 ? (
            <ChipGroup
              title={t('transactions.filterAccounts')}
              badges
              options={accounts}
              selected={filter.accountIds}
              onToggle={(id) =>
                onChange({
                  ...filter,
                  accountIds: toggle(filter.accountIds, id),
                })
              }
            />
          ) : null}

          {categoriesByKind
            .filter((group) => KINDS.some((kind) => kind === group.kind))
            .map((group) =>
              group.options.length > 0 ? (
                <ChipGroup
                  key={group.kind}
                  title={t(`transactions.filterCategories.${group.kind}`)}
                  badges
                  options={group.options}
                  selected={filter.categoryIds}
                  onToggle={(id) =>
                    onChange({
                      ...filter,
                      categoryIds: toggle(filter.categoryIds, id),
                    })
                  }
                />
              ) : null,
            )}
        </View>
      </SheetScrollView>

      <View className="mt-5 flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="outline"
            label={t('transactions.reset')}
            style={{ opacity: count === 0 ? 0.4 : 1 }}
            onPress={() => {
              if (count === 0) return;

              onChange(emptyRecurringFilter());
              onClose();
            }}
          />
        </View>
        <View className="flex-1">
          <Button label={t('transactions.apply')} onPress={onClose} />
        </View>
      </View>
    </Overlay>
  );
};
