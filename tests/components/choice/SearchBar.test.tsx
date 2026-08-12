import { fireEvent, render, screen } from '../render';

import { SearchBar } from '@/components/choice/SearchBar';

const base = {
  value: '',
  placeholder: 'Search',
  clearLabel: 'Close',
  onChange: jest.fn(),
};

describe('SearchBar', () => {
  it('offers nothing but the field when it is given nothing else', async () => {
    await render(<SearchBar {...base} onChange={jest.fn()} />);

    expect(screen.queryByLabelText('New account')).toBeNull();
    expect(screen.queryByLabelText('Filters')).toBeNull();
  });

  it('creates when the plus is pressed', async () => {
    const onCreate = jest.fn();
    await render(
      <SearchBar
        {...base}
        onChange={jest.fn()}
        createLabel="New account"
        onCreate={onCreate}
      />,
    );

    await fireEvent.press(screen.getByLabelText('New account'));

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('opens one screen however fast the plus is hit', async () => {
    const onCreate = jest.fn();
    await render(
      <SearchBar
        {...base}
        onChange={jest.fn()}
        createLabel="New account"
        onCreate={onCreate}
      />,
    );

    const plus = screen.getByLabelText('New account');
    await fireEvent.press(plus);
    await fireEvent.press(plus);
    await fireEvent.press(plus);

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('still opens the filters it is given', async () => {
    const onOpenFilters = jest.fn();
    await render(
      <SearchBar
        {...base}
        onChange={jest.fn()}
        filterLabel="Filters"
        onOpenFilters={onOpenFilters}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Filters'));

    expect(onOpenFilters).toHaveBeenCalledTimes(1);
  });
});
