import { fireEvent, render, screen } from '../render';

import { ToggleRow } from '@/components/rows/ToggleRow';

describe('ToggleRow', () => {
  it('reports the value it was flipped to', async () => {
    const onValueChange = jest.fn();
    await render(
      <ToggleRow
        label="Hide balances"
        value={false}
        onValueChange={onValueChange}
      />,
    );

    await fireEvent(screen.getByRole('switch'), 'valueChange', true);

    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('shows a hint under its label', async () => {
    await render(
      <ToggleRow
        label="Hide balances"
        hint="Blurs every amount on the dashboard"
        value
        onValueChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Hide balances')).toBeOnTheScreen();
    expect(
      screen.getByText('Blurs every amount on the dashboard'),
    ).toBeOnTheScreen();
  });

  it('has no hint when it was given none', async () => {
    await render(
      <ToggleRow label="Hide balances" value onValueChange={jest.fn()} />,
    );

    expect(screen.getAllByText(/./)).toHaveLength(1);
  });
});
