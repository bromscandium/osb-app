import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Segmented } from '@/components/choice/Segmented';
import { Icon } from '@/components/icons/Icon';
import { Confirm } from '@/components/overlays/Confirm';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Button } from '@/components/ui/Button';
import { LAYOUT } from '@/config/spacing';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { VendorSection } from '@/features/ai/components/VendorSection';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';
import { useRouter } from 'expo-router';
import { useTheme } from '@/lib/theme';
import { useChatStore } from '@/store/chat';

const views = ['chat', 'setup'] as const;
type AiView = (typeof views)[number];

const AiScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<AiView>('chat');
  const [clearing, setClearing] = useState(false);
  const theme = useTheme();
  const router = useRouter();
  const clear = useChatStore((state) => state.clear);
  const anyMessages = useChatStore((state) => state.messages.length > 0);

  useTabEdgeSwipe(views.indexOf(view) === 0);

  return (
    <DrawerScreen
      padded={false}
      edges={{ bottom: false }}
      title={t('settings.ai')}
      action={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.faq')}
          onPress={() => router.push('/faq?section=ai')}
          className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
        >
          <Icon name="Info" size={20} color={theme.mutedForeground} />
        </Pressable>
      }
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
      <Confirm
        visible={clearing}
        destructive
        title={t('ai.clearChat')}
        hint={t('ai.clearChatHint')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setClearing(false)}
        onConfirm={() => {
          setClearing(false);
          void clear();
        }}
      />

      <TabPager
        index={views.indexOf(view)}
        onIndexChange={(at) => setView(views[at] ?? 'chat')}
      >
        <ChatPanel />

        <ScrollArea contentContainerClassName={LAYOUT.screen}>
          <Stack>
            <VendorSection />

            <Button
              variant="destructive"
              label={t('ai.clearChat')}
              disabled={!anyMessages}
              onPress={() => setClearing(true)}
            />
          </Stack>
        </ScrollArea>
      </TabPager>
    </DrawerScreen>
  );
};

export default AiScreen;
