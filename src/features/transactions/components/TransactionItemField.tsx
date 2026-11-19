import Plus from 'lucide-react-native/icons/plus';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, View } from 'react-native';

import { Press } from '@/components/ui/Press';
import { Field } from '@/components/fields/Field';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Button } from '@/components/ui/Button';
import { SquareButton } from '@/components/ui/SquareButton';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import {
  asItems,
  itemAdded,
  itemChanged,
  itemDropped,
  piecesWritten,
} from '../domain/items';
import {
  priceDropped,
  pricedAt,
  pricesReshaped,
  showsPrices,
} from '../domain/item-prices';
import type { Suggestion } from '../domain/suggestions';
import { blankState, itemEntry } from '../domain/item-entry';

const SUGGESTION_BOX_HEIGHT = 200;

const HeldInput = ({
  value,
  onChangeText,
  ...rest
}: React.ComponentProps<typeof Input> & { value: string }) => {
  const [text, setText] = useState(value);
  const shown = text.trim() === value.trim() ? text : value;

  return (
    <Input
      {...rest}
      value={shown}
      onChangeText={(next) => {
        setText(next);
        onChangeText?.(next);
      }}
    />
  );
};

interface Props {
  value: string;
  error?: string;
  separate?: boolean;
  prices: readonly string[];
  scanned?: readonly number[];
  onPrices: (prices: string[]) => void;
  onDropped?: (at: number) => void;
  suggestions: readonly Suggestion[];
  onChange: (value: string) => void;
  onBlur: () => void;
  onSuggestion?: (suggestion: Suggestion) => void;
}

interface BoxProps {
  suggestions: readonly Suggestion[];
  locale: string;
  onTake: (suggestion: Suggestion) => void;
}

const SuggestionBox = ({ suggestions, locale, onTake }: BoxProps) => (
  <View style={{ zIndex: 20 }}>
    <ScrollArea
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        maxHeight: SUGGESTION_BOX_HEIGHT,
        elevation: 8,
      }}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      {suggestions.map((suggestion, at) => (
        <Press
          key={suggestion.name}
          accessibilityRole="button"
          onPress={() => onTake(suggestion)}
          className={`flex-row items-center justify-between gap-3 px-3 py-3 active:opacity-70 ${
            at === 0 ? '' : 'border-t border-border'
          }`}
        >
          <Text numberOfLines={1} className="flex-1">
            {suggestion.name}
          </Text>

          <Text variant="caption">
            {formatUnsigned(
              microsFromRaw(suggestion.amount),
              suggestion.currency,
              { locale },
            )}
          </Text>
        </Press>
      ))}
    </ScrollArea>
  </View>
);

interface BlankRowProps {
  value: string;
  held: readonly string[];
  typing: string;
  canAdd: boolean;
  opened: boolean;
  price: React.ReactNode;
  onChange: (value: string) => void;
  onDropPrice: () => void;
  onFocused: (focused: boolean) => void;
  onClosed: () => void;
  onBlur: () => void;
}

const BlankRow = ({
  value,
  held,
  typing,
  canAdd,
  opened,
  price,
  onChange,
  onDropPrice,
  onFocused,
  onClosed,
  onBlur,
}: BlankRowProps) => {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <View className="flex-row items-center gap-2">
      <View className="flex-1">
        <Input
          value={typing}
          placeholder={t('transactions.position')}
          autoFocus={opened}
          onChangeText={(text) => onChange(asItems(held, text))}
          onFocus={() => onFocused(true)}
          onBlur={() => {
            onFocused(false);
            onClosed();
            if (canAdd) onChange(itemAdded(value));
            onBlur();
          }}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={
            canAdd ? () => onChange(itemAdded(value)) : undefined
          }
        />
      </View>

      {price}

      {held.length === 0 ? null : (
        <SquareButton
          icon="X"
          label={t('common.delete')}
          side={52}
          look="field"
          tone={theme.mutedForeground}
          iconSize={16}
          strokeWidth={2.5}
          onPress={() => {
            onChange(
              typing.trim().length > 0
                ? asItems(held, '')
                : asItems(held.slice(0, -1), held.at(-1) ?? ''),
            );
            onDropPrice();
          }}
        />
      )}
    </View>
  );
};

export const TransactionItemField = ({
  value,
  error,
  separate = false,
  prices,
  scanned = [],
  onPrices,
  onDropped,
  suggestions,
  onChange,
  onBlur,
  onSuggestion,
}: Props) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [taken, setTaken] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);

  const showing = focused && taken !== value && suggestions.length > 0;

  const { held, typing, canAdd } = itemEntry(value, separate);

  const suggestionBox = showing ? (
    <SuggestionBox
      suggestions={suggestions}
      locale={i18n.language}
      onTake={(suggestion) => {
        Keyboard.dismiss();
        setFocused(false);
        setTaken(suggestion.name);
        onSuggestion?.(suggestion);
      }}
    />
  ) : null;

  if (!separate)
    return (
      <View className="gap-1" style={{ zIndex: 20, elevation: 20 }}>
        <Field
          label={t('transactions.item')}
          value={typing}
          placeholder={t('transactions.item')}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur();
          }}
          submitBehavior="blurAndSubmit"
          error={error}
        />

        {suggestionBox}
      </View>
    );

  const priced = showsPrices(held, typing);
  const blank = blankState({ held, typing, canAdd }, focused, opened);

  const priceField = (at: number) =>
    priced ? (
      <View style={{ width: 96 }}>
        <Input
          value={prices[at] ?? ''}
          placeholder={t('transactions.amount')}
          keyboardType="decimal-pad"
          onChangeText={(price) => onPrices(pricedAt(prices, at, price))}
          onBlur={onBlur}
        />
      </View>
    ) : null;

  return (
    <View className="gap-2" style={{ zIndex: 20, elevation: 20 }}>
      {held.map((item, at) => (
        <View
          key={`item-${String(at)}`}
          className="flex-row items-center gap-2"
        >
          <View className="flex-1">
            <HeldInput
              value={item}
              style={
                scanned.includes(at)
                  ? { borderColor: theme.primary }
                  : undefined
              }
              onChangeText={(text) => {
                onChange(itemChanged(value, at, text));
                onPrices(pricesReshaped(prices, at, piecesWritten(text)));
              }}
              onBlur={onBlur}
            />
          </View>

          {priceField(at)}

          <SquareButton
            icon="X"
            label={`${item} · ${t('common.delete')}`}
            side={52}
            look="field"
            tone={theme.mutedForeground}
            iconSize={16}
            strokeWidth={2.5}
            onPress={() => {
              onChange(itemDropped(value, at));
              onPrices(priceDropped(prices, at));
              onDropped?.(at);
            }}
          />
        </View>
      ))}

      {blank.shown ? (
        <BlankRow
          value={value}
          held={held}
          typing={typing}
          canAdd={canAdd}
          opened={opened}
          price={priceField(held.length)}
          onChange={onChange}
          onDropPrice={() => onPrices(priceDropped(prices, held.length))}
          onFocused={setFocused}
          onClosed={() => setOpened(false)}
          onBlur={onBlur}
        />
      ) : null}

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      {suggestionBox}

      <Button
        variant="outline"
        accessibilityLabel={t('transactions.addItem')}
        disabled={blank.addLocked}
        onPress={() => {
          if (canAdd) onChange(itemAdded(value));
          setOpened(true);
        }}
      >
        <Plus size={18} strokeWidth={2.2} color={theme.foreground} />
        <Text variant="label">{t('transactions.addItem')}</Text>
      </Button>
    </View>
  );
};
