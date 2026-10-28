# Boundary contracts

`docs/` is reference reading. **`specs/` is binding** — check it before touching
a boundary, and change both sides in the same commit.

A contract is warranted only when a shape is **shared, fragile, and not
auto-derivable**. Entity types come from `src/lib/db/schema.ts` and are checked
by the compiler; they need no spec. OSB has exactly five real boundaries:

| Contract                                | Binds                                   | Status                                                   |
| --------------------------------------- | --------------------------------------- | -------------------------------------------------------- |
| [external-tx](contracts/external-tx.md) | Bank providers ↔ sync layer             | draft                                                    |
| ai-tools                                | AI tier ↔ database write path           | not written yet                                          |
| file-formats                            | OSB ↔ any external converter            | lives in [docs/file-formats.md](../docs/file-formats.md) |
| notification-bridge                     | Kotlin native module ↔ JavaScript       | not written yet                                          |
| [logging](logging.md)                   | Every logging module ↔ diagnostics file | implemented                                              |

Template: [`_template.md`](_template.md).
