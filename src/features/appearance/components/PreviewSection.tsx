import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { ScrollArea } from '@/components/layout/ScrollArea';
import { Overlay } from '@/components/overlays/Overlay';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { ThemePreview } from './ThemePreview';

export const PreviewSection = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const height = useWindowDimensions().height * 0.62;

  return (
    <>
      <Section
        title={t('appearance.preview')}
        hint={t('appearance.previewHint')}
      >
        <Button
          variant="outline"
          label={t('appearance.openPreview')}
          onPress={() => setOpen(true)}
        />
      </Section>

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <ScrollArea style={{ height }}>
          <ThemePreview />
        </ScrollArea>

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
