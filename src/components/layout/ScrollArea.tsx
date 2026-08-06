import { forwardRef } from 'react';
import type { FlatListProps, ScrollViewProps } from 'react-native';
import { FlatList, ScrollView } from 'react-native-gesture-handler';

export const ScrollArea = forwardRef<ScrollView, ScrollViewProps>(
  (props, ref) => (
    <ScrollView
      ref={ref}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
    />
  ),
);

ScrollArea.displayName = 'ScrollArea';

export const ListArea = <T,>(props: FlatListProps<T>) => (
  <FlatList
    nestedScrollEnabled
    keyboardShouldPersistTaps="handled"
    showsVerticalScrollIndicator={false}
    {...props}
  />
);
