import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Confirm } from '@/components/overlays/Confirm';
import { Overlay } from '@/components/overlays/Overlay';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

const LIST_SHARE = 0.6;

interface Props {
  visible: boolean;
  count: number;
  changed: boolean;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
  children: ReactNode;
}

export const FilterShell = ({
  visible,
  count,
  changed,
  onApply,
  onReset,
  onClose,
  children,
}: Props) => {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const [asking, setAsking] = useState(false);

  const leave = () => {
    if (asking) return;
    if (changed) setAsking(true);
    else onClose();
  };

  return (
    <>
      <Confirm
        visible={asking}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          onClose();
        }}
      />
      <Overlay visible={visible && !asking} onClose={leave}>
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
          style={{ flexShrink: 1, maxHeight: window.height * LIST_SHARE }}
          contentContainerStyle={{ paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="gap-6">{children}</View>
        </SheetScrollView>

        <View className="mt-5 flex-row gap-2">
          <View className="flex-1">
            <Button
              variant="outline"
              label={t('transactions.reset')}
              style={{ opacity: count === 0 ? 0.4 : 1 }}
              onPress={() => {
                if (count === 0) return;

                onReset();
                onClose();
              }}
            />
          </View>
          <View className="flex-1">
            <Button
              label={t('transactions.apply')}
              onPress={() => {
                onApply();
                onClose();
              }}
            />
          </View>
        </View>
      </Overlay>
    </>
  );
};

export const useStaged = <T,>(applied: T, visible: boolean) => {
  const [staged, setStaged] = useState(applied);
  const [open, setOpen] = useState(visible);

  if (open !== visible) {
    setOpen(visible);
    if (visible) setStaged(applied);
  }

  return [staged, setStaged] as const;
};

export const differs = (one: unknown, other: unknown): boolean =>
  JSON.stringify(one) !== JSON.stringify(other);
