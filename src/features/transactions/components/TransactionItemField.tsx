import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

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

  return (
    <View className="gap-1">
      <Field
        label={t('transactions.item')}
        value={value}
        placeholder={t('transactions.item')}
        onChangeText={onChange}
        onBlur={onBlur}
        error={error}
      />

      {suggestions.length > 0 ? (
        <ScrollArea
          style={{ maxHeight: SUGGESTION_BOX_HEIGHT }}
          className="overflow-hidden rounded-lg border border-border"
        >
          {suggestions.map((suggestion, at) => (
            <Pressable
              key={suggestion.name}
              accessibilityRole="button"
              onPress={() => onSuggestion?.(suggestion)}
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
      ) : null}
    </View>
  );
};
