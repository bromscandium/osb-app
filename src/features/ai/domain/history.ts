export interface Said {
  from: 'you' | 'assistant';
  text: string;
}

export const MOST_TURNS = 6;
const LONGEST = 400;

const clipped = (text: string): string =>
  text.length <= LONGEST ? text : `${text.slice(0, LONGEST)}…`;

/**
 * The last few turns, so a follow-up means something. Without them every
 * question arrives alone and "and in May?" cannot be answered at all.
 */
export const historyText = (said: readonly Said[]): string => {
  const recent = said.slice(-MOST_TURNS);

  if (recent.length === 0) return '';

  return [
    'Earlier in this conversation:',
    ...recent.map(
      (turn) =>
        `${turn.from === 'you' ? 'Person' : 'You'}: ${clipped(turn.text.trim())}`,
    ),
  ].join('\n');
};
