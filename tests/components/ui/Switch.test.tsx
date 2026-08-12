import { fireEvent, render, screen } from '../render';

import { Switch } from '@/components/ui/Switch';

describe('Switch', () => {
  it('reports the value it was flipped to', async () => {
    const onValueChange = jest.fn();
    await render(<Switch value={false} onValueChange={onValueChange} />);

    await fireEvent(screen.getByRole('switch'), 'valueChange', true);

    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('shows the value it was handed', async () => {
    await render(<Switch value onValueChange={jest.fn()} />);
    expect(screen.getByRole('switch').props.value).toBe(true);
  });
});
