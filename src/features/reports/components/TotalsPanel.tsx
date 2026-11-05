import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { EmptyState } from '@/components/states/EmptyState';
import type { IconName } from '@/components/icons/names';
import type { TranslationKey } from '@/lib/i18n/keys';
import type { ItemTotal } from '../domain/bought-items';
import { AmountBar } from './AmountBar';
import { shareOf, widestOf } from '../domain/panels';

interface Props {
  entries: readonly ItemTotal[];
  title: TranslationKey;
  counter: TranslationKey;
  icon: IconName;
  baseCurrency: string;
  locale: string;
  onEntry: (name: string) => void;
}

export const TotalsPanel = ({
  entries,
  title,
  counter,
  icon,
  baseCurrency,
  locale,
  onEntry,
}: Props) => {
  const { t } = useTranslation();

  const widest = widestOf(entries);

  if (entries.length === 0)
    return (
      <View className="flex-1">
        <EmptyState
          icon={icon}
          title={t('reports.empty')}
          hint={t('reports.emptyHint')}
        />
      </View>
    );

  return (
    <Stack className="flex-1">
      <Section title={t(title)}>
        {entries.map((entry) => (
          <AmountBar
            key={entry.key}
            name={entry.name}
            icon={icon}
            color={null}
            amount={entry.total}
            share={shareOf(entry, widest)}
            currency={baseCurrency}
            locale={locale}
            trailing={t(counter, { count: entry.count })}
            onPress={() => onEntry(entry.name)}
          />
        ))}
      </Section>
    </Stack>
  );
};
