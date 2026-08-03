# Contract: <name>

- **Status:** draft | agreed | implemented
- **Owners:** <the two sides this contract binds>
- **Supersedes:** <link to what this replaces, if any>

## Summary

One paragraph: what this contract governs and why it needs a spec at all.

A spec is warranted only when a shape is **shared, fragile, and not
auto-derivable**. Types that come from the Drizzle schema are already checked by
the compiler and need no spec.

## Shape

```ts
// canonical source: src/...
```

## Invariants

- What must remain true on both sides of the boundary.

## Acceptance criteria

- [ ] Both sides agree on the exact shape.
- [ ] Changing the shape requires editing both sides in the same change.

## Open questions

- ...
