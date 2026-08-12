import { fireEvent, render, screen } from '../render';

import { FormActions } from '@/components/rows/FormActions';

describe('FormActions', () => {
  it('offers to bring an archived thing back', async () => {
    const onRestore = jest.fn();
    await render(
      <FormActions
        submitLabel="Save"
        onSubmit={jest.fn()}
        archived
        archiveLabel="Archive"
        restoreLabel="Restore"
        onArchive={jest.fn()}
        onRestore={onRestore}
      />,
    );

    await fireEvent.press(screen.getByText('Restore'));

    expect(onRestore).toHaveBeenCalledTimes(1);
  });

  it('does not offer to archive what is already archived', async () => {
    await render(
      <FormActions
        submitLabel="Save"
        onSubmit={jest.fn()}
        archived
        archiveLabel="Archive"
        restoreLabel="Restore"
        onArchive={jest.fn()}
        onRestore={jest.fn()}
      />,
    );

    expect(screen.queryByText('Archive')).toBeNull();
  });

  it('offers to archive what is not', async () => {
    await render(
      <FormActions
        submitLabel="Save"
        onSubmit={jest.fn()}
        archiveLabel="Archive"
        restoreLabel="Restore"
        onArchive={jest.fn()}
        onRestore={jest.fn()}
      />,
    );

    expect(screen.getByText('Archive')).toBeTruthy();
    expect(screen.queryByText('Restore')).toBeNull();
  });
});
