const SPACES = /[\s   ']/g;

export const readAmount = (text: string): number | null => {
  const clean = text.replace(SPACES, '');
  if (clean.length === 0) return null;

  const lastComma = clean.lastIndexOf(',');
  const lastDot = clean.lastIndexOf('.');
  const separator = Math.max(lastComma, lastDot);

  const tail = separator === -1 ? '' : clean.slice(separator + 1);
  const decimal = separator !== -1 && tail.length > 0 && tail.length <= 2;

  const digits = decimal
    ? `${clean.slice(0, separator).replace(/[.,]/g, '')}.${tail}`
    : clean.replace(/[.,]/g, '');

  if (!/^\d+(\.\d+)?$/.test(digits)) return null;

  const value = Number(digits);

  return Number.isFinite(value) && value > 0 ? value : null;
};
