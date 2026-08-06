import type {
  ColorProp,
  WidgetTaskHandlerProps,
} from 'react-native-android-widget';

import { accountBalance } from '@/features/accounts/domain/balance';
import { accountListQuery } from '@/lib/db/repositories/accounts';
import { transactionListQuery } from '@/lib/db/repositories/transactions';
import { DEFAULT_BASE_CURRENCY, formatMoney, microsFromRaw } from '@/lib/money';
import { getLockSettings } from '@/features/security/domain/lock';
import { LockedWidget } from './LockedWidget';
import { QuickAddWidget } from './QuickAddWidget';
import { SummaryWidget } from './SummaryWidget';
import { buildSnapshot } from '../domain/snapshot';

const PALETTE: {
  background: ColorProp;
  foreground: ColorProp;
  muted: ColorProp;
} = {
  background: '#0A0A0A',
  foreground: '#FFFFFF',
  muted: '#9A9A9A',
};

const ACCENT: ColorProp = '#14B8A6';
const ON_ACCENT: ColorProp = '#04201C';
const QUICK_ADD_URI = 'osb://transaction/new';

export const widgetTaskHandler = async (props: WidgetTaskHandlerProps) => {
  const lock = await getLockSettings();
  const locked = lock.lockEnabled && lock.hasSecret;

  if (props.widgetInfo.widgetName === 'QuickAdd') {
    props.renderWidget(
      <QuickAddWidget
        accent={ACCENT}
        onAccent={ON_ACCENT}
        uri={locked && lock.widgetLock ? 'osb://' : QUICK_ADD_URI}
      />,
    );

    return;
  }

  if (locked) {
    props.renderWidget(
      <LockedWidget label="OSB" hint="Locked" colors={PALETTE} />,
    );

    return;
  }

  const accounts = await accountListQuery;
  const rows = await transactionListQuery;

  const balance = accounts
    .filter((account) => !account.archived)
    .reduce(
      (total, account) =>
        total +
        Number(
          accountBalance({
            accountId: account.id,
            openingBalance: account.openingBalance,
            outgoing: account.outgoing,
            incoming: account.incoming,
          }),
        ),
      0,
    );

  const currency = accounts[0]?.currency ?? DEFAULT_BASE_CURRENCY;
  const snapshot = buildSnapshot(balance, rows, currency);

  props.renderWidget(
    <SummaryWidget
      snapshot={snapshot}
      labels={{ balance: 'Balance', today: 'Today', month: 'This month' }}
      format={(value) =>
        formatMoney(microsFromRaw(value), currency, { locale: 'en' })
      }
      colors={PALETTE}
    />,
  );
};
