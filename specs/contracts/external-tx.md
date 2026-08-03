# Contract: ExternalTx

- **Status:** draft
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
- **`amount` is `Micros`, signed** — expenses negative, income positive —
  regardless of how the source encodes direction. A provider that returns
  positive amounts with a separate direction field converts here, not later.
- **`currency` is the transaction currency**, not the account currency. They
  differ on foreign spending, and conflating them silently corrupts totals.
- **`occurredAt` is ISO-8601 UTC.** Providers returning epoch seconds or local
  time convert before returning.
- **`raw` is preserved verbatim.** It is what makes a parsing bug fixable
  without re-fetching, and it must never be relied on outside the provider that
  produced it.
- A provider that lacks the `'transactions'` capability never has
  `fetchTransactions` called.

## Acceptance criteria

- [ ] Every provider returns `ExternalTx[]` with all invariants satisfied.
- [ ] Re-running a sync over an overlapping date range creates no duplicates.
- [ ] A transaction in a currency other than the account's keeps its own
      currency and an accurate `fxRate` when persisted.
- [ ] Changing this shape updates every provider in the same change.

## Open questions

- Pending vs cleared: Monobank exposes a hold flag. Whether that maps to
  `status: 'pending'` or is dropped is not yet decided.
- Whether `balanceAfter` should be used to reconcile account balances or only
  displayed.
