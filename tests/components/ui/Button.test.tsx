import { fireEvent, render, screen } from '../render';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';

describe('Button', () => {
  it('calls back when pressed', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);

    await fireEvent.press(screen.getByText('Save'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('stays silent while disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" disabled onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('says it is a button', async () => {
    await render(<Button label="Save" onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toBeOnTheScreen();
  });

  it('renders children when it was given no label', async () => {
    await render(
      <Button onPress={jest.fn()}>
        <Text>Custom</Text>
      </Button>,
    );

    expect(screen.getByText('Custom')).toBeOnTheScreen();
  });

  it('prefers the label over any children', async () => {
    await render(
      <Button label="Save" onPress={jest.fn()}>
        <Text>Custom</Text>
      </Button>,
    );

    expect(screen.queryByText('Custom')).toBeNull();
    expect(screen.getByText('Save')).toBeOnTheScreen();
  });
});
