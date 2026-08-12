import { createContext, useContext } from 'react';

const BottomSpaceContext = createContext<number | null>(null);

export const BottomSpaceProvider = ({
  extra = 0,
  children,
}: {
  extra?: number;
  children: React.ReactNode;
}) => {
  const inherited = useContext(BottomSpaceContext);

  return (
    <BottomSpaceContext.Provider value={(inherited ?? 0) + extra}>
      {children}
    </BottomSpaceContext.Provider>
  );
};

export const useBottomSpace = (): number | null =>
  useContext(BottomSpaceContext);
