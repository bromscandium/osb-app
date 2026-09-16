import { View } from 'react-native';

import { LAYOUT } from '@/config/spacing';

export const TOOLBAR_HEIGHT = 64;

interface Props {
  children: React.ReactNode;
}

export const ToolBar = ({ children }: Props) => (
  <View
    className={`justify-center gap-3 ${LAYOUT.screenX}`}
    style={{ height: TOOLBAR_HEIGHT }}
  >
    {children}
  </View>
);
