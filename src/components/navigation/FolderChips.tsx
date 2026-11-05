import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { definitionFor } from '@/config/tab-config';
import { useTheme } from '@/lib/theme';
import { useUiScale } from '@/hooks/useSquare';
import type { Position } from '@/store/tabs';

export const FOLDER_CHIPS_HEIGHT = 48;

interface Props {
  folders: readonly string[];
  active: string;
  position: Position | null;
  onPick: (name: string) => void;
}

export const FolderChips = ({ folders, active, position, onPick }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const [span, setSpan] = useState(0);
  const HEIGHT = Math.round(FOLDER_CHIPS_HEIGHT * useUiScale());

  const count = Math.max(1, folders.length);
  const cell = span / count;
  const at = Math.max(0, folders.indexOf(active));

  const slide = position
    ? position.interpolate({
        inputRange: [1, Math.max(2, count)],
        outputRange: [0, cell * (count - 1)],
        extrapolate: 'clamp',
      })
    : cell * at;

  return (
    <View
      onLayout={(event) => setSpan(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
    >
      {span > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: cell,
            height: HEIGHT,
            backgroundColor: `${theme.primary}1F`,
            transform: [{ translateX: slide }],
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
