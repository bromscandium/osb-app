import { createContext, useContext } from 'react';

const BottomChromeContext = createContext<number | null>(null);

export const BottomChromeProvider = ({
  extra = 0,
  children,
}: {
  extra?: number;
  children: React.ReactNode;
}) => {
  const inherited = useContext(BottomChromeContext);

  return (
    <BottomChromeContext.Provider value={(inherited ?? 0) + extra}>
      {children}
    </BottomChromeContext.Provider>
  );
};

export const useBottomChrome = (): number | null =>
  useContext(BottomChromeContext);
