import Plus from 'lucide-react-native/icons/plus';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/lib/theme';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import {
  asItems,
  itemAdded,
  itemChanged,
  itemDropped,
  itemsIn,
  piecesWritten,
  typingIn,
} from '../domain/items';
import { priceDropped, pricedAt, pricesReshaped } from '../domain/item-prices';
import type { Suggestion } from '../domain/suggestions';

const SUGGESTION_BOX_HEIGHT = 200;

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

  const showing = focused && taken !== value && suggestions.length > 0;

  const held = separate ? itemsIn(value) : [];
  const typing = separate ? typingIn(value) : value;
  const canAdd = separate && typing.trim().length > 0;

  const suggestionBox = showing ? (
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
          <Pressable
            key={suggestion.name}
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              setFocused(false);
              setTaken(suggestion.name);
              onSuggestion?.(suggestion);
            }}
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
                { locale: i18n.language },
              )}
            </Text>
          </Pressable>
        ))}
      </ScrollArea>
    </View>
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

  const priceField = (at: number, wide = false) => (
    <View style={{ width: wide ? 160 : 96 }}>
      <Input
        value={prices[at] ?? ''}
        placeholder={t('transactions.amount')}
        keyboardType="decimal-pad"
        onChangeText={(price) => onPrices(pricedAt(prices, at, price))}
        onBlur={onBlur}
      />
    </View>
  );

  return (
    <View className="gap-2" style={{ zIndex: 20, elevation: 20 }}>
      <Text variant="label">{t('transactions.itemsList')}</Text>

      {held.map((item, at) => (
        <View
          key={`item-${String(at)}`}
          className="flex-row items-center gap-2"
        >
          <View className="flex-1">
            <Input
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

          <Press
            accessibilityRole="button"
            accessibilityLabel={`${item} · ${t('common.delete')}`}
            onPress={() => {
              onChange(itemDropped(value, at));
              onPrices(priceDropped(prices, at));
              onDropped?.(at);
            }}
            className="h-13 w-13 items-center justify-center rounded-lg border border-input"
          >
            <X size={16} strokeWidth={2.5} color={theme.mutedForeground} />
          </Press>
        </View>
      ))}

      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Input
            value={typing}
            placeholder={t('transactions.position')}
            onChangeText={(text) => onChange(asItems(held, text))}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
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

        {priceField(held.length, held.length === 0)}

        {held.length === 0 ? null : (
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('common.delete')}
            onPress={() => {
              onChange(asItems(held, ''));
              onPrices(priceDropped(prices, held.length));
            }}
            className="h-13 w-13 items-center justify-center rounded-lg border border-input"
          >
            <X size={16} strokeWidth={2.5} color={theme.mutedForeground} />
          </Press>
        )}
      </View>

      {error ? (
        <Text variant="caption" tone="destructive">
          {error}
        </Text>
      ) : null}

      {suggestionBox}

      <Button
        variant="outline"
        accessibilityLabel={t('transactions.addItem')}
        disabled={!canAdd}
        onPress={() => onChange(itemAdded(value))}
      >
        <Plus size={18} strokeWidth={2.2} color={theme.foreground} />
        <Text variant="label">{t('transactions.addItem')}</Text>
      </Button>
    </View>
  );
};
