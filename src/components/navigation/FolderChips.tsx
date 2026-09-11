import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { definitionFor } from '@/config/tab-config';
import { cn } from '@/lib/cn';

interface Props {
  folders: readonly string[];
  active: string;
  onPick: (name: string) => void;
}

export const FolderChips = ({ folders, active, onPick }: Props) => {
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-1.5">
      {folders.map((name) => {
        const definition = definitionFor(name);
        if (!definition) return null;

        const chosen = name === active;

        return (
          <Press
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: chosen }}
            onPress={() => onPick(name)}
            className={cn(
              'h-9 flex-1 justify-center rounded-lg px-1',
              chosen ? 'bg-secondary' : 'bg-transparent',
            )}
          >
            <Text
              variant="caption"
              numberOfLines={1}
              className="text-center"
              tone={chosen ? 'primary' : 'muted'}
            >
              {t(definition.labelKey)}
            </Text>
          </Press>
        );
      })}
    </View>
  );
};
