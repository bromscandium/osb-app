import { fireEvent, render, screen } from '../render';

import { Confirm } from '@/components/overlays/Confirm';

const setup = async (
  visible: boolean,
  handlers: { onConfirm?: jest.Mock; onCancel?: jest.Mock } = {},
) => {
  const onConfirm = handlers.onConfirm ?? jest.fn();
  const onCancel = handlers.onCancel ?? jest.fn();

  await render(
    <Confirm
      visible={visible}
      title="Delete this payee?"
      hint="Its transactions keep their amounts"
      confirmLabel="Delete"
      cancelLabel="Keep"
      destructive
      onCancel={onCancel}
      onConfirm={onConfirm}
    />,
  );

  return { onConfirm, onCancel };
};

describe('Confirm', () => {
  it('stays out of the way while hidden', async () => {
    await setup(false);
    expect(screen.queryByText('Delete this payee?')).toBeNull();
  });

  it('asks the question it was given', async () => {
    await setup(true);

    expect(screen.getByText('Delete this payee?')).toBeOnTheScreen();
    expect(
      screen.getByText('Its transactions keep their amounts'),
    ).toBeOnTheScreen();
  });

  it('confirms only when the confirm button is pressed', async () => {
    const { onConfirm, onCancel } = await setup(true);

    await fireEvent.press(screen.getByText('Delete'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels without confirming', async () => {
    const { onConfirm, onCancel } = await setup(true);

    await fireEvent.press(screen.getByText('Keep'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
