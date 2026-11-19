import Delete from 'lucide-react-native/icons/delete';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Caret } from '@/components/fields/Caret';
import { Overlay } from '@/components/overlays/Overlay';
import { Text } from '@/components/ui/Text';
import { FieldLabel } from './FieldLabel';
import {
  appendToExpression,
  evaluate,
  isExpression,
  nextBracket,
} from '@/lib/money/evaluate';
import { useTheme } from '@/lib/theme';
import { useSquare } from '@/hooks/useSquare';
import { cn } from '@/lib/cn';

interface Props {
  label: string;
  quiet?: boolean;
  value: string;
  doneLabel: string;
  clearLabel: string;
  leading?: React.ReactNode;
  error?: string;
  onChange: (value: string) => void;
}

const KEYS = [
  ['clear', '%', '/', 'done'],
  ['7', '8', '9', '*'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['.', '0', 'bracket', 'backspace'],
] as const;

const OPERATORS = ['+', '-', '*', '/', '%'];

const ERASE_AFTER_MS = 400;
const ERASE_EVERY_MS = 80;

const FIGURE = { fontSize: 48, lineHeight: 56 } as const;

export const AmountField = ({
  label,
  quiet = false,
  value,
  doneLabel,
  clearLabel,
  leading,
  error,
  onChange,
}: Props) => {
  const square = useSquare();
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

  const erasing = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopErasing = () => {
    if (erasing.current === null) return;

    clearInterval(erasing.current);
    erasing.current = null;
  };

  const startErasing = () => {
    stopErasing();

    erasing.current = setInterval(() => {
      setExpression((current) => {
        if (current === '') {
          stopErasing();
          return current;
        }

        return current.slice(0, -1);
      });
    }, ERASE_EVERY_MS);
  };

  useEffect(() => stopErasing, []);

  const press = (key: string) => {
    if (key === 'bracket') {
      setExpression((current) => appendToExpression(current, 'bracket'));
      return;
    }

    if (key === 'done') {
      commit();
      return;
    }

    setExpression((current) => appendToExpression(current, key));
  };

  const face = (key: string) => {
    if (key === 'backspace') {
      return <Delete color={theme.foreground} size={22} />;
    }

    if (key === 'clear') {
      return <Text variant="heading">{clearLabel}</Text>;
    }

    if (key === 'bracket') {
      return <Text variant="heading">{nextBracket(expression)}</Text>;
    }

    if (key === 'done') {
      return <Text variant="heading">{doneLabel}</Text>;
    }

    return <Text variant="heading">{key}</Text>;
  };

  return (
    <View className="gap-1">
      <FieldLabel label={label} quiet={quiet} />

      <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          setExpression(value);
          setOpen(true);
        }}
        style={{ height: square(52).height }}
        className="flex-row items-center gap-3 rounded-lg border border-input bg-background px-3 active:opacity-70"
      >
        {leading}

        <Text
          variant="title"
          className="flex-1"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ includeFontPadding: false, textAlignVertical: 'center' }}
          tone={value ? 'default' : 'muted'}
        >
          {value || '0'}
        </Text>
      </Press>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      <Overlay visible={open} onClose={() => setOpen(false)}>
        <View className="mb-4 items-end gap-1">
          <Text variant="caption" tone="muted">
            {showsPreview ? `${expression} =` : ' '}
          </Text>

          <View className="flex-row items-center">
            <Text variant="title" style={FIGURE} numberOfLines={1}>
              {showsPreview
                ? String(Number(preview.toFixed(2)))
                : expression || '0'}
            </Text>

            {showsPreview ? null : <Caret />}
          </View>
        </View>

        <View className="gap-2">
          {KEYS.map((row) => (
            <View key={row.join()} className="flex-row gap-2">
              {row.map((key) => (
                <Press
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={key}
                  onPress={() => press(key)}
                  onLongPress={
                    key === 'backspace' ? () => startErasing() : undefined
                  }
                  onPressOut={key === 'backspace' ? stopErasing : undefined}
                  delayLongPress={ERASE_AFTER_MS}
                  android_ripple={{ color: `${theme.primary}22` }}
                  className={cn(
                    'h-16 flex-1 items-center justify-center rounded-xl active:opacity-70',
                    key === 'done'
                      ? 'bg-primary'
                      : OPERATORS.includes(key) || key === 'bracket'
                        ? 'bg-secondary'
                        : 'bg-muted',
                  )}
                >
                  {face(key)}
                </Press>
              ))}
            </View>
          ))}
        </View>
      </Overlay>
    </View>
  );
};
