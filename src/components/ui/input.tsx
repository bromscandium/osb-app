import { TextInput } from 'react-native';

import { cn } from '@/lib/utils';

type Props = React.ComponentProps<typeof TextInput>;

export const Input = ({ className, ...props }: Props) => (
  <TextInput
    className={cn(
      'h-11 rounded-lg border border-input bg-background px-3 text-base text-foreground',
      className,
    )}
    placeholderClassName="text-muted-foreground"
    {...props}
  />
);
