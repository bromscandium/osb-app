import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Icon } from '@/components/icons/Icon';
import { Text } from '@/components/ui/Text';
import { chatModes, MODE_ICONS, MODE_LABELS } from '@/features/ai/domain/chat';
import { cn } from '@/lib/cn';
import { useUiScale } from '@/hooks/useSquare';
import { useTheme } from '@/lib/theme';
import { useChatModeStore } from '@/store/chat-mode';

export const ChatModeButton = ({ ready }: { ready: boolean }) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const mode = useChatModeStore((state) => state.mode);
  const picking = useChatModeStore((state) => state.picking);
  const setPicking = useChatModeStore((state) => state.setPicking);
  const scale = useUiScale();

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t(MODE_LABELS[mode])}
      disabled={!ready}
      onPress={() => setPicking(!picking)}
      style={{ minHeight: Math.round(44 * scale) }}
      className={cn(
        'flex-row items-center gap-2 rounded-full border border-border px-3 active:opacity-70',
        !ready && 'opacity-60',
      )}
    >
      <Icon
        name={MODE_ICONS[mode]}
        size={16}
        color={ready ? theme.primary : theme.mutedForeground}
      />
      <Text variant="label">{t(MODE_LABELS[mode])}</Text>
      <Icon
        name={picking ? 'ChevronUp' : 'ChevronDown'}
        size={16}
        color={theme.mutedForeground}
      />
    </Press>
  );
};

export const ChatModeMenu = () => {
  const { t } = useTranslation();
  const theme = useTheme();

  const mode = useChatModeStore((state) => state.mode);
  const setMode = useChatModeStore((state) => state.setMode);

  return (
    <View className="overflow-hidden rounded-lg border border-border bg-card">
      {chatModes.map((value) => (
        <Press
          key={value}
          accessibilityRole="button"
          accessibilityState={{ selected: value === mode }}
          onPress={() => setMode(value)}
          className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
        >
          <Icon
            name={MODE_ICONS[value]}
            size={16}
            color={value === mode ? theme.primary : theme.mutedForeground}
          />
          <Text variant="label" tone={value === mode ? 'primary' : undefined}>
            {t(MODE_LABELS[value])}
          </Text>
        </Press>
      ))}
    </View>
  );
};
