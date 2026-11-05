# File Formats

OSB reads and writes three formats. Each exists for a different job, and none
of them is a proprietary container.

| Format      | Extension | Job                               | Lossless |
| ----------- | --------- | --------------------------------- | -------- |
| Backup      | `.osb`    | Full backup and restore           | Yes      |
| Interchange | `.json`   | Move data to or from another tool | Yes      |
| Spreadsheet | `.csv`    | Open in Excel, Sheets, anything   | No       |

---

## `.osb` — full backup

**An `.osb` file is a plain SQLite 3 database.** The extension is branding, not
a format.

It exists for the same practical reasons every mobile app renames its database:
the file associates with the app, and the user does not open it by accident in
something that would corrupt it. It is stated plainly here so that nobody has
to reverse engineer it to find out — open it with any SQLite client:

```bash
sqlite3 backup.osb '.tables'
```

The schema is the one in `src/lib/db/schema.ts`, and `user_version` records the
migration the file was written at. Restoring a backup from a newer app version
than the one installed is refused rather than attempted.

Encryption is optional and off by default. When enabled, the file is encrypted
as a whole with a user-supplied passphrase; the plaintext inside is still an
ordinary SQLite database.

---

## JSON — interchange

Human-readable, diffable, and the format to target when writing a converter.

```jsonc
{
  "format": "osb-export",
  "version": 1,
  "exportedAt": "2026-08-03T17:00:00.000Z",
  "currencies": [{ "code": "UAH", "name": "Ukrainian hryvnia", "decimals": 2 }],
  "accountTypes": [{ "id": "…", "name": "Bank", "group": "asset" }],
  "accounts": [
    {
      "id": "…",
      "name": "Mono black",
      "typeId": "…",
      "currency": "UAH",
      "openingBalance": 0,
    },
  ],
  "categories": [
    { "id": "…", "name": "Coffee", "kind": "expense", "parentId": "…" },
  ],
  "payees": [{ "id": "…", "name": "Aroma Kava" }],
  "tags": [{ "id": "…", "name": "work" }],
  "transactions": [
    {
      "id": "…",
      "type": "expense",
      "amount": -85000000,
      "currency": "UAH",
      "fxRate": 1,
      "fee": null,
      "feeCurrency": null,
      "occurredAt": "2026-08-03T09:12:44.000Z",
      "accountId": "…",
      "categoryId": "…",
      "payeeId": "…",
      "note": null,
      "status": "accepted",
      "source": "manual",
      "tagIds": [],
    },
  ],
  "budgets": [],
  "recurrences": [],
}
```

Five rules that matter more than the rest:

- **`amount` is a signed integer in micro-units.** Real value is
  `amount / 1_000_000`. `-85000000` is `-85.00`. Not cents.
- **`type` is one of `expense`, `income`, `transfer`, `opening` or
  `correction`.** `opening` carries a starting balance brought in from another
  tracker; `correction` reconciles an account to a figure the bank reported.
  Neither is a spend or an earning, so both stay out of income and expense
  totals while still moving the balance.
- **`status` is one of `accepted`, `draft` or `cancelled`.** Only `accepted`
  counts towards balances and reports; the other two are kept and shown but
  totalled nowhere.
- **`fee` is a positive integer in micro-units of `feeCurrency`, or `null`.**
  It is charged on top of `amount` to the account the transaction is
  booked on, whatever the type.
- **`occurredAt` is ISO-8601 UTC.** Local timestamps without a zone are
  rejected on import rather than guessed.

`version` is the export schema version, independent of the app version. An
importer should refuse a `version` it does not know rather than partially read
it.

---

## CSV — spreadsheet

One row per transaction, flattened. Lossy by nature: it drops attachments,
tag relations, recurrence rules and split structure. Use JSON to migrate, CSV
to look at.

```csv
date,type,amount,currency,account,counter_account,category,payee,note,fee,fee_currency
2026-08-03T09:12:44.000Z,expense,-85.00,UAH,Mono black,,Coffee,Aroma Kava,,2.00,UAH
```

Note the difference from JSON: **CSV amounts are decimal**, not micro-units,
because the file is meant to be read by a human and by spreadsheet software.
Import parses them back with `parseAmountInput`, accepting both `.` and `,` as
the decimal separator.

Import matches accounts, categories and payees **by name**, creating anything
missing. Names are matched case-insensitively after trimming.

---

## Importing from Bluecoins (`.fydb`)

A Bluecoins backup is also a plain SQLite database, so it is read directly.

