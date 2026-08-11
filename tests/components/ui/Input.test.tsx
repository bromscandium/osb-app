import { fireEvent, render, screen } from '../render';

import { Input } from '@/components/ui/Input';

describe('Input', () => {
  it('reports what was typed', async () => {
    const onChangeText = jest.fn();
    await render(<Input placeholder="Name" onChangeText={onChangeText} />);

    await fireEvent.changeText(
      screen.getByPlaceholderText('Name'),
      'Groceries',
    );

    expect(onChangeText).toHaveBeenCalledWith('Groceries');
  });

  it('shows the value it was handed', async () => {
    await render(<Input placeholder="Name" value="Rent" />);
    expect(screen.getByDisplayValue('Rent')).toBeOnTheScreen();
  });

  it('colours the placeholder and the caret from the theme', async () => {
    await render(<Input placeholder="Name" />);
    const field = screen.getByPlaceholderText('Name');

    expect(field.props.placeholderTextColor).toBeTruthy();
    expect(field.props.cursorColor).toBeTruthy();
    expect(field.props.cursorColor).not.toBe(field.props.placeholderTextColor);
  });
});
