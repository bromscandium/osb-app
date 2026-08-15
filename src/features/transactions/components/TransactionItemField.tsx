import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { formatUnsigned, microsFromRaw } from '@/lib/money';
import type { Suggestion } from '../domain/suggestions';

interface Props {
  value: string;
  suggestions: readonly Suggestion[];
  onChange: (value: string) => void;
  onBlur: () => void;
  onSuggestion?: (suggestion: Suggestion) => void;
}

export const TransactionItemField = ({
  value,
  suggestions,
  onChange,
  onBlur,
  onSuggestion,
}: Props) => {
  const { t, i18n } = useTranslation();

  return (
    <View className="overflow-hidden rounded-lg border border-border">
      <View className="flex-row items-center gap-3 px-3">
        <Text variant="caption">{t('transactions.item')}</Text>

        <View className="flex-1">
          <Input
            value={value}
            className="h-12 border-0 bg-transparent px-0 text-right"
            onChangeText={onChange}
            onBlur={onBlur}
          />
        </View>
      </View>

      {suggestions.length > 0 ? (
        <View className="border-t border-border bg-muted">
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion.name}
              accessibilityRole="button"
              onPress={() => onSuggestion?.(suggestion)}
              className="flex-row items-center justify-between gap-3 px-3 py-3 active:opacity-70"
            >
              <Text variant="label" numberOfLines={1} className="flex-1">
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
        </View>
      ) : null}
    </View>
  );
};
