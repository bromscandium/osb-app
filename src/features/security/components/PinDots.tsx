import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { cn } from '@/lib/cn';
import { dotsFor } from '../domain/keypad';

interface Props {
  entered: number;
  expected: number | null;
}

export const PinDots = ({ entered, expected }: Props) => {
  const dots = dotsFor(entered, expected);

  return (
    <View className="h-6 flex-row items-center justify-center gap-3">
      {Array.from({ length: dots.shown }, (_, index) => (
        <View
          key={index}
          className={cn(
            'h-3 w-3 rounded-full',
            index < dots.filled ? 'bg-primary' : 'bg-muted',
          )}
        />
      ))}

      {dots.overflowed ? (
        <Text variant="caption">{`+${Math.max(0, entered - dots.filled)}`}</Text>
      ) : null}
    </View>
  );
};
