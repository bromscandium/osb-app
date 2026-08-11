import { fireEvent, render, screen } from '../render';

import { ChipGroup } from '@/components/choice/ChipGroup';

const options = [
  { value: 'food', label: 'Food' },
  { value: 'rent', label: 'Rent' },
] as const;

describe('ChipGroup', () => {
  it('shows its title when it has one', async () => {
    await render(
      <ChipGroup
        title="Categories"
        options={options}
        selected={[]}
        onToggle={jest.fn()}
      />,
    );

    expect(screen.getByText('Categories')).toBeOnTheScreen();
  });

  it('toggles the chip that was tapped', async () => {
    const onToggle = jest.fn();
    await render(
      <ChipGroup options={options} selected={['food']} onToggle={onToggle} />,
    );

    await fireEvent.press(screen.getByText('Rent'));

    expect(onToggle).toHaveBeenCalledWith('rent');
  });

  it('marks every selected chip, and only those', async () => {
    await render(
      <ChipGroup options={options} selected={['rent']} onToggle={jest.fn()} />,
    );

    const selected = screen
      .getAllByRole('button')
      .filter((chip) => chip.props.accessibilityState?.selected === true);

    expect(selected).toHaveLength(1);
  });
});
