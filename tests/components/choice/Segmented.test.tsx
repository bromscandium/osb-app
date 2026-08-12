import { fireEvent, render, screen } from '../render';

import { Segmented } from '@/components/choice/Segmented';

const options = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
] as const;

describe('Segmented', () => {
  it('offers every option', async () => {
    await render(
      <Segmented options={options} value="expense" onChange={jest.fn()} />,
    );

    for (const option of options) {
      expect(screen.getByText(option.label)).toBeOnTheScreen();
    }
  });

  it('reports the option that was tapped', async () => {
    const onChange = jest.fn();
    await render(
      <Segmented options={options} value="expense" onChange={onChange} />,
    );

    await fireEvent.press(screen.getByText('Income'));

    expect(onChange).toHaveBeenCalledWith('income');
  });

  it('marks only the current option as selected', async () => {
    await render(
      <Segmented options={options} value="income" onChange={jest.fn()} />,
    );

    const selected = screen
      .getAllByRole('button')
      .filter((option) => option.props.accessibilityState?.selected === true);

    expect(selected).toHaveLength(1);
  });

  it('survives a value that is not among the options', async () => {
    await render(
      <Segmented
        options={options}
        value={'nonsense' as 'expense'}
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Expense')).toBeOnTheScreen();
  });
});
