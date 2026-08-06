import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/icon';
import { Text } from '@/components/ui/text';
import type { SettingsRow as SettingsEntry } from '@/features/settings/sections';
import { useTheme } from '@/lib/theme';

interface Props {
  row: SettingsEntry;
}

export const SettingsRow = ({ row }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const content = (
    <View className="flex-row items-center gap-3 py-3">
      <Icon
        name={row.icon}
        color={theme.mutedForeground}
        size={20}
        strokeWidth={1.75}
      />
      <Text className="flex-1">{t(row.labelKey)}</Text>
      {row.value ? <Text variant="caption">{row.value}</Text> : null}
      {row.href ? (
        <ChevronRight
          color={theme.mutedForeground}
          size={18}
          strokeWidth={1.75}
        />
      ) : null}
    </View>
  );

  if (!row.href) return content;

  return (
    <Link href={row.href} asChild>
      <Pressable accessibilityRole="button" className="active:opacity-70">
        {content}
      </Pressable>
    </Link>
  );
};
