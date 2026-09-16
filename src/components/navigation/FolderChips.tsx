import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { definitionFor } from '@/config/tab-config';
import { useTheme } from '@/lib/theme';

const HEIGHT = 48;

interface Props {
  folders: readonly string[];
  active: string;
  onPick: (name: string) => void;
}

export const FolderChips = ({ folders, active, onPick }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [span, setSpan] = useState(0);

  const count = Math.max(1, folders.length);
  const cell = span / count;
  const at = Math.max(0, folders.indexOf(active));

  return (
    <View
      onLayout={(event) => setSpan(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      {span > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: at * cell,
            width: cell,
            height: HEIGHT,
            backgroundColor: `${theme.primary}1F`,
          }}
        />
      ) : null}

      <View className="flex-row">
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
              className="flex-1 justify-center px-1"
              style={{ height: HEIGHT }}
            >
              <Text
                variant="label"
                numberOfLines={2}
                className="text-center"
                tone={chosen ? 'primary' : 'muted'}
              >
                {t(definition.labelKey)}
              </Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
};
