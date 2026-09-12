import { useEffect, useRef } from 'react';
import PagerView from 'react-native-pager-view';
import { View } from 'react-native';

interface Props {
  index: number;
  onIndexChange: (index: number) => void;
  children: React.ReactNode[];
}

export const TabPager = ({ index, onIndexChange, children }: Props) => {
  const pager = useRef<PagerView>(null);
  const shown = useRef(index);

  useEffect(() => {
    if (shown.current === index) return;

    shown.current = index;
    pager.current?.setPage(index);
  }, [index]);

  return (
    <PagerView
      ref={pager}
      style={{ flex: 1 }}
      scrollEnabled={false}
      initialPage={index}
      onPageSelected={(event) => {
        const chosen = event.nativeEvent.position;
        if (chosen === shown.current) return;

        shown.current = chosen;
        onIndexChange(chosen);
      }}
    >
      {children.map((child, at) => (
        <View key={at} style={{ flex: 1 }}>
          {child}
        </View>
      ))}
    </PagerView>
  );
};
