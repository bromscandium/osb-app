export interface Searchable {
  sectionId: string;
  articleId: string;
  title: string;
  summary: string;
  body: string;
}

export interface Found extends Searchable {
  score: number;
  matched: string;
}

const RUN_BONUS = 3;
const START_BONUS = 6;
const TITLE_WEIGHT = 4;
const SUMMARY_WEIGHT = 2;
const TITLE_HIT = 40;
const SUMMARY_HIT = 20;
const BODY_HIT = 8;

const fold = (text: string): string =>
  text.toLocaleLowerCase().normalize('NFKD');

export const score = (haystack: string, needle: string): number => {
  const text = fold(haystack);
  const wanted = fold(needle);

  if (wanted.length === 0) return 0;

  let at = 0;
  let total = 0;
  let run = 0;

  for (const letter of wanted) {
    const found = text.indexOf(letter, at);

    if (found === -1) return 0;

    const starts = found === 0 || /[\s.,;:!?()"'-]/.test(text[found - 1] ?? '');

    total += 1;
    total += starts ? START_BONUS : 0;
    run = found === at ? run + 1 : 0;
    total += run * RUN_BONUS;

    at = found + 1;
  }

  return total;
};

const firstWordIn = (body: string, needle: string): string => {
  const wanted = fold(needle);

  for (const word of body.split(/\s+/)) {
    if (fold(word).includes(wanted)) return word.replace(/[.,;:!?()"']+$/, '');
  }

  return needle;
};

const hits = (haystack: string, needle: string): number => {
  const text = fold(haystack);
  const wanted = fold(needle);

  if (wanted.length === 0) return 0;

  let found = 0;
  let at = text.indexOf(wanted);

  while (at !== -1) {
    found += 1;
    at = text.indexOf(wanted, at + wanted.length);
  }

  return found;
};

export const search = (
  entries: readonly Searchable[],
  needle: string,
): Found[] => {
  const wanted = needle.trim();

  if (wanted.length === 0) return [];

  return entries
    .map((entry) => ({
      ...entry,
      matched: firstWordIn(
        `${entry.title} ${entry.summary} ${entry.body}`,
        wanted,
      ),
      score:
        score(entry.title, wanted) * TITLE_WEIGHT +
        score(entry.summary, wanted) * SUMMARY_WEIGHT +
        hits(entry.title, wanted) * TITLE_HIT +
        hits(entry.summary, wanted) * SUMMARY_HIT +
        hits(entry.body, wanted) * BODY_HIT,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
};

export interface Piece {
  text: string;
  lit: boolean;
}

export const lit = (text: string, needle: string): Piece[] => {
  const wanted = needle.trim();

  if (wanted.length === 0) return [{ text, lit: false }];

  const pieces: Piece[] = [];
  const folded = fold(text);
  const target = fold(wanted);

  let at = 0;

  for (;;) {
    const found = folded.indexOf(target, at);

    if (found === -1) break;

    if (found > at) pieces.push({ text: text.slice(at, found), lit: false });

    pieces.push({ text: text.slice(found, found + wanted.length), lit: true });
    at = found + wanted.length;
  }

  if (at < text.length) pieces.push({ text: text.slice(at), lit: false });

  return pieces.length > 0 ? pieces : [{ text, lit: false }];
};
