import { Stack } from 'expo-router';

import { useTheme } from '@/lib/theme';

interface Props {
  title: string;
  onBack?: () => void;
  action?: React.ReactNode;
}

export const NativeHeader = ({ title, onBack, action }: Props) => {
  const theme = useTheme();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          headerBackVisible: !onBack,
          headerBackButtonDisplayMode: 'minimal',
          gestureEnabled: !onBack,
          headerTintColor: theme.foreground,
          headerStyle: { backgroundColor: theme.background },
          headerShadowVisible: false,
          headerTitleStyle: { color: theme.foreground },
          headerRight: action ? () => action : undefined,
        }}
      />

      {onBack ? (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button icon="chevron.backward" onPress={onBack} />
        </Stack.Toolbar>
      ) : null}
    </>
  );
};
