import 'react-native-get-random-values';
import '@/lib/i18n';
import '../../global.css';

import { Stack as NativeStack } from 'expo-router';
import { Stack as JsStack } from 'expo-router/js-stack';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { Loader } from '@/components/feedback/Loader';
import { LanguageSwap } from '@/components/overlays/LanguageSwap';
import { Text } from '@/components/ui/Text';
import { useAppBootstrap } from '@/hooks/useAppBootstrap';
import { useVisionFilter } from '@/hooks/useVisionFilter';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { AppProviders } from '@/providers/AppProviders';
import { LAYOUT } from '@/config/spacing';
import { SCREEN_GESTURE } from '@/config/navigation';
import { useSystemBack } from '@/features/navigation/hooks/useSystemBack';
import { useScreenLog } from '@/features/navigation/hooks/useScreenLog';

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

const RootStack = () => {
  const theme = useTheme();

  if (Platform.OS === 'ios') {
    return (
      <NativeStack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
          headerTintColor: theme.foreground,
          headerStyle: { backgroundColor: theme.background },
        }}
      >
        <NativeStack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
        <NativeStack.Screen
          name="(modal)/quick-add"
          options={{ presentation: 'modal' }}
        />
        <NativeStack.Screen
          name="(auth)/lock"
          options={{ presentation: 'fullScreenModal' }}
        />
      </NativeStack>
    );
  }

  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        ...SCREEN_GESTURE,
      }}
    >
      <JsStack.Screen name="(tabs)" options={{ gestureEnabled: false }} />
      <JsStack.Screen
        name="(modal)/quick-add"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <JsStack.Screen name="(auth)/lock" options={{ presentation: 'modal' }} />
    </JsStack>
  );
};

const RootLayout = () => {
  const scheme = useResolvedScheme();
  const { ready, error } = useAppBootstrap();

  useSystemBack();
  useVisionFilter();
  useScreenLog();

  return (
    <AppProviders>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {error ? (
        <MigrationFailed message={error.message} />
      ) : !ready ? (
        <Starting />
      ) : (
        <RootStack />
      )}

      <LanguageSwap />
    </AppProviders>
  );
};

export default RootLayout;
