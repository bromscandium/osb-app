import { useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

const NEAR_TOP = 96;

interface Scrollable {
  scrollToOffset: (params: { offset: number; animated?: boolean }) => void;
}

export const useTopSnap = (rows: readonly { id: string }[]) => {
  const topId = rows.at(0)?.id;
  const list = useRef<Scrollable | null>(null);
  const offset = useRef(0);

  useEffect(() => {
    if (topId === undefined || offset.current > NEAR_TOP) return;

    list.current?.scrollToOffset({ offset: 0, animated: true });
  }, [topId]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.y;
  };

  return { list, onScroll };
};
