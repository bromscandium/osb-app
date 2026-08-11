import { fireEvent, render, screen } from '../render';

import { EntityRow } from '@/components/rows/EntityRow';

describe('EntityRow', () => {
  it('opens what it names when tapped', async () => {
    const onPress = jest.fn();
    await render(<EntityRow name="Silpo" fallback="Users" onPress={onPress} />);

    await fireEvent.press(screen.getByLabelText('Silpo'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows nothing but the name when that is all it has', async () => {
    await render(
      <EntityRow name="Silpo" fallback="Users" onPress={jest.fn()} />,
    );

    expect(screen.getAllByText(/./)).toHaveLength(1);
  });

  it('shows a subtitle and a trailing note when it has them', async () => {
    await render(
      <EntityRow
        name="Silpo"
        subtitle="Groceries"
        trailing="12 transactions"
        fallback="Users"
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText('Groceries')).toBeOnTheScreen();
    expect(screen.getByText('12 transactions')).toBeOnTheScreen();
  });

  it('names itself for a screen reader', async () => {
    await render(
      <EntityRow name="Silpo" fallback="Users" onPress={jest.fn()} />,
    );
    expect(screen.getByLabelText('Silpo')).toBeOnTheScreen();
  });
});
