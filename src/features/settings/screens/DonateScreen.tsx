import * as Linking from 'expo-linking';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Segmented } from '@/components/choice/Segmented';
import { Icon } from '@/components/icons/Icon';
import { DrawerScreen } from '@/components/layout/DrawerScreen';
import { Stack } from '@/components/layout/Stack';
import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Text } from '@/components/ui/Text';
import { rateBetween } from '@/features/rates/domain/api';
import {
  DONATION_CURRENCY,
  DONATION_TIERS,
  donationTargets,
  donationUrl,
  localTier,
  showsLocal,
  type DonationTier,
} from '@/features/settings/domain/donations';
import { formatMoney, toMicros } from '@/lib/money';
import { useTheme } from '@/lib/theme';
import { useFormattingStore } from '@/store/formatting';
import { useRatesStore } from '@/store/rates';

const DonateScreen = () => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const baseCurrency = useFormattingStore((state) => state.baseCurrency);
  const table = useRatesStore((state) => state.table);

  const [tier, setTier] = useState<DonationTier>(DONATION_TIERS[1]);

  const rate = rateBetween(DONATION_CURRENCY, baseCurrency, table);
  const local = showsLocal(baseCurrency, rate)
    ? formatMoney(toMicros(localTier(tier, rate)), baseCurrency, {
        locale: i18n.language,
      })
    : null;

  return (
    <DrawerScreen scroll title={t('about.donate')}>
      <Stack>
        <Section title={t('about.donateHow')} hint={t('about.donateHint')}>
          <Segmented
            value={String(tier)}
            onChange={(value) => setTier(Number(value) as DonationTier)}
            options={DONATION_TIERS.map((value) => ({
              value: String(value),
              label: `${value} €`,
            }))}
          />

          {local ? (
            <Text variant="caption">{t('about.donateLocal', { local })}</Text>
          ) : null}
        </Section>

        <Section title={t('about.donateWhere')}>
          {donationTargets.length === 0 ? (
            <Text variant="caption">{t('about.donateNone')}</Text>
          ) : (
            donationTargets.map((target) => (
              <SelectRow
                key={target.id}
                name={target.name}
                subtitle={t(target.hintKey)}
                leading={
                  <Icon name={target.icon} size={18} color={theme.primary} />
                }
                onPress={() => void Linking.openURL(donationUrl(target, tier))}
              />
            ))
          )}

          <Text variant="caption" className="pt-2">
            {t('about.donateCharged', { currency: DONATION_CURRENCY })}
          </Text>
        </Section>

        <Section title={t('about.donateWhy')}>
          <Text variant="caption">{t('about.donateWhyHint')}</Text>
        </Section>
      </Stack>
    </DrawerScreen>
  );
};

export default DonateScreen;
