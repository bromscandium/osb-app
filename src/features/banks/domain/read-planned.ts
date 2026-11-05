import type {
  DateRange,
  ExternalTx,
  PartialStatement,
  ProviderFailure,
  ProviderResult,
} from '@/lib/providers/types';
import type { Planned } from './backlog';

export type Reader = (
  credentials: Record<string, string>,
  account: string,
  range: DateRange,
) => Promise<ProviderResult<ExternalTx[]>>;

type PlannedRead =
  | {
      ok: true;
      collected: Map<string, ExternalTx>;
      backlog: Record<string, DateRange>;
    }
  | { ok: false; failure: ProviderFailure };

const takenRows = (
  result: ProviderResult<ExternalTx[]>,
):
  | { rows: readonly ExternalTx[]; partial: PartialStatement | null }
  | { failure: ProviderFailure } => {
  if (result.ok) return { rows: result.value, partial: null };

  const partial = result.error.partial;

  return partial
    ? { rows: partial.rows, partial }
    : { failure: result.error.kind };
};

export const readPlanned = async (
  plans: readonly Planned<{ externalId: string | null; currency: string }>[],
  credentials: Record<string, string>,
  reads: Reader,
): Promise<PlannedRead> => {
  const collected = new Map<string, ExternalTx>();
  const backlog: Record<string, DateRange> = {};
  let open = true;

  for (const plan of plans) {
    if (!open) {
      backlog[plan.externalId] = plan.want;
      continue;
    }

    const result = await reads(
      { ...credentials, currency: plan.account.currency },
      plan.externalId,
      plan.want,
    );
    const taken = takenRows(result);
    if ('failure' in taken) return { ok: false, failure: taken.failure };

    for (const entry of taken.rows) collected.set(entry.externalId, entry);

    if (taken.partial) {
      backlog[plan.externalId] = taken.partial.remaining;
      open = false;
    }
  }

  return { ok: true, collected, backlog };
};
