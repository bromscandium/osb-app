import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Loader } from '@/components/feedback/Loader';
import { Icon } from '@/components/icons/Icon';
import { FadeIn } from '@/components/motion/FadeIn';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { LAYOUT } from '@/config/spacing';
import { ChatModeMenu } from '@/features/ai/components/ChatModePicker';
import { MicButton } from '@/features/ai/components/MicButton';
import type { Dictation } from '@/features/ai/hooks/useDictation';
import { useSquare } from '@/hooks/useSquare';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

const STEP_DELAY = 180;

export const DayDivider = ({ label }: { label: string }) => (
  <View className="my-2 flex-row items-center gap-3">
    <View className="h-px flex-1 bg-border" />
    <Text variant="caption">{label}</Text>
    <View className="h-px flex-1 bg-border" />
  </View>
);

export const StepNote = ({ step }: { step: 'thinking' | 'looking' }) => {
  const { t } = useTranslation();

  return (
    <FadeIn delay={STEP_DELAY}>
      <View className="mb-2 max-w-[85%] self-start">
        <Card>
          <View className="flex-row items-center gap-3">
            <Loader size={22} />
            <Text variant="caption">
              {t(step === 'looking' ? 'ai.looking' : 'ai.thinking')}
            </Text>
          </View>
        </Card>
      </View>
    </FadeIn>
  );
};

export const Greeting = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="flex-1 items-center justify-center py-16">
      <Icon name="Bot" size={40} color={theme.mutedForeground} />
      <Text variant="label" className="pt-3 text-center">
        {t('ai.greeting')}
      </Text>
    </View>
  );
};

interface ModeMenuProps {
  fade: Animated.Value;
  picking: boolean;
  onClose: () => void;
}

export const ModeMenu = ({ fade, picking, onClose }: ModeMenuProps) => {
  const { t } = useTranslation();
  const pointerEvents = picking ? 'auto' : 'none';

  return (
    <>
      <Animated.View
        pointerEvents={pointerEvents}
        className="absolute inset-0"
        style={{ zIndex: 10, opacity: fade }}
      >
        <Press
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          scale={1}
          dim={1}
          className="flex-1"
        />
      </Animated.View>

      <View
        className={cn(
          'absolute left-0 right-0 top-0 items-end',
          LAYOUT.screenX,
        )}
        style={{ zIndex: 20, elevation: 8 }}
      >
        <Animated.View
          pointerEvents={pointerEvents}
          style={{
            opacity: fade,
            transform: [
              {
                translateY: fade.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-8, 0],
                }),
              },
            ],
          }}
        >
          <ChatModeMenu />
        </Animated.View>
      </View>
    </>
  );
};

interface SendButtonProps {
  ready: boolean;
  busy: boolean;
  empty: boolean;
  onSend: () => void;
}

const SendButton = ({ ready, busy, empty, onSend }: SendButtonProps) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const square = useSquare();

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('ai.send')}
      disabled={!ready || busy || empty}
      onPress={onSend}
      style={square(52)}
      className={cn(
        'items-center justify-center rounded-lg active:opacity-70',
        busy || empty || !ready ? 'bg-muted' : 'bg-primary',
        !ready && 'opacity-60',
      )}
    >
      {busy ? (
        <Loader size={20} />
      ) : (
        <Icon
          name="SendHorizontal"
          size={20}
          color={!ready || empty ? theme.mutedForeground : theme.background}
        />
      )}
    </Press>
  );
};

interface ComposerProps {
  said: string;
  ready: boolean;
  busy: boolean;
  dictation: Dictation;
  onSay: (said: string) => void;
  onSend: () => void;
}

export const Composer = ({
  said,
  ready,
  busy,
  dictation,
  onSay,
  onSend,
}: ComposerProps) => {
  const { t } = useTranslation();
  const empty = said.trim().length === 0;

  return (
    <View className="flex-row items-end gap-2">
      <View className="flex-1">
        <Input
          value={said}
          autoFocus={false}
          editable={ready}
          placeholder={t(ready ? 'ai.ask' : 'ai.needsKey')}
          className={cn(
            'border-transparent bg-transparent px-0',
            !ready && 'opacity-60',
          )}
          style={{ textAlignVertical: 'center' }}
          onChangeText={onSay}
        />
      </View>

      <MicButton
        label={t(dictation.listening ? 'ai.listening' : 'ai.dictate')}
        listening={dictation.listening}
        hearing={dictation.hearing}
        shown={empty}
        onPress={() => {
          if (dictation.listening) {
            void dictation.stop();
            return;
          }

          void dictation.start();
        }}
      />

      <SendButton ready={ready} busy={busy} empty={empty} onSend={onSend} />
    </View>
  );
};
