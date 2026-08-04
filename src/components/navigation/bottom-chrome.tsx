import { createContext, useContext } from 'react';

import { TAB_BAR_CONTENT_HEIGHT } from '@/lib/layout';

const BottomChromeContext = createContext(0);

export const BottomChromeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <BottomChromeContext.Provider value={TAB_BAR_CONTENT_HEIGHT}>
    {children}
  </BottomChromeContext.Provider>
);

export const useBottomChrome = (): number => useContext(BottomChromeContext);
