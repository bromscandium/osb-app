type Run = () => PromiseLike<unknown>;

const QUERIES: readonly Run[] = [
  () =>
    import('@/lib/db/repositories/accounts').then((held) =>
      held.accountListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/accounts').then((held) =>
      held.accountTypeListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/categories').then((held) =>
      held.categoryListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/tags').then((held) => held.tagListQuery()),
  () =>
    import('@/lib/db/repositories/items').then((held) => held.itemListQuery()),
  () =>
    import('@/lib/db/repositories/budgets').then((held) =>
      held.budgetListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/recurrences').then((held) =>
      held.recurrenceListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/connections').then((held) =>
      held.connectionListQuery(),
    ),
  () =>
    import('@/lib/db/repositories/notices').then((held) =>
      held.noticeListQuery(),
    ),
];

let started = false;

const next = (at: number): void => {
  const run = QUERIES[at];
  if (!run) return;

  const after = () => setTimeout(() => next(at + 1), 0);

  void Promise.resolve(run()).then(after, after);
};

const SETTLE_MS = 2_400;

export const warmQueries = (): void => {
  if (started) return;

  started = true;

  setTimeout(() => next(0), SETTLE_MS);
};
