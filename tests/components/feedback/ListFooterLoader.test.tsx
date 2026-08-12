import { render, screen } from '../render';

import { ListFooterLoader } from '@/components/feedback/ListFooterLoader';

const childCount = () => {
  const tree = screen.toJSON();
  if (tree === null || Array.isArray(tree)) return 0;

  return tree.children?.length ?? 0;
};

describe('ListFooterLoader', () => {
  it('shows itself while a page is still to come', async () => {
    await render(<ListFooterLoader visible />);

    expect(childCount()).toBeGreaterThan(0);
  });

  it('takes up nothing once the list has arrived in full', async () => {
    await render(<ListFooterLoader visible={false} />);

    expect(childCount()).toBe(0);
  });
});
