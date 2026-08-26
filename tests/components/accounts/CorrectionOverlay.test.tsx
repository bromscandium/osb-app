import { waitFor } from '@testing-library/react-native';

import { render, screen } from '../render';

import { CorrectionOverlay } from '@/features/accounts/components/CorrectionOverlay';
import { balanceWithout } from '@/lib/db/repositories/corrections';

const held = balanceWithout as jest.MockedFunction<typeof balanceWithout>;

jest.mock('@/lib/db/repositories/corrections', () => ({
  balanceWithout: jest.fn(),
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

describe('the balances overlay', () => {
  it('opens with the balance already in the actual field', async () => {
    held.mockResolvedValue({ opening: 500_000_000, movement: 1_000_000_000 });

    void render(
      <CorrectionOverlay
        visible
        accountId="a1"
        currency="UAH"
        onClose={jest.fn()}
      />,
    );

    await waitFor(() => expect(screen.getByText('1500')).toBeOnTheScreen());
    expect(screen.getByText('500')).toBeOnTheScreen();
  });

  it('shows a bare opening balance when nothing has moved', async () => {
    held.mockResolvedValue({ opening: 0, movement: 2_400_500_000 });

    void render(
      <CorrectionOverlay
        visible
        accountId="a1"
        currency="UAH"
        onClose={jest.fn()}
      />,
    );

    await waitFor(() => expect(screen.getByText('2400.5')).toBeOnTheScreen());
  });
});
