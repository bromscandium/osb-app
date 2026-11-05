import { create } from 'zustand';

interface SwapState {
  swapping: boolean;
  setSwapping: (on: boolean) => void;
}

export const useLanguageSwap = create<SwapState>((set) => ({
  swapping: false,
  setSwapping: (on) => set({ swapping: on }),
}));

const FADE_MS = 260;
const HELD_MS = 260;

const after = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const swapLanguage = async (
  apply: () => Promise<void>,
): Promise<void> => {
  const { setSwapping } = useLanguageSwap.getState();

  setSwapping(true);

  await after(FADE_MS);
  await apply();
  await after(HELD_MS);

  setSwapping(false);
};
