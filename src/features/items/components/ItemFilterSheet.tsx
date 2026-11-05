import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Field } from '@/components/fields/Field';
import { Stack } from '@/components/layout/Stack';
import { Overlay } from '@/components/overlays/Overlay';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { SECTION_KINDS } from '@/features/transactions/domain/kind-sections';
import {
  activeItemFilterCount,
  emptyItemFilter,
  readAtLeast,
  type ItemFilter,
} from '../domain/filter';
import { ITEM_ORDER_LABELS, itemOrders } from '../domain/order';

interface Props {
  visible: boolean;
  filter: ItemFilter;
  onChange: (filter: ItemFilter) => void;
  onClose: () => void;
}

export const ItemFilterSheet = ({
  visible,
  filter,
  onChange,
  onClose,
}: Props) => {
  const { t } = useTranslation();
  const count = activeItemFilterCount(filter);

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
          <Stack gap="inline">
            <Text variant="label" tone="muted">
              {t('items.sort')}
            </Text>
            <Segmented
              value={filter.order}
              onChange={(order) => onChange({ ...filter, order })}
              options={itemOrders.map((value) => ({
                value,
                label: t(ITEM_ORDER_LABELS[value]),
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
            label={t('items.atLeast')}
            keyboardType="numeric"
            value={filter.atLeast === 0 ? '' : String(filter.atLeast)}
            onChangeText={(typed) =>
              onChange({ ...filter, atLeast: readAtLeast(typed) })
            }
          />
        </View>
      </SheetScrollView>

      <View className="mt-5 flex-row gap-2">
        <View className="flex-1">
          <Button
            variant="outline"
            label={t('transactions.reset')}
            disabled={count === 0}
            onPress={() => onChange(emptyItemFilter())}
          />
        </View>
        <View className="flex-1">
          <Button label={t('transactions.apply')} onPress={onClose} />
        </View>
      </View>
    </Overlay>
  );
};
