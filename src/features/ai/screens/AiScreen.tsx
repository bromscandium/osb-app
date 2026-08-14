import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ChatPanel, DIGEST_DAYS } from '@/features/ai/components/ChatPanel';
import { VendorSection } from '@/features/ai/components/VendorSection';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';

const views = ['chat', 'setup'] as const;
type AiView = (typeof views)[number];

const AiScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<AiView>('chat');

  useTabEdgeSwipe(views.indexOf(view) === 0);

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.ai')}
      headerBelow={
        <Segmented
          value={view}
          onChange={setView}
          options={views.map((value) => ({
            value,
            label: t(`ai.view.${value}`),
          }))}
        />
      }
    >
      <TabPager
        index={views.indexOf(view)}
        onIndexChange={(at) => setView(views[at] ?? 'chat')}
      >
        <ChatPanel />

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <VendorSection />

            <Section title={t('ai.privacy')}>
              <Text variant="caption">
                {t('ai.askPrivacy', { days: DIGEST_DAYS })}
              </Text>
              <Text variant="caption" className="pt-2">
                {t('ai.privacyHint')}
              </Text>
              <Text variant="caption" className="pt-2">
                {t('settings.aiKeyHint')}
              </Text>
            </Section>
          </Stack>
        </ScrollArea>
      </TabPager>
    </DrawerScreen>
  );
};

export default AiScreen;
