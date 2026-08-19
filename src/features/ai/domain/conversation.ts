import { readReply, type Reply } from './tools';

export const MOST_ROUNDS = 6;

export interface Asker {
  ask: (user: string) => Promise<string | null>;
  run: (reply: Reply) => string;
  onStep?: (step: 'thinking' | 'looking') => void;
}

/**
 * Question, then whatever the model asks for, then the question again with
 * what it asked for — until it answers or the rounds run out. The loop is
 * bounded because a model that keeps asking would otherwise ask forever.
 */
export const converse = async (
  question: string,
  asker: Asker,
): Promise<string | null> => {
  let user = question;
  let step: 'thinking' | 'looking' = 'thinking';

  for (let round = 0; round < MOST_ROUNDS; round += 1) {
    asker.onStep?.(step);

    const said = await asker.ask(user);
    if (said === null) return null;

    const reply = readReply(said);
    if (reply.kind === 'answer') return reply.text;

    user = [user, '', `Tool result:`, asker.run(reply)].join('\n');
    step = 'looking';
  }

  return null;
};
