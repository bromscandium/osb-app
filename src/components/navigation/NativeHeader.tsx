import { Stack, useNavigation, useRouter } from 'expo-router';

import { useTheme } from '@/lib/theme';

interface Props {
  back?: boolean;
  title: string;
  onBack?: () => void;
  action?: React.ReactNode;
}

export const NativeHeader = ({ back, title, onBack, action }: Props) => {
  const theme = useTheme();
  const navigation = useNavigation();
  const router = useRouter();
  const leftBack =
    Boolean(back) &&
    (Boolean(onBack) || (!navigation.canGoBack() && router.canGoBack()));

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          headerBackVisible: Boolean(back) && !leftBack,
          headerBackButtonDisplayMode: 'minimal',
          gestureEnabled: !onBack,
          headerTintColor: theme.foreground,
          headerStyle: { backgroundColor: theme.background },
          headerShadowVisible: false,
          headerTitleStyle: { color: theme.foreground },
        }}
      />

      {leftBack ? (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button
            icon="chevron.backward"
            onPress={onBack ?? (() => router.back())}
          />
        </Stack.Toolbar>
      ) : null}

      {action}
    </>
  );
};
