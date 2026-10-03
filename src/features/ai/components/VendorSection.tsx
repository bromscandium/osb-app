import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Section } from '@/components/rows/Section';
import { SelectRow } from '@/components/rows/SelectRow';
import { Button } from '@/components/ui/Button';
import { READY, readReady, setChoice } from '@/features/ai/domain/choice';
import { aiVendors } from '@/lib/ai/registry';

export const VendorSection = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: state } = useQuery({ queryKey: READY, queryFn: readReady });

  const chosen = state?.kind === 'noVendor' ? null : (state?.choice ?? null);

  const choose = (vendorId: string, model: string) => {
    void setChoice(vendorId, model).then(() =>
      queryClient.invalidateQueries({ queryKey: READY }),
    );
  };

  return (
    <>
      <Section title={t('ai.vendor')}>
        {aiVendors.map((vendor, at) => {
          const picked = chosen?.vendor.id === vendor.id;

          return (
            <View key={vendor.id}>
              <SelectRow
                name={vendor.displayName}
                selected={picked}
                divided={at < aiVendors.length - 1}
                onPress={() => choose(vendor.id, vendor.models[0] ?? '')}
              />
            </View>
          );
        })}
      </Section>

      {state?.kind === 'noKey' ? (
        <Section title={t('ai.needsKey')}>
          <Button
            variant="outline"
            label={t('settings.apiKeys')}
            onPress={() => router.push('/api-keys')}
          />
        </Section>
      ) : null}
    </>
  );
};
