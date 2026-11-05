import type { Animated } from 'react-native';
import { create } from 'zustand';

export type Position = Animated.AnimatedInterpolation<number>;

interface TabsState {
  here: string;
  position: Position | null;
  jumpTo: (name: string) => void;
  report: (
    here: string,
    jumpTo: (name: string) => void,
    position: Position,
  ) => void;
}

export const useTabsStore = create<TabsState>((set) => ({
  here: '',
  position: null,
  jumpTo: () => undefined,
  report: (here, jumpTo, position) => set({ here, jumpTo, position }),
}));
