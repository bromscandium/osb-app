import { useState } from 'react';

export const LIST_PAGE = 40;

export interface VisibleCount {
  shown: number;
  showMore: () => void;
}

export const useVisibleCount = (
  narrowing: string,
  pageSize = LIST_PAGE,
): VisibleCount => {
  const [shown, setShown] = useState(pageSize);
  const [narrowed, setNarrowed] = useState(narrowing);

  if (narrowed !== narrowing) {
    setNarrowed(narrowing);
    setShown(pageSize);
  }

  return {
    shown,
    showMore: () => setShown((current) => current + pageSize),
  };
};
