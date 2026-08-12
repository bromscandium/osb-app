import { render, screen } from '../render';

import { EmptyState } from '@/components/states/EmptyState';
import { Text } from '@/components/ui/Text';

describe('EmptyState', () => {
  it('says why it is empty', async () => {
    await render(
      <EmptyState
        icon="Users"
        title="No payees yet"
        hint="They appear once you record a transaction"
      />,
    );

    expect(screen.getByText('No payees yet')).toBeOnTheScreen();
    expect(
      screen.getByText('They appear once you record a transaction'),
    ).toBeOnTheScreen();
  });

  it('works with a title alone', async () => {
    await render(<EmptyState icon="Users" title="No payees yet" />);
    expect(screen.getAllByText(/./)).toHaveLength(1);
  });

  it('makes room for an action', async () => {
    await render(
      <EmptyState icon="Users" title="No payees yet">
        <Text>Add one</Text>
      </EmptyState>,
    );

    expect(screen.getByText('Add one')).toBeOnTheScreen();
  });
});
