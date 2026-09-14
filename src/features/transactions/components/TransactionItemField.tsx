import Plus from 'lucide-react-native/icons/plus';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { ScrollArea } from '@/components/layout/ScrollArea';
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
  typingIn,
} from '../domain/items';
import type { Suggestion } from '../domain/suggestions';

const SUGGESTION_BOX_HEIGHT = 200;

interface Props {
  value: string;
  error?: string;
  separate?: boolean;
  suggestions: readonly Suggestion[];
  onChange: (value: string) => void;
  onBlur: () => void;
  onSuggestion?: (suggestion: Suggestion) => void;
}

export const TransactionItemField = ({
  value,
  error,
  separate = false,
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

  return (
    <View className="gap-1" style={{ zIndex: 20, elevation: 20 }}>
      {held.length > 0 ? (
        <View className="gap-2 pb-2">
          {held.map((item, at) => (
            <View
              key={`item-${String(at)}`}
              className="flex-row items-center gap-2"
            >
              <Text variant="caption" className="w-5 text-right">
                {`${String(at + 1)}.`}
              </Text>

              <View className="flex-1">
                <Input
                  value={item}
                  onChangeText={(text) =>
                    onChange(itemChanged(value, at, text))
                  }
                  onBlur={onBlur}
                />
              </View>

              <Press
                accessibilityRole="button"
                accessibilityLabel={`${item} · ${t('common.delete')}`}
                onPress={() => onChange(itemDropped(value, at))}
                className="h-11 w-11 items-center justify-center rounded-lg border border-border"
              >
                <X size={16} strokeWidth={2.5} color={theme.mutedForeground} />
              </Press>
            </View>
          ))}
        </View>
      ) : null}

      <View className="flex-row items-end gap-2">
        <View className="flex-1">
          <Field
            label={t('transactions.item')}
            value={typing}
            placeholder={t('transactions.item')}
            onChangeText={(text) =>
              onChange(separate ? asItems(held, text) : text)
            }
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              onBlur();
            }}
            returnKeyType={separate ? 'next' : undefined}
            submitBehavior={separate ? 'submit' : 'blurAndSubmit'}
            onSubmitEditing={
              canAdd ? () => onChange(itemAdded(value)) : undefined
            }
            error={error}
          />
        </View>

        {separate ? (
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('transactions.addItem')}
            disabled={!canAdd}
            onPress={() => onChange(itemAdded(value))}
            className="h-11 w-11 items-center justify-center rounded-lg border border-border"
            style={{ opacity: canAdd ? 1 : 0.5 }}
          >
            <Plus size={18} strokeWidth={2.2} color={theme.foreground} />
          </Press>
        ) : null}
      </View>

      {showing ? (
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
      ) : null}
    </View>
  );
};
