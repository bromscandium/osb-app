# Contract: notice bridge

- **Status:** implemented
- **Owners:** `modules/osb-notices` (Kotlin) ↔ `src/features/notifications` (TypeScript)
- **Supersedes:** —

## Summary

Android hands a bank notification to a `NotificationListenerService` that lives
in the same APK but outside the JavaScript runtime: it runs when the app is
closed and stops when the user revokes notification access. Nothing about that
delivery is derivable from the Drizzle schema, and both sides must agree on the
row shape and on who filters, or notifications from every other app on the
phone would cross the boundary. Hence a spec.

## Shape

```ts
// canonical source: modules/osb-notices/index.ts
export interface CaughtNotice {
  packageName: string;
  title: string;
  text: string;
  postedAt: number; // milliseconds since the epoch, from StatusBarNotification.postTime
}
```

The native side exposes exactly six calls:

```ts
granted(): boolean            // notification access is on for this package
openSettings(): boolean       // opens the system screen; cannot be granted in-app
watch(packages: string[])     // the allow-list, sent from noticeTemplates
watched(): string[]
waiting(): number             // rows in the queue
drain(): Promise<CaughtNotice[]>  // returns the queue and clears it
```

## Invariants

- The allow-list is owned by TypeScript (`src/lib/providers/notices/templates`)
  and pushed down with `watch`. The native side keeps no list of its own and
  drops every notification whose package is not on it, before reading its text.
- `drain` is destructive and returns at most 500 rows: the queue is capped, and
  the oldest rows fall off first. Whatever is drained must be written to the
  `notices` table in the same turn or it is gone.
- A row is unique by `(package_name, posted_at, body)`. Banks repost the same
  notification when they update it, so the table rejects a repeat rather than
  recording a second transaction.
- The native side never parses, never formats money, and never writes to the
  ledger. It stores text.
- `postedAt` crosses the boundary as milliseconds and becomes an ISO-8601 UTC
  string through `normaliseToIso` before it reaches the database.

## Acceptance criteria

- [x] Both sides agree on the exact shape.
- [x] Changing the shape requires editing both sides in the same change.
- [ ] Play Console declaration for notification access is filed before release.

## Open questions

- Whether a caught notice should raise a local notification of our own with a
  confirm action, or wait in the list until the app is opened.
- How to reconcile a notice with the same purchase arriving later over a bank
  API: matching on amount and a time window is the obvious rule, but the window
  is not yet chosen.
