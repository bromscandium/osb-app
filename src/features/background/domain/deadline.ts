export const RATES_MS = 8_000;
export const SWEEP_MS = 25_000;
export const BACKUP_MS = 45_000;

export const within = async <T>(
  ms: number,
  work: () => Promise<T>,
  spare: T,
): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const capped = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(spare), ms);
  });

  try {
    return await Promise.race([work().catch(() => spare), capped]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
};
