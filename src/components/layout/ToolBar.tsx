import { View } from 'react-native';

import { LAYOUT } from '@/config/spacing';

interface Props {
  children: React.ReactNode;
}

export const ToolBar = ({ children }: Props) => (
  <View className={`gap-3 py-3 ${LAYOUT.screenX}`}>{children}</View>
);
