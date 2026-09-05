import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, View } from 'react-native';

import { Field } from '@/components/fields/Field';
import { ScrollArea } from '@/components/layout/ScrollArea';
import { Text } from '@/components/ui/Text';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import type { Suggestion } from '../domain/suggestions';

const SUGGESTION_BOX_HEIGHT = 200;

interface Props {
  value: string;
  error?: string;
  suggestions: readonly Suggestion[];
  onChange: (value: string) => void;
  onBlur: () => void;
  onSuggestion?: (suggestion: Suggestion) => void;
}

export const TransactionItemField = ({
  value,
  error,
  suggestions,
  onChange,
  onBlur,
  onSuggestion,
}: Props) => {
  const { t, i18n } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [taken, setTaken] = useState<string | null>(null);

  const showing = focused && taken !== value && suggestions.length > 0;

  return (
    <View className="gap-1" style={{ zIndex: 20, elevation: 20 }}>
      <Field
        label={t('transactions.item')}
        value={value}
        placeholder={t('transactions.item')}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur();
        }}
        error={error}
      />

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
