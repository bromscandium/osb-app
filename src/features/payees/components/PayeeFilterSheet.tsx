import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Field } from '@/components/fields/Field';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SECTION_KINDS } from '@/features/transactions/domain/kind-sections';
import {
  activePayeeFilterCount,
  emptyPayeeFilter,
  readAtLeast,
  type PayeeFilter,
} from '../domain/filter';
import { PAYEE_ORDER_LABELS, payeeOrders } from '../domain/order';

interface Props {
  visible: boolean;
  filter: PayeeFilter;
  onChange: (filter: PayeeFilter) => void;
  onClose: () => void;
}

export const PayeeFilterSheet = ({
  visible,
  filter,
  onChange,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const count = activePayeeFilterCount(filter);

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

      <ScrollView
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ paddingBottom: 12 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-6">
          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('transactions.sort')}
            </Text>
            <Segmented
              value={filter.order}
              onChange={(order) => onChange({ ...filter, order })}
              options={payeeOrders.map((value) => ({
                value,
                label: t(PAYEE_ORDER_LABELS[value]),
              }))}
            />
          </Stack>

          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('transactions.filterTypes')}
            </Text>
            <Segmented
              value={filter.kind}
              onChange={(kind) => onChange({ ...filter, kind })}
              options={SECTION_KINDS.map((value) => ({
                value,
                label: t(`transactions.type.${value}`),
              }))}
            />
          </Stack>

          <Field
            label={t('payees.atLeast')}
            keyboardType="numeric"
            value={filter.atLeast === 0 ? '' : String(filter.atLeast)}
            onChangeText={(typed) =>
              onChange({ ...filter, atLeast: readAtLeast(typed) })
            }
          />
        </View>
      </ScrollView>

      <View className="mt-5 flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="outline"
            label={t('transactions.reset')}
            disabled={count === 0}
            onPress={() => onChange(emptyPayeeFilter())}
          />
        </View>
        <View className="flex-1">
          <Button label={t('transactions.apply')} onPress={onClose} />
        </View>
      </View>
    </Overlay>
  );
};
