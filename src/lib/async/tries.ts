const pause = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const withTries = async <T>(
  run: () => Promise<T>,
  tries = 3,
  gap = 500,
): Promise<T> => {
  for (let at = 1; ; at += 1) {
    try {
      return await run();
    } catch (error) {
      if (at >= tries) throw error;
      await pause(gap);
    }
  }
};
