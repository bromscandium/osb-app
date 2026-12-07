import { Platform, View } from 'react-native';

import { FOLDER_CHIPS_HEIGHT } from '@/components/navigation/FolderChips';
import { ToolBar } from '@/components/layout/ToolBar';
import { useUiScale } from '@/hooks/useSquare';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import { useNavigationStore } from '@/store/navigation';

interface Props {
  children?: React.ReactNode;
}

export const FolderBar = ({ children }: Props) => {
  const scale = useUiScale();
  const several = useNavigationStore(
    (state) =>
      Platform.OS !== 'ios' &&
      state.visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)).length >
        1,
  );

  return (
    <View>
      {several ? (
        <View style={{ height: Math.round(FOLDER_CHIPS_HEIGHT * scale) + 2 }} />
      ) : null}

      <View className="border-b border-border">
        <ToolBar>{children}</ToolBar>
      </View>
    </View>
  );
};
