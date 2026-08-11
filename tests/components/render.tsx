import { render as rtlRender } from '@testing-library/react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

const Providers = ({ children }: { children: React.ReactNode }) => (
  <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>
);

export const render = (element: React.ReactElement) =>
  rtlRender(element, { wrapper: Providers });

export { fireEvent, screen, act, waitFor } from '@testing-library/react-native';
