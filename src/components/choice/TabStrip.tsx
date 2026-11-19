import { ScrollView } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { TAB_HEIGHT } from '@/config/spacing';
import { useUiScale } from '@/hooks/useSquare';
import { useTheme } from '@/lib/theme';

interface StripTab {
  value: string;
  label: string;
}

interface Props {
  tabs: readonly StripTab[];
  value: string;
  onChange: (value: string) => void;
}

export const TabStrip = ({ tabs, value, onChange }: Props) => {
  const theme = useTheme();
  const height = Math.round(TAB_HEIGHT * useUiScale());

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      className="border-y border-border"
      style={{ flexGrow: 0 }}
    >
      {tabs.map((tab) => {
        const chosen = tab.value === value;

        return (
          <Press
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: chosen }}
            onPress={() => onChange(tab.value)}
            className="justify-center px-4"
            style={{
              height,
              backgroundColor: chosen ? `${theme.primary}1F` : 'transparent',
            }}
          >
            <Text variant="label" tone={chosen ? 'primary' : 'muted'}>
              {tab.label}
            </Text>
          </Press>
        );
      })}
    </ScrollView>
  );
};
