import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';

export interface HelpArticle {
  id: string;
  icon: IconName;
  title: string;
  summary: string;
  body: string;
}

export interface HelpSection {
  id: string;
  icon: IconName;
  title: TranslationKey;
  articles: readonly HelpArticle[];
}

const AI_ARTICLES: readonly HelpArticle[] = [
  {
    id: 'sees',
    icon: 'BookOpen',
    title: 'What the assistant can see',
    summary: 'Names leave the device. Amounts are counted here.',
    body: `The assistant is not handed your ledger. It is handed a list of tools and it asks for what it needs, one question at a time.

---

## What leaves the device

- The words you type.
- The names of your categories and accounts, so it can tell a card from cash.
- The answer a tool gave it, which is a figure already worked out on this phone.

## What never leaves

- The database itself. No file, no export, no backup is uploaded.
- Your bank tokens and API keys. They live in the phone's secure storage.
- Anything at all, until you add a key of your own. With no key the assistant does not run.

---

## What happens when you ask a question

1. You ask what you spent on groceries last month.
2. The model reads the list of tools and asks for one of them.
3. The phone filters your rows, adds them up, and hands back a single sentence.
4. The model writes the answer around that figure, in your language.

### Why it is built this way

A model asked to add up two thousand rows will state a wrong total with complete confidence. So it never adds anything up. The model chooses the question and writes the answer; the phone does the arithmetic.

> Every figure you see in an answer was calculated on this device. If one is wrong, the fault is in a filter or a rate, not in the model.

This also keeps what is sent small. A question costs a few hundred words rather than your entire financial history.`,
  },
  {
    id: 'modes',
    icon: 'Sparkles',
    title: 'The three modes',
    summary: 'Read asks, write records, auto decides.',
    body: `The mode sits in the composer, next to the send button. It decides two things: what the assistant is allowed to do, and what is sent with your message.

---

## Read

Questions only. Nothing can be written to your ledger in this mode, whatever you ask for.

- The spending summary goes out.
- Your category names go out, so it can find what you mean.
- Nothing is ever recorded.

> This is the mode the chat opens on, every time. It is the only one that cannot change anything.

## Write

Recording only. You say what you spent and it prepares a transaction.

- Your account and category names go out, so it can pick the right ones.
- The spending summary does not.

## Auto

It decides for itself whether you are telling it something or asking it something. Both your names and the summary go out with every message, so this mode sends the most.

---

## Nothing is written without you

Even in write and auto, the assistant never saves anything on its own:

1. It prepares a draft.
2. It shows the draft to you as a card.
3. It waits.

You press save, or you press edit and fix it first. A refused draft leaves no trace.`,
  },
  {
    id: 'key',
    icon: 'KeyRound',
    title: 'Your key, your bill',
    summary: 'Bring your own key. Nothing is shipped with the app.',
    body: `The assistant needs a key from an AI provider. You add your own, and the bill is yours.

---

## Why the app has no key of its own

An APK is a zip file. Anything built into it can be read by anyone who downloads it, in about a minute.

> A key shipped inside the app would be a key given away, and it would be spent by strangers within a day.

So there is none. The key you add is read from the phone's secure storage at the moment a question is sent, and it is never written to a log or a backup.

---

## What it costs

Most providers have a free tier that is enough for ordinary use.

- Google's Gemini is the cheapest way in, and the app defaults to its smallest model.
- That model allows several hundred questions a day at no cost.
- A question is usually a few hundred words, so the allowance goes further here than in a general chat.

### If you hit a limit

The provider refuses and says so. The message it sends back is shown to you as it was written, not replaced with something vague — so if the answer is that the quota is spent, you will read exactly that.

---

## Choosing a model

Bigger models are slower and cost more. For this work the small one is usually right: the arithmetic is done on the phone, so the model is choosing a tool and writing a sentence, and it does that well.`,
  },
  {
    id: 'kept',
    icon: 'DatabaseBackup',
    title: 'What is kept, and for how long',
    summary: 'The conversation stays on the phone and clears itself.',
    body: `## Where the conversation lives

On this phone, in the app's own storage, alongside the ledger. It is not synced anywhere and it is not part of a backup you export.

---

## How long it stays

- It survives leaving the screen and closing the app, so you can come back to an answer.
- It clears itself once a day has passed without you using it.

You can clear it yourself at any time:

1. The bin in the header of the chat.
2. The button at the bottom of the setup tab.

Both remove every message immediately.

---

## What the provider keeps

That is between you and them, and it is worth reading their terms.

> What this app controls is what it sends, which is described in "What the assistant can see". What happens to it afterwards is their policy, not ours.

---

## Drafts

A transaction the assistant proposed but you never saved is part of the conversation, not the ledger. Clearing the chat removes it. It was never a transaction.`,
  },
  {
    id: 'wrong',
    icon: 'Info',
    title: 'When it gets things wrong',
    summary: 'What to expect, and how to say it so it works.',
    body: `The assistant is a language model. It is good at understanding a sentence and poor at being certain. Knowing where it slips saves you time.

---

## Picking the wrong account

It matches on the words you use.

- "Cash" finds a cash account.
- "Monobank" finds that bank.
- With two cash accounts, it picks the one whose currency matches the amount.

> Say the currency and the kind together — "200 hryvnia in cash" — and it is rarely wrong.

If you say nothing about the account, it has nothing to go on. The draft will show that, and you can fix it before saving.

---

## Getting the category wrong

Categories are guessed from the words. A coffee becomes whatever category you have named for it. If the guess is wrong, press edit rather than save; the ledger is only changed by you.

---

## Numbers it should not be trusted with

It does not add anything up. Every figure in an answer came from the phone.

> If a total looks wrong, the fault is in a filter or a rate, not in the model's arithmetic — and that is a bug worth reporting.

---

## When it answers nothing

Two ordinary reasons:

1. The provider refused, and the toast will say why.
2. The conversation went four rounds without an answer, which happens when a question is too vague to turn into a tool.

Ask a narrower question.

---

## Rates

Foreign amounts are converted with the rate stored on the transaction, which for bank transactions is the rate the bank actually charged. The assistant reads that figure; it does not look one up.`,
  },
];

