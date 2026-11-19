import { readReply, type Reply } from './tools';
import type { AiCall, AiStep, AiTurn } from '@/lib/ai/types';

export const MOST_ROUNDS = 6;

export interface Asker {
  ask: (user: string) => Promise<string | null>;
  run: (reply: Reply) => string;
  onStep?: (step: 'thinking' | 'looking') => void;
  settled?: () => string | null;
}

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

    const settled = asker.settled?.();
    if (settled) return settled;
    step = 'looking';
  }

  return null;
};

export interface TurnAsker {
  step: (turns: readonly AiTurn[]) => Promise<AiStep | null>;
  run: (reply: Reply) => string;
  onStep?: (step: 'thinking' | 'looking') => void;
  settled?: () => string | null;
}

const asReply = (call: AiCall): Reply =>
  readReply(JSON.stringify({ ask: call.name, ...call.args }));

export const converseInTurns = async (
  question: string,
  asker: TurnAsker,
): Promise<string | null> => {
  const turns: AiTurn[] = [{ role: 'user', text: question }];

  for (let round = 0; round < MOST_ROUNDS; round += 1) {
    asker.onStep?.(round === 0 ? 'thinking' : 'looking');

    const step = await asker.step(turns);
    if (step === null) return null;
    if (step.kind === 'text') return step.text;

    turns.push(
      { role: 'model', raw: step.raw },
      {
        role: 'tools',
        results: step.calls.map((call) => ({
          call,
          text: asker.run(asReply(call)),
        })),
      },
    );

    const settled = asker.settled?.();
    if (settled) return settled;
  }

  return null;
};
