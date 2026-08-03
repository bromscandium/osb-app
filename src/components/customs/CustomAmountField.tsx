import { Delete } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  appendToExpression,
  evaluate,
  isExpression,
} from '@/features/calculator/evaluate';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: string;
  currency: string;
  doneLabel: string;
  error?: string;
  onChange: (value: string) => void;
}

const KEYS = [
  ['7', '8', '9', '/'],
  ['4', '5', '6', '*'],
  ['1', '2', '3', '-'],
  ['.', '0', 'backspace', '+'],
] as const;

const isOperatorKey = (key: string) => ['+', '-', '*', '/'].includes(key);

export const CustomAmountField = ({
  label,
  value,
  currency,
  doneLabel,
  error,
  onChange,
}: Props) => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [expression, setExpression] = useState(value);

  const preview = evaluate(expression);
  const showsPreview = isExpression(expression) && preview !== null;

  const commit = () => {
    const result = evaluate(expression);
    onChange(result === null ? '' : String(Number(result.toFixed(6))));
    setOpen(false);
  };

  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setExpression(value);
          setOpen(true);
        }}
        className="h-14 flex-row items-center rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        <Text
          variant="title"
          className="flex-1"
          tone={value ? 'default' : 'muted'}
        >
          {value || '0'}
        </Text>
        <Text variant="caption">{currency}</Text>
      </Pressable>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setOpen(false)}
        >
          <Pressable
            className="rounded-t-xl border-t border-border bg-card px-4 pb-8 pt-4"
            onPress={(event) => event.stopPropagation()}
          >
            <View className="mb-3 items-end">
              <Text variant="title">{expression || '0'}</Text>
              <Text variant="caption">
                {showsPreview
                  ? `= ${preview.toFixed(2)} ${currency}`
                  : currency}
              </Text>
            </View>

            {KEYS.map((row) => (
              <View key={row.join()} className="flex-row">
                {row.map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={key}
                    onPress={() =>
                      setExpression((current) =>
                        appendToExpression(current, key),
                      )
                    }
                    android_ripple={{ color: `${theme.primary}22` }}
                    className={cn(
                      'm-1 h-14 flex-1 items-center justify-center rounded-lg',
                      isOperatorKey(key) ? 'bg-secondary' : 'bg-muted',
                    )}
                  >
                    {key === 'backspace' ? (
                      <Delete color={theme.foreground} size={20} />
                    ) : (
                      <Text variant="heading">{key}</Text>
                    )}
                  </Pressable>
                ))}
              </View>
            ))}

            <View className="mt-3 flex-row gap-2">
              <View className="flex-1">
                <Button
                  variant="outline"
                  label="C"
                  onPress={() => setExpression('')}
                />
              </View>
              <View className="flex-[2]">
                <Button label={doneLabel} onPress={commit} />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};