| Bluecoins                                    | OSB                                           | Note                                                    |
| -------------------------------------------- | --------------------------------------------- | ------------------------------------------------------- |
| `TRANSACTIONSTABLE.amount`                   | `transactions.amount`                         | Same micro-unit scale, copied as-is                     |
| `TRANSACTIONSTABLE.date`                     | `transactions.occurredAt`                     | `yyyy-MM-dd HH:mm:ss[.SSS]` local → ISO UTC             |
| `transactionTypeID` 3 / 4 / 5 / 2            | `expense` / `income` / `transfer` / `opening` |                                                         |
| `ACCOUNTSTABLE`                              | `accounts`                                    |                                                         |
| `ACCOUNTTYPETABLE` + `ACCOUNTINGGROUPTABLE`  | `account_types`                               | Two tables collapse into one with a `group` column      |
| `PARENTCATEGORYTABLE` + `CHILDCATEGORYTABLE` | `categories`                                  | Flattened into the tree via `parentId`                  |
| `ITEMTABLE`                                  | `payees`                                      |                                                         |
| `LABELSTABLE`                                | `tags` + `transaction_tags`                   | Bluecoins stores one row per (label, transaction)       |
| `budgetAmount`, `budgetPeriod` on categories | `budgets`                                     | Extracted into their own rows                           |
| `SMSSTABLE`, `NOTIFICATIONTABLE`             | —                                             | Not imported; OSB does not replicate text-parsing rules |

Both Bluecoins date shapes occur in real files. `src/lib/time/parseFlexibleDate`
handles both; importers must not parse dates themselves.

Four traps worth stating explicitly, because all of them fail silently:

- **`deletedTransaction` is not a boolean.** Active rows carry `6` and trashed
  rows carry `5` — there is no `0` or `1` anywhere in the column. Filtering on
  `= 0` imports nothing at all, which looks like an empty backup rather than a
  bug.
- **`amount` is already in micro-units** and is copied across unchanged. Do not
  rescale it.
- **`status` 3 is a voided row.** It sits in the table looking ordinary and
  Bluecoins counts it towards nothing. Three such rows in a real backup put one
  account 98.62 out, which is small enough to read as a rounding fault.
- **A row can record no conversion at all.** `conversionRateNew` is sometimes
  `1` on a row whose currency is not the base one. The amount is then already
  in that currency, and the rate the backup does hold — the account's
  `accountConversionRateNew` — is what turns it back into the base. Reading the
  missing rate as one counted 282 hryvnia as 282 euro.
- **A transfer is two rows, not one.** Bluecoins writes the outgoing side with
  `accountReference` 1 and the incoming side with 2, each carrying the amount
  in its own account's currency. Dropping the second side loses the sum that
  actually arrived, so both are imported and neither is given a
  `counterAccountId` — they are linked by `transferGroupId` instead.

The importer lives in `scripts/import-fydb.ts` and is verified against a real
backup: every one of thirteen accounts reproduces the balance Bluecoins shows
for it, to the cent.

---

## Where backups live

Every backup is a folder in `<app documents>/backups/`, named for the moment it
was taken — `osb-2026-08-12-21-30-05`. Inside it:

- `ledger.osb` — the database, as before
- `photos.zip` — every receipt, in a plain ZIP any tool can open

With a password, both become `.enc`: the file carries its own scrypt salt in
front of the sealed bytes, so any installation can open it given the password
— nothing is tied to the device that wrote it. Photographs are already
compressed, so the ZIP is a container for them rather than a compressor; it
earns its keep on everything else.

Saving a copy out writes the database alone as one `osb-<date>.osb` file;
receipts stay in `photos.zip` inside the backup folder.
Restoring from a file takes either: an `.osb` replaces the ledger, a
`photos.zip` puts the receipts back, and a `.enc` of either asks for the
password first. The ledger stores each photo by its file name, so restored
receipts find their transactions on any device.

Older single-file backups are still listed and restored. Restoring reads that folder and
offers what it finds, newest first, so nothing has to be hunted for. The twenty
most recent are kept and older ones fall away.

The folder is the app's own storage: it survives updates and needs no
permission, and **uninstalling the app takes it with it**. That is precisely
why exporting a copy elsewhere is a separate action, and why the backup screen
offers to save any single backup out to a folder or share sheet.

The date lives in the filename rather than in file metadata, because the name
is the only thing that survives being copied off the device.

---

## Where an export lands

Building a file and deciding what happens to it are separate steps.
`exporter.ts` writes the JSON, CSV or `.osb` into the cache directory and hands
it to `deliver()`, which takes one of two destinations:

- **`folder`** — a Storage Access Framework directory picker. The file is
  written into whatever folder the person chose, and the toast names that
  folder rather than a `content://` tree.
- **`share`** — the system share sheet, as before.

Adding a third destination means adding a branch in `destination.ts` and a
member to `exportDestinations`; the three export functions do not change.

An export that was cancelled says nothing. It used to report the cache path it
had written to whether or not anything left the app.

---

## Writing your own converter

Target JSON. It is the only format that is both lossless and stable.

1. Produce the object shown above, with `format: "osb-export"` and `version: 1`.
2. Amounts as signed micro-unit integers; expenses negative.
3. Timestamps as ISO-8601 UTC.
4. IDs may be any unique strings — OSB does not require UUIDs on import, only
   internal consistency between the referenced ids.
5. Omit sections you have no data for; do not emit `null` for them.

If a converter is generally useful, a pull request adding it is welcome —
see [CONTRIBUTING.md](../CONTRIBUTING.md).
