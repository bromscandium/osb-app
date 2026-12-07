import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';

import type { IconName } from '@/components/icons/names';
import { IconButton } from '@/components/ui/IconButton';

type ToolbarButtonProps = React.ComponentProps<typeof Stack.Toolbar.Button>;
export type ToolbarSfIcon = Extract<ToolbarButtonProps['icon'], string>;

export interface HeaderActionItem {
  key: string;
  icon: IconName;
  sf: ToolbarSfIcon;
  label: string;
  tone?: string;
  size?: number;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

interface Props {
  items: readonly HeaderActionItem[];
  gap?: 'tight' | 'normal';
}

export const HeaderActions = ({ items, gap = 'normal' }: Props) => {
  if (Platform.OS === 'ios') {
    return (
      <Stack.Toolbar placement="right">
        {items.map((item) => (
          <Stack.Toolbar.Button
            key={item.key}
            icon={item.sf}
            tintColor={item.tone}
            selected={item.selected}
            disabled={item.disabled}
            accessibilityLabel={item.label}
            separateBackground
            onPress={item.onPress}
          />
        ))}
      </Stack.Toolbar>
    );
  }

  return (
    <View
      className={
        gap === 'tight'
          ? 'flex-row items-center gap-1'
          : 'flex-row items-center gap-2'
      }
    >
      {items.map((item) => (
        <IconButton
          key={item.key}
          icon={item.icon}
          label={item.label}
          tone={item.tone}
          size={item.size}
          selected={item.selected}
          disabled={item.disabled}
          onPress={item.onPress}
        />
      ))}
    </View>
  );
};
