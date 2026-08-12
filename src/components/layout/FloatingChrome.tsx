import { createContext, useContext, useMemo, useState } from 'react';

interface Chrome {
  height: number;
  report: (height: number) => void;
}

const FloatingChromeContext = createContext<Chrome>({
  height: 0,
  report: () => undefined,
});

export const useFloatingChrome = (): number =>
  useContext(FloatingChromeContext).height;

export const useReportFloatingChrome = (): ((height: number) => void) =>
  useContext(FloatingChromeContext).report;

export const FloatingChromeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [height, setHeight] = useState(0);

  const value = useMemo(
    () => ({
      height,
      report: (measured: number) =>
        setHeight((current) =>
          Math.abs(current - measured) < 1 ? current : measured,
        ),
    }),
    [height],
  );

  return (
    <FloatingChromeContext.Provider value={value}>
      {children}
    </FloatingChromeContext.Provider>
  );
};
