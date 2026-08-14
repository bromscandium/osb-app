export const toggled = (chosen: readonly string[], id: string): string[] =>
  chosen.includes(id)
    ? chosen.filter((entry) => entry !== id)
    : [...chosen, id];

export const isChosen = (chosen: readonly string[], id: string): boolean =>
  chosen.includes(id);

export const choosing = (chosen: readonly string[]): boolean =>
  chosen.length > 0;

export const withAll = (
  chosen: readonly string[],
  ids: readonly string[],
): string[] => (ids.every((id) => chosen.includes(id)) ? [] : [...ids]);
