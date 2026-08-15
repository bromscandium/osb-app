import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { OverlayBody } from '@/components/overlays/OverlayBody';
import { OverlayTitle } from '@/components/overlays/OverlayTitle';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { TransactionCard } from '@/features/transactions/components/TransactionCard';
import type { TransactionFace } from '@/features/transactions/components/TransactionCard';

export const SHOWN_AT_ONCE = 3;

export interface CitedFace extends TransactionFace {
  id: string;
}

interface Props {
  faces: readonly CitedFace[];
  locale: string;
  onOpen: (id: string) => void;
}

export const CitedTransactions = ({ faces, locale, onOpen }: Props) => {
  const { t } = useTranslation();
  const [showingAll, setShowingAll] = useState(false);

  if (faces.length === 0) return null;

  const shown = faces.slice(0, SHOWN_AT_ONCE);
  const rest = faces.length - shown.length;

  const one = (face: CitedFace) => (
    <Pressable
      key={face.id}
      accessibilityRole="button"
      onPress={() => onOpen(face.id)}
      className="active:opacity-70"
    >
      <Card>
        <TransactionCard face={face} locale={locale} />
      </Card>
    </Pressable>
  );

  return (
    <View className="gap-2 pt-3">
      {shown.map(one)}

      {rest > 0 ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowingAll(true)}
          className="py-2 active:opacity-70"
        >
          <Text variant="label" tone="primary">
            {t('ai.showAllCited', { count: faces.length })}
          </Text>
        </Pressable>
      ) : null}

      <Overlay visible={showingAll} onClose={() => setShowingAll(false)}>
        <OverlayTitle>{t('ai.cited')}</OverlayTitle>

        <OverlayBody>
          <ScrollView>
            <View className="gap-2">
              {faces.map((face) => (
                <Pressable
                  key={face.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setShowingAll(false);
                    onOpen(face.id);
                  }}
                  className="active:opacity-70"
                >
                  <Card>
                    <TransactionCard face={face} locale={locale} />
                  </Card>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </OverlayBody>
      </Overlay>
    </View>
  );
};
