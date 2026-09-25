import { View } from 'react-native';

import { FOLDER_CHIPS_HEIGHT } from '@/components/navigation/FolderChips';
import { ToolBar } from '@/components/layout/ToolBar';
import { useUiScale } from '@/hooks/useSquare';

interface Props {
  children?: React.ReactNode;
}

export const FolderBar = ({ children }: Props) => {
  const scale = useUiScale();

  return (
    <View>
      <View style={{ height: Math.round(FOLDER_CHIPS_HEIGHT * scale) + 2 }} />

      <View className="border-b border-border">
        <ToolBar>{children}</ToolBar>
      </View>
    </View>
  );
};
