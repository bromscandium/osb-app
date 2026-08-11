import { render, screen } from '@testing-library/react-native';

import { Text } from '@/components/ui/Text';

const styles = (style: unknown): Record<string, unknown>[] =>
  [style].flat(Infinity).filter(Boolean) as Record<string, unknown>[];

const colorOf = (style: unknown): unknown =>
  styles(style).reduce<unknown>((found, entry) => entry.color ?? found, null);

const sizeOf = (style: unknown): number =>
  styles(style).reduce<number>(
    (found, entry) =>
      typeof entry.fontSize === 'number' ? entry.fontSize : found,
    0,
  );

describe('Text', () => {
  it('renders what it was given', async () => {
    await render(<Text>Groceries</Text>);
    expect(screen.getByText('Groceries')).toBeOnTheScreen();
  });

  it('sizes a title above a caption', async () => {
    await render(<Text variant="title">Heading</Text>);
    const title = sizeOf(screen.getByText('Heading').props.style);

    await render(<Text variant="caption">Note</Text>);
    const caption = sizeOf(screen.getByText('Note').props.style);

    expect(title).toBeGreaterThan(caption);
  });

  it('mutes a caption without being asked to', async () => {
    await render(<Text variant="caption">Note</Text>);
    const caption = colorOf(screen.getByText('Note').props.style);

    await render(<Text variant="body">Body</Text>);
    const body = colorOf(screen.getByText('Body').props.style);

    expect(caption).not.toBe(body);
  });

  it('colours an expense differently from income', async () => {
    await render(<Text tone="expense">Spent</Text>);
    const expense = colorOf(screen.getByText('Spent').props.style);

    await render(<Text tone="income">Earned</Text>);
    const income = colorOf(screen.getByText('Earned').props.style);

    expect(expense).toBeTruthy();
    expect(income).not.toBe(expense);
  });
});
