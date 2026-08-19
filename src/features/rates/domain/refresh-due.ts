export const dueForRates = (fetchedAt: string | null, now: Date): boolean => {
  if (fetchedAt === null) return true;

  const last = new Date(fetchedAt);
  if (Number.isNaN(last.getTime())) return true;

  return (
    last.getFullYear() !== now.getFullYear() ||
    last.getMonth() !== now.getMonth() ||
    last.getDate() !== now.getDate()
  );
};
