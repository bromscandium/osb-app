import { createContext, useContext } from 'react';

import { TAB_BAR_CONTENT_HEIGHT } from '@/lib/layout';

const BottomChromeContext = createContext(0);

export const BottomChromeProvider = ({
  extra = 0,
  children,
}: {
  extra?: number;
  children: React.ReactNode;
}) => {
  const inherited = useContext(BottomChromeContext);
  const height =
    inherited === 0 ? TAB_BAR_CONTENT_HEIGHT + extra : inherited + extra;

  return (
    <BottomChromeContext.Provider value={height}>
      {children}
    </BottomChromeContext.Provider>
  );
};

export const useBottomChrome = (): number => useContext(BottomChromeContext);
