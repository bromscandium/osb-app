# Contract: ExternalTx

- **Status:** implemented
- **Owners:** bank providers (`src/lib/providers/*`) ↔ sync layer
- **Supersedes:** —

## Summary

Every bank provider normalises its own response into `ExternalTx`. Nothing
downstream of a provider knows which institution a transaction came from — the
sync layer, deduplication and the mapping into `transactions` all operate on
this one shape.

It needs a spec because it is shared by every provider, it is not derived from
the database schema, and getting `externalId` or the amount sign wrong produces
duplicate or inverted financial records rather than a visible crash.

## Shape

```ts
// canonical source: src/lib/providers/types.ts
interface ExternalTx {
  externalId: string;
  accountExternalId: string;
  amount: Micros;
  currency: string;
  accountAmount?: Micros;
  occurredAt: string;
  description: string;
  merchant?: string;
  balanceAfter?: Micros;
  raw: unknown;
}
```

## Invariants

- **`externalId` is stable and unique within a provider.** The same transaction
  fetched twice must produce the same value. It is paired with `connectionId`
  in a unique index, which is what makes re-syncing idempotent.
- **A provider returns a result, not a throw.** `ProviderResult` carries either
  the value or a `ProviderFailure` the UI can name — `credentials`, `network`,
  `rateLimited`, `unsupported`, `malformed`. A network error is not a crash.
- **A rate-limited read may carry a partial result.** `ProviderError.partial`
  holds the rows already fetched and the `remaining` range still unread, which
  must be contiguous and end where the fetched rows begin. The sync layer
  records the rows, keeps `remaining` as that account's backlog under the
  `bank.backlog.<connectionId>` setting, and reads the oldest backlog first on
  the next run. Monobank uses it to keep statement calls a minute apart and to
  page past its 500-row cap without overrunning the background budget.
- **A balance that has not moved skips the statement.** Before planning reads,
  the sync calls `fetchAccounts` once and compares each linked account's
  `balance` with the one recorded under `bank.balances.<connectionId>` at its
  last complete read. Only an account whose balance changed, that has a
  backlog, or that was never read is read. A balance is recorded only after
  its account's read finished with no `remaining`. A failed `fetchAccounts` or a
  `null` balance reads the account as before, so a provider with no balances
  needs nothing. Monobank answers a repeat `client-info` within its one-minute
  limit from the last listing.
- **Once a day every account is read regardless of balance.** A charge and a
  refund that net to zero leave the balance unchanged; when
  `bank.fullReadAt.<connectionId>` is missing or a day old, the sync ignores the
  balance check and records the time after a successful sync.
- **`amount` is `Micros`, signed** — expenses negative, income positive —
  regardless of how the source encodes direction. A provider that returns
  positive amounts with a separate direction field converts here, not later.
- **`currency` is the transaction currency**, not the account currency. They
  differ on foreign spending, and conflating them silently corrupts totals.
- **`accountAmount` carries what the account was actually charged**, in the
  account's own currency, whenever the provider reports both figures. A card
  in hryvnia paying five dollars is charged a hryvnia sum at the bank's rate,
  not at ours. Dropping that number means the rate is recomputed later from a
  table, which is the mistake frozen rates exist to prevent. Omit the field
  only when the provider genuinely reports one figure.
- **`occurredAt` is ISO-8601 UTC.** Providers returning epoch seconds or local
  time convert before returning.
- **`raw` is preserved verbatim.** It is what makes a parsing bug fixable
  without re-fetching, and it must never be relied on outside the provider that
  produced it.
- A provider that cannot read a statement does not declare
  `fetchTransactions` at all, and is never asked for one. The method being
  there is the declaration; there is no separate list to keep in step with it.

## Acceptance criteria

- [x] Every provider returns `ExternalTx[]` with all invariants satisfied.
      Monobank and Binance both parse into it, both under test.
- [x] Re-running a sync over an overlapping date range creates no duplicates.
      `recordExternal` inserts with `onConflictDoNothing` against the
      `(connection_id, external_id)` unique index, and `tests/db/constraints`
      proves the index rejects a repeat.
- [x] A transaction in a currency other than the account's keeps its own
      currency and an accurate `fxRate` when persisted — it goes through the
      same `heldAmounts` freezing as a typed one.
- [ ] Changing this shape updates every provider in the same change.

## Open questions

- Pending vs cleared: Monobank exposes a hold flag. It is currently dropped —
  every synced row is written `cleared`. A held authorisation that later
  settles at a different amount will therefore be wrong until the next sync
  overwrites nothing, because the external id is the same. Worth revisiting.
- Whether `balanceAfter` should be used to reconcile account balances or only
  displayed.
