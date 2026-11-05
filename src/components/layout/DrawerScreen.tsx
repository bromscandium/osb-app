import { Screen } from '@/components/layout/Screen';

type Props = Omit<React.ComponentProps<typeof Screen>, 'leading'> & {
  title: string;
};

export const DrawerScreen = ({ title, ...props }: Props) => (
  <Screen back title={title} {...props} />
);
