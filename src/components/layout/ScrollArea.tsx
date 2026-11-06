import { forwardRef } from 'react';
import type { ScrollViewInstance, ScrollViewProps } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

export const ScrollArea = forwardRef<ScrollViewInstance, ScrollViewProps>(
  (props, ref) => (
    <ScrollView
      ref={ref}
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
      contentContainerStyle={[{ flexGrow: 1 }, props.contentContainerStyle]}
    />
  ),
);

ScrollArea.displayName = 'ScrollArea';
