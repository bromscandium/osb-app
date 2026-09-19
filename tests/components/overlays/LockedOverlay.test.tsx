import { act, render, screen } from '../render';

import { Overlay } from '@/components/overlays/Overlay';
import { Text } from '@/components/ui/Text';
import { useLockUi } from '@/store/lock-ui';

const sheet = async () => {
  await render(
    <Overlay visible onClose={jest.fn()}>
      <Text>Rent 12000</Text>
    </Overlay>,
  );
};

describe('a sheet left open behind the lock', () => {
  afterEach(async () => {
    await act(() => {
      useLockUi.getState().hold(false);
      return Promise.resolve();
    });
  });

  it('shows its content while the app is open', async () => {
    useLockUi.getState().hold(false);
    await sheet();

    expect(screen.queryByText('Rent 12000')).not.toBeNull();
  });

  it('is gone the moment the lock takes hold', async () => {
    useLockUi.getState().hold(true);
    await sheet();

    expect(screen.queryByText('Rent 12000')).toBeNull();
  });
});
