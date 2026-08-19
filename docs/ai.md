# AI and voice input

Status: draft.

AI in OSB exists to solve one concrete problem: **recording cash transactions
is tedious.** Bank transactions arrive structured from a provider. Cash does
not — it has to be typed in, and that friction is why cash spending goes
untracked.

Everything below follows from that. AI here is an input method and a query
interface, not an assistant.

## Design principles

1. **The app is complete without it.** No key, no network, no model — every
   core feature still works. AI capabilities appear in the UI only when
   configured.
2. **Cheapest layer that can answer, answers.** A rule-based parser handles the
   common case; a model is a fallback, not a first resort.
3. **The model proposes, it never commits.** Writes go through a fixed set of
   validated tools, never raw SQL, and reach the database only after the user
   confirms.
4. **Audio never leaves the device.** Speech is transcribed by the platform
   recognizer. Only text is ever transmitted, and only when the cloud tier is
   reached.

## Three tiers

```
voice → platform SpeechRecognizer (free, on-device) → text
      → 1. rule parser        instant, offline, no cost
      → 2. cloud model        only if the parser failed or the query is analytical
      → 3. on-device model    optional, fully offline (planned)
      → structured proposal → user confirms → database
```

### Tier 1 — rule parser

Handles inputs like `250 coffee mono` or `spent 12 eur on lunch yesterday`.

Amount, currency, account and category are all drawn from small closed sets:
the user's own accounts, their own categories, a handful of date keywords.
Fuzzy matching against those lists resolves the overwhelming majority of
entries instantly, offline, at no cost, and — unlike a model — it cannot
invent a category that does not exist.

Most transactions never reach tier 2.

### Tier 2 — cloud model (optional, BYOK)

Used for input the parser could not resolve, and for analytical questions:
_"how much did I spend on coffee this month compared to last?"_

**Model: Gemini Flash-Lite.** At $0.10 / $1M input and $0.40 / $1M output it is
roughly an order of magnitude cheaper than comparable tiers from other
providers. A single transaction parse is ~200 input and ~50 output tokens —
about **$0.00004**. Parsing an entire 2000-transaction history costs under ten
cents.

The provider is behind an interface; swapping models is a configuration
change, not a rewrite.

#### Bring your own key

**No build of OSB contains an API key.** The user enters their own key in
Settings, where it is stored via `expo-secure-store` (Android Keystore).

This is not a precaution, it is the only workable design. An APK is a zip
archive; any embedded string is readable with `unzip` and `grep` in seconds,
and obfuscation only adds a minute to that. A shared key would also mean every
downloader spending the maintainer's quota.

Consequences, all of them good:

- one APK for everyone — no build variants to maintain
- the key exists only in the device keystore, never in a file or a repository
- users who want cloud features add a key; users who do not still get a
  complete app
- everyone pays for their own usage

CI and release builds pass secrets via EAS Secrets or environment variables.
`.env` is gitignored.

### Tier 3 — on-device model (planned)

For fully offline operation, a small model ships with or is downloaded by the
app. **Gemma 4 E2B** (2B parameters, Apache 2.0, released April 2026) is
designed for phones and uses Per-Layer Embeddings to reduce on-device memory.
It runs through llama.cpp or MediaPipe.

**Gemini Nano is not an option** for this project's reference device. Nano is
not bundled in an app — it lives in AICore, a system service gated on chipset
and system image and updated through Play system updates. The reference device
(moto g84 5G, Snapdragon 695) has no AICore package installed, and there is no
supported way to add one. Fallback to cloud, or to a self-bundled model, is the
documented approach.

Tier 3 is deferred: on a mid-range SoC it is slow, the model file is
1.5–2 GB, and tiers 1 and 2 already cover the use case.

## Write access and scopes

The model may create and modify transactions, but only through a whitelisted
tool surface. It never receives a SQL connection.

```ts
createTransaction({ amount, currency, accountId, categoryId, occurredAt, note? })
categorizeTransaction({ transactionId, categoryId })
queryTransactions({ from, to, categoryIds?, accountIds? })  // read-only
```

Every tool call is validated before execution — the account and category must
exist, the amount must parse, the date must be sane — and every write is shown
to the user for confirmation before it is applied.

Access is further constrained by user-configurable scopes:

| Scope                         | Default               |
| ----------------------------- | --------------------- |
| Visible accounts              | all                   |
| Read transactions             | on                    |
| Create transactions           | on, with confirmation |
| Modify existing transactions  | off                   |
| Modify categories and budgets | off                   |

The rationale is simple: this is the user's financial record. A model that can
issue arbitrary SQL against it is an unacceptable design, however convenient.

## Voice

Speech-to-text uses **`expo-speech-recognition`**, a New Architecture
compatible wrapper around Android's `SpeechRecognizer` and iOS's
`SFSpeechRecognizer`. It supports press-and-hold capture with live interim
transcripts.

`@react-native-voice/voice` is deliberately not used — it depends on the old
bridge and fails silently on React Native 0.73+.

Recognition is performed by the platform, frequently on-device, at no cost.
The resulting text enters the tier ladder above. **Audio is never uploaded.**

## Asking the ledger rather than shipping it

The assistant is not handed the ledger. It is handed a list of tools and asks
for what it needs; the query runs on the device and only its answer leaves.

    searchTransactions {"text": "pizza", "account": "Mono", "from": …, "to": …}
    spendingBy         {"groupBy": "category|account|payee|tag", "from": …}
    accountBalances    {}
    budgetStatus       {}
    comparePeriods     {"from": …, "to": …}
    upcoming           {"days": 7}
    netWorth           {"from": …, "to": …}
    cashFlow           {"from": …, "to": …}
    exchangeRate       {"text": "UAH"}

Four ways of grouping spending are one tool with a parameter rather than four
tools. Every tool costs a line in the rules that ride with each request and
another chance of the model reaching for the wrong one, so the catalogue grows
by parameters before it grows by names.

Nothing is attached to the question. A ninety-day summary used to ride along
with every one, which was two sources for the same figures: the summary always
covered ninety days while a tool covers the period actually asked about, so the
two disagreed by design and the model picked whichever sat closer. It is gone.

Sending the whole ledger would be about thirty thousand tokens a question on a
two-thousand-row file. The cost is small; the objections are not. Every
question would carry the entire ledger off the device, and a model asked to add
up forty rows will state a wrong total with total confidence.

**The protocol is JSON over the plain text interface**, not each vendor's
function-calling format. A reply is either `{"ask": …}` or `{"answer": …}`;
anything else is read as an answer. That works with all four vendors through
the one `ask` they already implement, and with any vendor added later, without
four request shapes and four parsers.

**Gemini is the exception, and it was not a choice.** A catalogue of names with
argument shapes written into the prompt is read by Gemini 3 as a set of
function declarations, and it answers with a native call — which fails, because
the request declared no functions. The reply comes back with no text at all and
`finishReason: MALFORMED_FUNCTION_CALL`, three times in three. Renaming the key
from `tool` to `ask` did not help; the shape of the catalogue is the trigger,
not the word. So `AiRequest` carries an optional `tools` list, the Gemini vendor
declares them properly, and the call it makes is translated back into the same
JSON the other vendors write by hand. Nothing above the vendor knows the
difference. The text rules still ride along, since they cost little and the
other three need them.

This was found by `tests/live/ai.test.ts` and by nothing else: every offline
test passed throughout.

The loop is bounded at four rounds. A model that keeps asking would otherwise
ask forever.
