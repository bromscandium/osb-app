import { render } from '../render';

import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';

jest.mock('@/lib/db/repositories/corrections', () => ({
  writeCorrection: jest.fn(),
  updateCorrection: jest.fn(),
}));

jest.mock('@/store/rates', () => ({
  useRatesStore: { getState: () => ({ table: null }) },
}));

jest.mock('@/store/formatting', () => ({
  useFormattingStore: (select: (state: { baseCurrency: string }) => unknown) =>
    select({ baseCurrency: 'UAH' }),
}));

jest.mock('@/lib/db/repositories/accounts', () => ({
  setOpeningBalance: jest.fn(),
}));

const open = async (opening: number, movement: number) =>
  render(
    <CorrectionOverlay
      visible
      accountId="a1"
      currency="UAH"
      opening={opening}
      movement={movement}
      onClose={jest.fn()}
    />,
  );

describe('the balances overlay', () => {
  it('opens with the balance already in the actual field', async () => {
    const view = await open(500_000_000, 1_000_000_000);

    expect(view.getByText('1500')).toBeOnTheScreen();
    expect(view.getByText('500')).toBeOnTheScreen();
  });

  it('holds an imported account, whose opening is nothing', async () => {
    const view = await open(0, 2_400_500_000);

    expect(view.getByText('2400.5')).toBeOnTheScreen();
  });

  it('holds a balance that is owed rather than held', async () => {
    const view = await open(0, -1_250_750_000);

    expect(view.getByText('-1250.75')).toBeOnTheScreen();
  });
});