const NOTICE_ARTICLES: readonly HelpArticle[] = [
  {
    id: 'banks',
    icon: 'Bell',
    title: 'Banks read from notifications',
    summary: 'Six banks are read on sight. The rest you teach in a minute.',
    body: `A payment shows up on the phone before it shows up in any export. OSB reads that notification and offers you the transaction it describes.

---

## Read on sight

- **monobank** — Ukraine
- **PrivatBank** — Ukraine
- **A-Bank** — Ukraine
- **Revolut**
- **Tatra banka** — Slovakia
- **UniCredit** — Czechia and Slovakia

These are matched by the app the notification came from, so a rename or a redesign of the text does not lose them.

## Everything else

Any other bank falls to the general reader, which knows how a payment is worded in twenty-six languages — spent, withdrawn, paid, received, credited — and pulls the figure out of the line.

If your bank is not on the list, open **Bank notifications** and turn on **Find my bank**. Every app that posts a notification is then shown to you, and you mark the one that is your bank. It is remembered from that point on, and nothing else is.

---

## What is read out of a notification

1. The amount and its currency.
2. Whether money left or arrived.
3. The last digits of the card, when the bank prints them.
4. The merchant or the sender, when the line carries a name.

Whatever is missing you fill in yourself — the notification is a draft, not a verdict.

> Android only gives an app the notifications you allow it to read, and takes them back the moment you withdraw that. Nothing is read before you grant it, and nothing is sent anywhere: the text is parsed on the phone and the notification itself is dropped.`,
  },
];

export const HELP_SECTIONS: readonly HelpSection[] = [
  {
    id: 'ai',
    icon: 'Bot',
    title: 'settings.ai',
    articles: AI_ARTICLES,
  },
  {
    id: 'notices',
    icon: 'Bell',
    title: 'notices.title',
    articles: NOTICE_ARTICLES,
  },
];

export const sectionById = (id: string): HelpSection | null =>
  HELP_SECTIONS.find((section) => section.id === id) ?? null;

export const articleById = (
  sectionId: string,
  articleId: string,
): HelpArticle | null =>
  sectionById(sectionId)?.articles.find((entry) => entry.id === articleId) ??
  null;
