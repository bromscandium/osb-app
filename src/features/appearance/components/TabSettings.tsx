import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/icons/Icon';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import {
  canHide,
  canShow,
  moveTab,
  TAB_DEFINITIONS,
  toggleTab,
} from '@/config/tab-config';
import { useTheme } from '@/lib/theme';

interface Props {
  visible: string[];
  onChange: (tabs: string[]) => void;
}

export const TabSettings = ({ visible, onChange }: Props) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const ordered = [
    ...visible,
    ...TAB_DEFINITIONS.map((tab) => tab.name).filter(
      (name) => !visible.includes(name),
    ),
  ];

  return (
    <View>
      {ordered.map((name) => {
        const definition = TAB_DEFINITIONS.find((tab) => tab.name === name);
        if (!definition) return null;

        const shown = visible.includes(name);
        const index = visible.indexOf(name);

        const canMoveUp = shown && index > 0;
        const canMoveDown = shown && index < visible.length - 1;
        const switchEnabled = shown ? canHide(name, visible) : canShow(visible);

        return (
          <View key={name} className="flex-row items-center gap-2 py-2">
            <Icon
              name={definition.icon}
              size={20}
              strokeWidth={1.75}
              color={shown ? theme.foreground : theme.mutedForeground}
            />

            <Text className="flex-1" tone={shown ? 'default' : 'muted'}>
              {t(definition.labelKey)}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appearance.moveUp')}
              disabled={!canMoveUp}
              onPress={() => onChange(moveTab(visible, name, -1))}
              className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
            >
              <ChevronUp
                size={18}
                color={canMoveUp ? theme.foreground : theme.border}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appearance.moveDown')}
              disabled={!canMoveDown}
              onPress={() => onChange(moveTab(visible, name, 1))}
              className="h-9 w-9 items-center justify-center rounded-lg active:opacity-70"
            >
              <ChevronDown
                size={18}
                color={canMoveDown ? theme.foreground : theme.border}
              />
            </Pressable>

            <Switch
              value={shown}
              disabled={!switchEnabled}
              onValueChange={() => onChange(toggleTab(visible, name))}
            />
          </View>
        );
      })}
    </View>
  );
};
