const SEPARATOR = String.fromCharCode(31);
const FIELD = String.fromCharCode(30);

export interface RowTag {
  name: string;
  color: string | null;
}

export const tagsIn = (line: string | null | undefined): RowTag[] =>
  (line ?? '')
    .split(SEPARATOR)
    .map((one) => {
      const [name = '', color = ''] = one.split(FIELD);

      return { name: name.trim(), color: color.trim() || null };
    })
    .filter((one) => one.name.length > 0);
