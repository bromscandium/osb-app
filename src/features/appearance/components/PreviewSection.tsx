import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Overlay } from '@/components/overlays/Overlay';
import { SheetScrollView } from '@/components/overlays/SheetScroll';
import { Button } from '@/components/ui/Button';
import { ThemePreview } from './ThemePreview';

export const PreviewSection = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const height = useWindowDimensions().height * 0.62;

  return (
    <>
      <Button
        variant="outline"
        label={t('appearance.openPreview')}
        onPress={() => setOpen(true)}
      />

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <SheetScrollView
          style={{ maxHeight: height }}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ThemePreview />
        </SheetScrollView>

        <View className="pt-3">
          <Button
            variant="outline"
            label={t('common.close')}
            onPress={() => setOpen(false)}
          />
        </View>
      </Overlay>
    </>
  );
};
