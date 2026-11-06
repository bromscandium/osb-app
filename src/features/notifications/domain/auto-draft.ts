import { collectNotices, noticeLinks } from './catcher';
import { accountFor, currencyFor } from './links';
import { twinOf, TWIN_WINDOW_MS } from './twin';
import {
  LAST_RESORT_CURRENCY,
  parseNotice,
} from '@/lib/providers/notices/parse';
import { noticeBanks } from '@/lib/providers/notices/banks';
import { toMicros } from '@/lib/money';
import { readSetting } from '@/lib/db/repositories/settings';
import {
  markNoticeHandled,
  noticeListQuery,
} from '@/lib/db/repositories/notices';
import {
  createTransaction,
  draftsSinceQuery,
  syncedSinceQuery,
} from '@/lib/db/repositories/transactions';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';
import { autoDrafting, AUTO_DRAFT_KEY } from './auto-draft-pref';

let running: Promise<number> | null = null;

export const draftFromNotices = (now: Date): Promise<number> => {
  running ??= draftOnce(now).finally(() => {
    running = null;
  });

  return running;
};

interface DraftContext {
  links: Awaited<ReturnType<typeof noticeLinks>>;
  seen: Parameters<typeof twinOf>[1][number][];
  accounts: Awaited<ReturnType<typeof accountListQuery>>;
  table: ReturnType<typeof useRatesStore.getState>['table'];
  baseCurrency: ReturnType<typeof useFormattingStore.getState>['baseCurrency'];
}

const draftRow = async (
  row: Awaited<ReturnType<typeof noticeListQuery>>[number],
  { links, seen, accounts, table, baseCurrency }: DraftContext,
): Promise<boolean> => {
  const parsed = parseNotice(
    {
      packageName: row.packageName,
      title: row.title,
      text: row.body,
      postedAt: row.postedAt,
    },
    noticeBanks,
    currencyFor(links, row.packageName, accounts, baseCurrency) ??
      LAST_RESORT_CURRENCY,
  );

  if (!parsed) return false;

  const accountId = accountFor(links, row.packageName, parsed.card, {
    currency: parsed.accountCurrency ?? parsed.currency,
    accounts,
  });
  if (!accountId) return false;

  const movement = {
    amount: parsed.amount,
    currency: parsed.currency,
    direction: parsed.direction,
    occurredAt: parsed.occurredAt,
  };

  const twin = twinOf(movement, seen);

  if (twin) {
    await markNoticeHandled(row.id, twin.id);
    return false;
  }

  await markNoticeHandled(row.id);

  const id = await createTransaction({
    values: {
      type: parsed.direction,
      amount: toMicros(
        parsed.direction === 'expense' ? -parsed.amount : parsed.amount,
      ),
      currency: parsed.currency,
      occurredAt: parsed.occurredAt,
      accountId,
      counterAccountId: null,
      categoryId: null,
      note: null,
      counted: true,
      rate: null,
      baseRate: null,
      received: null,
    },
    itemsLine: parsed.merchant,
    table,
    baseCurrency,
    status: 'draft',
    source: 'notice',
  });

  seen.push({
    id,
    amount: toMicros(
      parsed.direction === 'expense' ? -parsed.amount : parsed.amount,
    ),
    currency: parsed.currency,
    occurredAt: parsed.occurredAt,
  });

  await markNoticeHandled(row.id, id);

  return true;
};

const draftOnce = async (now: Date): Promise<number> => {
  await collectNotices();

  if (!autoDrafting(await readSetting(AUTO_DRAFT_KEY))) return 0;

  const links = await noticeLinks();
  if (links.length === 0) return 0;

  const rows = await noticeListQuery();
  if (rows.length === 0) return 0;

  const earliest = Math.min(
    now.getTime(),
    ...rows.map((row) => Date.parse(row.postedAt)).filter(Number.isFinite),
  );
  const since = new Date(earliest - TWIN_WINDOW_MS).toISOString();

  const seen = [
    ...(await syncedSinceQuery(since)),
    ...(await draftsSinceQuery(since)),
  ];

  const accounts = await accountListQuery();
  const table = useRatesStore.getState().table;
  const baseCurrency = useFormattingStore.getState().baseCurrency;

  let written = 0;

  const context = { links, seen, accounts, table, baseCurrency };

  for (const row of rows) {
    if (await draftRow(row, context)) written += 1;
  }

  return written;
};
