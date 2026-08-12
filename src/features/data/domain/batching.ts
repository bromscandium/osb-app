export const MAX_BOUND_PARAMETERS = 2400;

export const batchSize = (columns: number, ceiling = 100): number =>
  Math.max(
    1,
    Math.min(ceiling, Math.floor(MAX_BOUND_PARAMETERS / Math.max(1, columns))),
  );

export const chunk = <T>(rows: readonly T[], size: number): T[][] => {
  const batches: T[][] = [];

  for (let at = 0; at < rows.length; at += Math.max(1, size)) {
    batches.push(rows.slice(at, at + Math.max(1, size)));
  }

  return batches;
};
