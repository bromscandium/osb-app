import { useMemo } from 'react';
import { View } from 'react-native';

import { FolderChips } from '@/components/navigation/FolderChips';
import { ToolBar } from '@/components/layout/ToolBar';
import { ALL_TAB_NAMES } from '@/config/tab-config';
import { useNavigationStore } from '@/store/navigation';
import { useTabsStore } from '@/store/tabs';

interface Props {
  children?: React.ReactNode;
}

export const FolderBar = ({ children }: Props) => {
  const here = useTabsStore((state) => state.here);
  const jumpTo = useTabsStore((state) => state.jumpTo);
  const visibleTabs = useNavigationStore((state) => state.visibleTabs);

  const folders = useMemo(
    () => visibleTabs.filter((name) => ALL_TAB_NAMES.includes(name)),
    [visibleTabs],
  );

  return (
    <View>
      <View className="border-y border-border">
        <FolderChips folders={folders} active={here} onPick={jumpTo} />
      </View>

      {children ? <ToolBar>{children}</ToolBar> : null}
    </View>
  );
};
