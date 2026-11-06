export const oneAtATime = <A extends unknown[], T>(
  run: (...args: A) => Promise<T>,
): ((...args: A) => Promise<T>) => {
  let inFlight: Promise<T> | null = null;

  return (...args) => {
    if (inFlight) return inFlight;

    const started = run(...args).finally(() => {
      inFlight = null;
    });
    inFlight = started;

    return started;
  };
};
