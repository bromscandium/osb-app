import { fireEvent, render, screen } from '../render';

import { AmountField } from '@/components/fields/AmountField';

const setup = async (value = '', onChange = jest.fn()) => {
  await render(
    <AmountField
      label="Amount"
      value={value}
      doneLabel="Done"
      clearLabel="C"
      onChange={onChange}
    />,
  );

  return onChange;
};

const openPad = () => fireEvent.press(screen.getByLabelText('Amount'));

const tap = async (...keys: string[]) => {
  for (const key of keys) await fireEvent.press(screen.getByLabelText(key));
};

describe('AmountField', () => {
  it('shows a zero until it has a value', async () => {
    await setup();
    expect(screen.getByText('0')).toBeOnTheScreen();
  });

  it('shows the amount and leaves the currency to the field beside it', async () => {
    await setup('12.50');
    expect(screen.getByText('12.50')).toBeOnTheScreen();
    expect(screen.queryByText('UAH')).toBeNull();
  });

  it('keeps the pad shut until the field is tapped', async () => {
    await setup();
    expect(screen.queryByText('Done')).toBeNull();

    await openPad();

    expect(screen.getByText('Done')).toBeOnTheScreen();
  });

  it('returns what was typed', async () => {
    const onChange = await setup();

    await openPad();
    await tap('1', '2');
    await fireEvent.press(screen.getByText('Done'));

    expect(onChange).toHaveBeenCalledWith('12');
  });

  it('works out an expression instead of storing it', async () => {
    const onChange = await setup();

    await openPad();
    await tap('1', '0', '+', '5');
    await fireEvent.press(screen.getByText('Done'));

    expect(onChange).toHaveBeenCalledWith('15');
  });

  it('previews the sum before it is committed', async () => {
    await setup();

    await openPad();
    await tap('1', '0', '+', '5');

    expect(screen.getByText('10+5 =')).toBeOnTheScreen();
    expect(screen.getByText('15')).toBeOnTheScreen();
  });

  it('takes the last digit back', async () => {
    const onChange = await setup();

    await openPad();
    await tap('1', '2', '3', 'backspace');
    await fireEvent.press(screen.getByText('Done'));

    expect(onChange).toHaveBeenCalledWith('12');
  });

  it('clears everything when asked', async () => {
    const onChange = await setup();

    await openPad();
    await tap('9', '9');
    await tap('clear');
    await fireEvent.press(screen.getByText('Done'));

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('opens on the value it already holds', async () => {
    const onChange = await setup('42');

    await openPad();
    await fireEvent.press(screen.getByText('Done'));

    expect(onChange).toHaveBeenCalledWith('42');
  });

  it('shows an error under the field', async () => {
    await render(
      <AmountField
        label="Amount"
        value=""
        doneLabel="Done"
        clearLabel="C"
        error="Enter an amount"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Enter an amount')).toBeOnTheScreen();
  });
});
