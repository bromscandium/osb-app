import { create } from 'zustand';

interface NavigationState {
  atFirstTab: boolean;
  setAtFirstTab: (atFirstTab: boolean) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  atFirstTab: true,
  setAtFirstTab: (atFirstTab) =>
    set((state) => (state.atFirstTab === atFirstTab ? state : { atFirstTab })),
}));
