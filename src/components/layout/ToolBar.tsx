import { View } from 'react-native';

import { LAYOUT } from '@/config/spacing';
import { useUiScale } from '@/hooks/useSquare';

export const TOOLBAR_HEIGHT = 64;

interface Props {
  children: React.ReactNode;
}

export const ToolBar = ({ children }: Props) => {
  const scale = useUiScale();

  return (
    <View
      className={`justify-center gap-3 py-2 ${LAYOUT.screenX}`}
      style={{ minHeight: Math.round(TOOLBAR_HEIGHT * scale) }}
    >
      {children}
    </View>
  );
};
