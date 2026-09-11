import 'react-native-get-random-values';
import '@/lib/i18n';
import '../../global.css';

import { Stack } from 'expo-router/js-stack';
import { TransitionPresets } from 'expo-router/build/react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Loader } from '@/components/feedback/Loader';
import { Text } from '@/components/ui/Text';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { AppProviders } from '@/providers/AppProviders';
import { LAYOUT } from '@/config/spacing';
import { useSystemBack } from '@/features/navigation/hooks/useSystemBack';

void SplashScreen.preventAutoHideAsync();

const MigrationFailed = ({ message }: { message: string }) => {
  const { t } = useTranslation();

  return (
    <View
      className={`flex-1 items-center justify-center bg-background ${LAYOUT.screenX}`}
    >
      <Text variant="heading" tone="destructive">
        {t('errors.migrationFailed')}
      </Text>
      <Text variant="caption" className="mt-2 w-full text-center">
        {message}
      </Text>
    </View>
  );
};

const Starting = () => (
  <View className="flex-1 items-center justify-center bg-background">
    <Loader size={56} />
  </View>
);

const RootLayout = () => {
  const scheme = useResolvedScheme();
  const palette = useTheme();
  const { ready, error } = useAppBootstrap();

  const sliding = useSystemBack();

  return (
    <AppProviders>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {error ? (
        <MigrationFailed message={error.message} />
      ) : !ready ? (
        <Starting />
      ) : (
        <Animated.View
          className="flex-1 overflow-hidden bg-background"
          style={sliding}
        >
          <Stack
            screenOptions={{
              headerShown: false,
              ...TransitionPresets.SlideFromRightIOS,
              gestureEnabled: true,
              gestureResponseDistance: 96,
              cardStyle: { backgroundColor: palette.background },
            }}
          >
            <Stack.Screen name="(main)" options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="(modal)/quick-add"
              options={{ ...TransitionPresets.ModalSlideFromBottomIOS }}
            />
            <Stack.Screen
              name="(auth)/lock"
              options={{
                ...TransitionPresets.ModalSlideFromBottomIOS,
                gestureEnabled: false,
              }}
            />
          </Stack>
        </Animated.View>
      )}
    </AppProviders>
  );
};

export default RootLayout;
