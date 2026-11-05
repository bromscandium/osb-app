import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { rem, vars } from 'nativewind';

import { ToastProvider } from '@/components/overlays/Toast';
import { LockGate } from '@/features/security/components/LockGate';
import { useResolvedScheme, useTheme } from '@/lib/theme';
import { buildNavigationTheme } from '@/lib/theme/navigation';
import { paletteToVars } from '@/lib/theme/vars';
import { useGreyscale } from '@/hooks/useGreyscale';
import { useUiScale } from '@/hooks/useSquare';
import { NoticeProvider } from '@/providers/NoticeProvider';

interface Props {
  children: React.ReactNode;
}

const REM = rem.get();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 60_000 } },
});

export const AppProviders = ({ children }: Props) => {
  const scheme = useResolvedScheme();
  const palette = useTheme();
  const greyscale = useGreyscale();
  const scale = useUiScale();

  useLayoutEffect(() => {
    rem.set(REM * scale);
  }, [scale]);

  const themeVars = useMemo(() => vars(paletteToVars(palette)), [palette]);
  const navigationTheme = useMemo(
    () => buildNavigationTheme(scheme, palette),
    [scheme, palette],
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View
        style={[
          { flex: 1, backgroundColor: palette.background },
          themeVars,
          greyscale,
        ]}
        className={scheme === 'dark' ? 'dark' : ''}
      >
        <SafeAreaProvider>
          <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
            <ThemeProvider value={navigationTheme}>
              <QueryClientProvider client={queryClient}>
                <ToastProvider>
                  <NoticeProvider>
                    <LockGate>{children}</LockGate>
                  </NoticeProvider>
                </ToastProvider>
              </QueryClientProvider>
            </ThemeProvider>
          </KeyboardProvider>
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
};
