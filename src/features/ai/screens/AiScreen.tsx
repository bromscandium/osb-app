import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable , View } from 'react-native';


import { Segmented } from '@/components/choice/Segmented';
import { Icon } from '@/components/icons/Icon';
import { Confirm } from '@/components/overlays/Confirm';
import { TabPager } from '@/components/choice/TabPager';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ChatPanel } from '@/features/ai/components/ChatPanel';
import { VendorSection } from '@/features/ai/components/VendorSection';
import { chatModes, MODE_HINTS, MODE_LABELS } from '@/features/ai/domain/chat';
import { useTabEdgeSwipe } from '@/hooks/useDrawerSwipe';
import { useTheme } from '@/lib/theme';
import { useChatStore } from '@/store/chat';

const views = ['chat', 'setup'] as const;
type AiView = (typeof views)[number];

const AiScreen = () => {
  const { t } = useTranslation();
  const [view, setView] = useState<AiView>('chat');
  const [clearing, setClearing] = useState(false);
  const theme = useTheme();
  const clear = useChatStore((state) => state.clear);
  const anyMessages = useChatStore((state) => state.messages.length > 0);

  useTabEdgeSwipe(views.indexOf(view) === 0);

  return (
    <DrawerScreen
      padded={false}
      title={t('settings.ai')}
      action={
        view === 'chat' && anyMessages ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('ai.clearChat')}
            onPress={() => setClearing(true)}
            className="h-11 w-11 items-center justify-center rounded-lg active:opacity-70"
          >
            <Icon name="Trash2" size={20} color={theme.mutedForeground} />
          </Pressable>
        ) : null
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

            <Section title={t('ai.mode')}>
              {chatModes.map((value) => (
                <View key={value} className="pb-2">
                  <Text variant="label">{t(MODE_LABELS[value])}</Text>
                  <Text variant="caption">{t(MODE_HINTS[value])}</Text>
                </View>
              ))}
            </Section>

            <Section title={t('ai.privacy')}>
              <Text variant="caption">{t('ai.askPrivacy')}</Text>
              <Text variant="caption" className="pt-2">
                {t('ai.privacyHint')}
              </Text>
              <Text variant="caption" className="pt-2">
                {t('settings.aiKeyHint')}
              </Text>
            </Section>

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
